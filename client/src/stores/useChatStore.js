// stores/useChatStore.js
import { create } from "zustand";
import { connectWS } from "@/lib/connectWS";
import {
  fetchChats,
  fetchMessages,
  sendMessage as sendMsgApi,
  createRoom,
  createGroupChat,
  deleteMessage,
  editMessage,
  deleteChat,
  editGroupName,
} from "@/services/chatService";

const useChatStore = create((set, get) => {
  // Initialize WebSocket
  const socket = connectWS();
  let messagesRequestSequence = 0;

  return {
    // State
    chats: [],
    activeChatUser: null,
    messages: [],
    pendingMessagesByRoom: {},
    isTyping: false,
    typingUsers: [],
    message: "",
    onlineUsers: [],
    socket,

    // Loading states
    isChatsLoading: false,
    isChatLoadingError: null,
    loadingMessages: false,
    messagesLoadingError: null,

    // Actions
    setActiveChatUser: (chatUser) => set({ activeChatUser: chatUser }),
    setMessage: (text) => set({ message: text }),

    getMessagesForUser: async (chatObj) => {
      if (!chatObj?.id) return;

      const requestSequence = ++messagesRequestSequence;

      // Select the requested chat immediately so late responses cannot win.
      set({
        activeChatUser: chatObj,
        typingUsers: [],
        isTyping: false,
        loadingMessages: true,
        messagesLoadingError: null,
      });

      try {
        const response = await fetchMessages(chatObj.id);
        const data = response.data;

        if (
          requestSequence !== messagesRequestSequence ||
          get().activeChatUser?.id !== chatObj.id
        ) {
          return;
        }

        get().socket.emit("joinRoom", chatObj.id);
        set((state) => {
          const fetchedMessages = (data?.messages || []).map((msg) => ({
            ...msg,
            roomId: chatObj.id,
          }));
          const liveRoomMessages = state.messages.filter(
            (msg) => msg.roomId === chatObj.id,
          );
          const pendingRoomMessages =
            state.pendingMessagesByRoom[chatObj.id] || [];
          const messagesById = new Map();

          [...fetchedMessages, ...liveRoomMessages, ...pendingRoomMessages]
            .sort(
              (left, right) =>
                new Date(left.createdAt) - new Date(right.createdAt),
            )
            .forEach((msg) => messagesById.set(msg._id, msg));

          return {
            messages: [...messagesById.values()],
            loadingMessages: false,
          };
        });

        return data;
      } catch (error) {
        if (requestSequence !== messagesRequestSequence) return;

        console.error("Failed to fetch messages:", error);
        set({
          messages: [],
          loadingMessages: false,
          messagesLoadingError: error.message || "Failed to load messages",
        });
        throw error;
      }
    },

    editMessageHandler: async (messageId, newContent) => {
      try {
        await editMessage(newContent, messageId);
        return true;
      } catch (error) {
        console.error("Failed to edit message:", error);
        throw error;
      }
    },

    deleteMessageHandler: async (messageId) => {
      try {
        const response = await deleteMessage(messageId);
        const data = response.data;

        return data;
      } catch (error) {
        console.error("Failed to delete messages:", error);
      }
    },

    sendMessageHandler: async (userData) => {
      const { activeChatUser, message, socket } = get();

      if (!message.trim() || !activeChatUser?.id) return;

      const content = message.trim();
      const roomId = activeChatUser.id;
      // Keep a temporary ID so REST success and socket broadcast reconcile to one message.
      const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const optimisticMessage = {
        _id: tempId,
        roomId,
        content,
        sender: {
          _id: userData.userId,
          username: userData.username,
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        pending: true,
      };

      socket.emit("stop-typing", {
        roomId,
        user: {
          userId: userData.userId,
          username: userData.username,
        },
      });

      // Show the temporary message immediately and retain it across chat switches.
      set((state) => ({
        message: state.message === message ? "" : state.message,
        messages: [...state.messages, optimisticMessage],
        pendingMessagesByRoom: {
          ...state.pendingMessagesByRoom,
          [roomId]: [
            ...(state.pendingMessagesByRoom[roomId] || []),
            optimisticMessage,
          ],
        },
      }));

      const payload = { roomId, content, clientMessageId: tempId };

      try {
        const response = await sendMsgApi(payload);
        const data = response.data;

        // Replace the temporary ID with the persisted server message.
        set((state) => {
          const isActiveRoom = state.activeChatUser?.id === roomId;
          const roomMessages = state.pendingMessagesByRoom[roomId] || [];
          const pendingMessages = isActiveRoom
            ? roomMessages.filter((msg) => msg._id !== tempId)
            : roomMessages.map((msg) =>
                msg._id === tempId ? { ...data, pending: false } : msg,
              );

          return {
            messages: state.messages.map((msg) =>
              msg._id === tempId ? { ...data, pending: false } : msg,
            ),
            pendingMessagesByRoom: {
              ...state.pendingMessagesByRoom,
              [roomId]: pendingMessages,
            },
          };
        });

        return data;
      } catch (error) {
        console.error("Failed to send message:", error);

        set((state) => {
          const failedMessage = {
            ...optimisticMessage,
            pending: false,
            failed: true,
          };

          return {
            messages: state.messages.map((msg) =>
              msg._id === tempId ? failedMessage : msg,
            ),
            pendingMessagesByRoom: {
              ...state.pendingMessagesByRoom,
              [roomId]: (state.pendingMessagesByRoom[roomId] || []).map(
                (msg) => (msg._id === tempId ? failedMessage : msg),
              ),
            },
          };
        });

        throw error;
      }
    },

    retryMessageHandler: async (messageId) => {
      const failedMessage = Object.values(get().pendingMessagesByRoom)
        .flat()
        .find((msg) => msg._id === messageId);

      if (!failedMessage || !failedMessage.failed || !failedMessage.roomId)
        return;

      set((state) => ({
        messages: state.messages.map((msg) =>
          msg._id === messageId
            ? { ...msg, pending: true, failed: false }
            : msg,
        ),
        pendingMessagesByRoom: {
          ...state.pendingMessagesByRoom,
          [failedMessage.roomId]: (
            state.pendingMessagesByRoom[failedMessage.roomId] || []
          ).map((msg) =>
            msg._id === messageId
              ? { ...msg, pending: true, failed: false }
              : msg,
          ),
        },
      }));

      try {
        const response = await sendMsgApi({
          roomId: failedMessage.roomId,
          content: failedMessage.content,
          clientMessageId: failedMessage._id,
        });
        const data = response.data;

        set((state) => {
          const isActiveRoom =
            state.activeChatUser?.id === failedMessage.roomId;
          const roomMessages =
            state.pendingMessagesByRoom[failedMessage.roomId] || [];
          const pendingMessages = isActiveRoom
            ? roomMessages.filter((msg) => msg._id !== messageId)
            : roomMessages.map((msg) =>
                msg._id === messageId ? { ...data, pending: false } : msg,
              );

          return {
            messages: state.messages.map((msg) =>
              msg._id === messageId ? { ...data, pending: false } : msg,
            ),
            pendingMessagesByRoom: {
              ...state.pendingMessagesByRoom,
              [failedMessage.roomId]: pendingMessages,
            },
          };
        });

        return data;
      } catch (error) {
        console.error("Failed to retry message:", error);

        set((state) => {
          const failedMessageState = {
            ...failedMessage,
            pending: false,
            failed: true,
          };

          return {
            messages: state.messages.map((msg) =>
              msg._id === messageId ? failedMessageState : msg,
            ),
            pendingMessagesByRoom: {
              ...state.pendingMessagesByRoom,
              [failedMessage.roomId]: (
                state.pendingMessagesByRoom[failedMessage.roomId] || []
              ).map((msg) =>
                msg._id === messageId ? failedMessageState : msg,
              ),
            },
          };
        });

        throw error;
      }
    },

    startChatHandler: async (userData, user) => {
      try {
        const response = await createRoom({ userId: user._id });
        const data = response.data;

        const chatObj = {
          id: data.room._id,
          isGroup: false,
          name: user?.username,
          type: data.room.type,
        };

        await get().getMessagesForUser(chatObj);
        return data;
      } catch (error) {
        console.error("Failed to start chat:", error);
        throw error;
      }
    },

    createGroupChatHandler: async (groupData) => {
      try {
        const response = await createGroupChat(groupData);
        const data = response.data;

        get().socket.emit("joinRoom", data.room._id);

        set((state) => ({
          chats: [...state.chats, data.room],
          activeChatUser: {
            id: data.room._id,
            name: data.room.name,
            isGroup: true,
            type: "group",
            admins: data.room.admins,
          },
        }));

        await get().getMessagesForUser({ id: data.room._id });
        return data;
      } catch (error) {
        console.error("Failed to start chat:", error);
        throw error;
      }
    },

    deleteChatHandler: async (roomId) => {
      try {
        const response = await deleteChat(roomId);
        const data = response.data;

        const { activeChatUser } = get();

        // Update local state and discard retryable messages for the removed room.
        set((state) => {
          const updatedChats = state.chats.filter((chat) => chat.id !== roomId);
          const pendingMessagesByRoom = { ...state.pendingMessagesByRoom };
          delete pendingMessagesByRoom[roomId];

          return {
            chats: updatedChats,
            activeChatUser:
              activeChatUser?.id === roomId ? null : activeChatUser,
            messages:
              activeChatUser?.id === roomId
                ? []
                : state.messages.filter((msg) => msg.roomId !== roomId),
            pendingMessagesByRoom,
            typingUsers: [],
            isTyping: false,
          };
        });

        return data;
      } catch (error) {
        console.error("Failed to delete chat:", error);
        throw error;
      }
    },

    editGroupNameHandler: async (roomId, newName) => {
      try {
        const response = await editGroupName(roomId, newName);
        const data = response.data;

        // Update local state
        set((state) => {
          const updatedChats = state.chats.map((chat) => {
            if (chat.id === roomId) {
              return {
                ...chat,
                name: data.room.name,
              };
            }
            return chat;
          });

          const updatedActiveChatUser =
            state.activeChatUser?.id === roomId
              ? { ...state.activeChatUser, name: data.room.name }
              : state.activeChatUser;

          return {
            chats: updatedChats,
            activeChatUser: updatedActiveChatUser,
          };
        });

        return data;
      } catch (error) {
        console.error("Failed to edit group name:", error);
        throw error;
      }
    },

    connectSocket: (userData) => {
      const { socket } = get();

      socket.auth = {
        token: localStorage.getItem("token"),
        userId: userData?.userId,
      };

      socket.off("connect");
      socket.on("connect", () => {
        console.log("Connected with ID:", socket.id);

        if (userData?.userId) {
          socket.emit("addUser", userData);
        }
      });

      if (!socket.connected) {
        socket.connect();
      }
    },

    disconnectSocket: () => {
      const { socket } = get();
      if (socket.connected) {
        socket.disconnect();
      }

      set({
        activeChatUser: null,
        messages: [],
        pendingMessagesByRoom: {},
        typingUsers: [],
        isTyping: false,
        onlineUsers: [],
      });
    },

    // WebSocket event handlers
    setupSocketListeners: () => {
      const { socket } = get();

      socket.on("getUsers", (users) => {
        set({ onlineUsers: users });
      });

      socket.on("message received", (newMessage) => {
        set((state) => {
          const isActiveChat = state.activeChatUser?.id === newMessage.roomId;
          const pendingRoomMessages =
            state.pendingMessagesByRoom[newMessage.roomId] || [];
          const matchingPendingMessage = pendingRoomMessages.find(
            (msg) => msg.pending && msg._id === newMessage.clientMessageId,
          );
          const hasMessage = state.messages.some(
            (msg) => msg._id === newMessage._id,
          );

          const updatedMessages = matchingPendingMessage
            ? state.messages.map((msg) =>
                msg._id === matchingPendingMessage._id
                  ? { ...newMessage, pending: false }
                  : msg,
              )
            : isActiveChat
              ? hasMessage
                ? state.messages
                : [...state.messages, newMessage]
              : state.messages;
          const pendingMessagesByRoom = matchingPendingMessage
            ? {
                ...state.pendingMessagesByRoom,
                [newMessage.roomId]: pendingRoomMessages.map((msg) =>
                  msg._id === matchingPendingMessage._id
                    ? { ...newMessage, pending: false }
                    : msg,
                ),
              }
            : state.pendingMessagesByRoom;

          const updatedChats = state.chats
            .map((chat) => {
              if (chat.id === newMessage.roomId) {
                return {
                  ...chat,
                  lastMessage: newMessage,
                  updatedAt: newMessage.createdAt,
                };
              }
              return chat;
            })
            .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

          return {
            messages: updatedMessages,
            pendingMessagesByRoom,
            chats: updatedChats,
          };
        });
      });

      socket.on("message-deleted", (data) => {
        set((state) => {
          const messages = state.messages.filter(
            (msg) => msg._id !== data?.messageId,
          );

          const updatedChats = state.chats.map((chat) => {
            if (chat.id === data?.roomId) {
              return {
                ...chat,
                lastMessage: data?.lastMessage || null,
                updatedAt: data?.updatedAt || chat.updatedAt,
              };
            }
            return chat;
          });

          return { messages, chats: updatedChats };
        });
      });

      socket.on("message-updated", ({ messageId, newContent }) => {
        set((state) => {
          const updatedMessages = state.messages.map((msg) =>
            msg._id === messageId
              ? { ...msg, content: newContent?.content, isEdited: true }
              : msg,
          );

          const updatedChats = state.chats
            .map((chat) => {
              const isLatestMessage =
                chat.id === newContent.room &&
                chat.lastMessage?._id === messageId;

              if (isLatestMessage) {
                return {
                  ...chat,
                  lastMessage: newContent,
                  updatedAt: chat.updatedAt,
                };
              }
              return chat;
            })
            .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

          return {
            messages: updatedMessages,
            chats: updatedChats,
          };
        });
      });

      socket.on("user-typing", (user) => {
        set((state) => ({
          typingUsers: state.typingUsers.some((u) => u.userId === user.userId)
            ? state.typingUsers
            : [...state.typingUsers, user],
          isTyping: true,
        }));
      });

      socket.on("user-stop-typing", (user) => {
        set((state) => {
          const typingUsers = state.typingUsers.filter(
            (u) => u.userId !== user.userId,
          );

          return {
            typingUsers,
            isTyping: typingUsers.length > 0,
          };
        });
      });

      socket.on("chat-member-left", (data) => {
        set((state) => ({
          chats: state.chats.map((chat) =>
            chat.id === data?.roomId
              ? {
                  ...chat,
                  members: (chat.members || []).filter(
                    (member) =>
                      (member?._id || member)?.toString() !== data?.userId,
                  ),
                }
              : chat,
          ),
        }));
      });

      socket.on("chat-deleted", (data) => {
        set((state) => {
          const updatedChats = state.chats.filter(
            (chat) => chat.id !== data?.roomId,
          );

          const isChatActive = state.activeChatUser?.id === data?.roomId;

          return {
            chats: updatedChats,
            activeChatUser: isChatActive ? null : state.activeChatUser,
            messages: isChatActive ? [] : state.messages,
          };
        });
      });

      socket.on("group-name-updated", (data) => {
        set((state) => {
          const updatedChats = state.chats.map((chat) => {
            if (chat.id === data?.roomId) {
              return {
                ...chat,
                name: data?.newName,
              };
            }
            return chat;
          });

          const updatedActiveChatUser =
            state.activeChatUser?.id === data?.roomId
              ? { ...state.activeChatUser, name: data?.newName }
              : state.activeChatUser;

          return {
            chats: updatedChats,
            activeChatUser: updatedActiveChatUser,
          };
        });
      });
    },

    cleanupSocket: () => {
      const { socket } = get();
      socket.off("connect");
      socket.off("message received");
      socket.off("message-deleted");
      socket.off("message-updated");
      socket.off("chat-member-left");
      socket.off("chat-deleted");
      socket.off("group-name-updated");
      socket.off("user-typing");
      socket.off("user-stop-typing");
      socket.off("getUsers");
    },

    // Initialize chats
    initializeChats: async () => {
      set({ isChatsLoading: true, isChatLoadingError: null });

      try {
        const response = await fetchChats();
        const data = response.data;
        set({ chats: data, isChatsLoading: false });
        return data;
      } catch (error) {
        console.error("Failed to fetch chats:", error);
        set({
          isChatLoadingError: error.message || "Failed to load chats",
          isChatsLoading: false,
        });
        throw error;
      }
    },
  };
});

export default useChatStore;
