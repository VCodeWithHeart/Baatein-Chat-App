import { useAuth } from "@/context/AuthContext";
import useChatStore from "@/stores/useChatStore";
import { formatDateLabel, isSameDay } from "@/utils/dateUtils";
import {
  Check,
  MessageCircle,
  MoreVertical,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "../ui/input";

const MessagesList = ({ messagesEndRef, searchState }) => {
  const { userData } = useAuth();
  const {
    activeChatUser,
    messages,
    loadingMessages,
    isTyping,
    typingUsers,
    deleteMessageHandler,
    editMessageHandler,
    retryMessageHandler,
  } = useChatStore();

  // Local message action state
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState("");
  const [messageToDelete, setMessageToDelete] = useState(null);
  const [isDeletingMessage, setIsDeletingMessage] = useState(false);
  const messageRefs = useRef({});

  const matchedMessages = useMemo(() => {
    const searchTerm = searchState.searchTerm.trim().toLowerCase();
    if (!searchTerm) return [];

    return messages
      .map((msg, index) => ({
        messageId: msg._id,
        messageIndex: index,
        content: msg.content,
      }))
      .filter((msg) => msg.content.toLowerCase().includes(searchTerm));
  }, [messages, searchState.searchTerm]);

  // Function to start editing
  const handleEditClick = (msg) => {
    setEditingMessageId(msg._id);
    setEditText(msg.content);
  };

  // Function to cancel editing
  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditText("");
  };

  // Scroll to matched message
  useEffect(() => {
    const handleScrollToMatch = (event) => {
      const index = event.detail;
      if (matchedMessages[index]) {
        const messageId = matchedMessages[index].messageId;
        setTimeout(() => {
          messageRefs.current[messageId]?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }, 100);
      }
    };

    window.addEventListener("scrollToMatch", handleScrollToMatch);
    return () =>
      window.removeEventListener("scrollToMatch", handleScrollToMatch);
  }, [matchedMessages]);

  // Function to submit edit
  const handleUpdate = async (messageId) => {
    if (!editText.trim()) return;
    try {
      await editMessageHandler(messageId, { content: editText });
      setEditingMessageId(null);
      setEditText("");
    } catch (error) {
      console.error("Failed to update message", error);
    }
  };

  const handleDelete = (messageId) => {
    setMessageToDelete(messageId);
  };

  const handleConfirmDelete = async () => {
    if (!messageToDelete) return;

    setIsDeletingMessage(true);
    try {
      await deleteMessageHandler(messageToDelete);
      setMessageToDelete(null);
    } catch (error) {
      console.log("error: failed to delete message", error);
    } finally {
      setIsDeletingMessage(false);
    }
  };

  // Keeps retry behavior out of JSX and prevents the row click from opening the chat.
  const createRetryMessageHandler = (messageId) => (event) => {
    event.stopPropagation();
    retryMessageHandler(messageId).catch(() => {});
  };

  // Function to render highlighted text
  const renderHighlightedText = (
    text,
    searchTerm,
    messageId,
    isCurrentUser,
  ) => {
    if (!searchTerm.trim()) return text;

    const regex = new RegExp(
      `(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
      "gi",
    );
    const parts = text.split(regex);
    const isCurrentMatch =
      searchState.searchTerm &&
      matchedMessages[searchState.currentMatchIndex]?.messageId === messageId;

    return parts.map((part, idx) => {
      if (regex.test(part)) {
        return (
          <span
            key={idx}
            className={`${
              isCurrentUser
                ? isCurrentMatch
                  ? "bg-yellow-300 text-gray-900 font-bold rounded-sm px-0.5"
                  : "bg-yellow-200/90 text-gray-900 font-semibold rounded-sm px-0.5"
                : isCurrentMatch
                  ? "bg-yellow-300 text-gray-900 font-bold"
                  : "bg-yellow-100 text-gray-900"
            }`}
          >
            {part}
          </span>
        );
      }
      return part;
    });
  };

  return (
    <div className="chat-backdrop flex-1 overflow-y-auto p-4 sidebar-scrollbar">
      {!activeChatUser?.id ? (
        <div className="flex h-full flex-col items-center justify-center px-6 text-center text-slate-500">
          <div className="mb-6 flex flex-col items-center gap-4">
            <div className="baatein-logo-mark flex h-20 w-20 items-center justify-center">
              <MessageCircle className="h-10 w-10" strokeWidth={1.8} />
            </div>
            <span className="text-2xl font-semibold tracking-normal text-indigo-600">
              Baatein
            </span>
          </div>
          <h2 className="text-base font-semibold text-slate-800">
            Select a conversation
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Choose a chat from the sidebar to view messages and continue the conversation.
          </p>
        </div>
      ) : loadingMessages ? (
        <div className="flex justify-center py-8">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : messages?.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center text-slate-500">
          <div className="mb-3 rounded-full border border-slate-200 bg-white p-4 shadow-sm">
            <MessageCircle className="h-7 w-7 text-indigo-600" />
          </div>
          <p className="text-sm font-medium">No messages yet</p>
          <p className="mt-1 text-xs text-slate-400">Start the conversation.</p>
        </div>
      ) : (
        messages.map((msg, index) => {
          const isStartOfDay =
            index === 0 ||
            !isSameDay(
              new Date(messages[index - 1].createdAt),
              new Date(msg.createdAt),
            );

          const isCurrentUser = msg?.sender?._id === userData?.userId;
          const isEditing = editingMessageId === msg._id;
          const isSequence =
            index > 0 && messages[index - 1]?.sender?._id === msg?.sender?._id;

          return (
            <React.Fragment key={msg._id || index}>
              {/* Date separator - now inside the scrollable area */}
              {isStartOfDay && (
                <div className="flex justify-center my-4">
                  <span className="bg-gray-200 text-gray-600 px-3 py-1 rounded-full text-xs">
                    {formatDateLabel(msg.createdAt)}
                  </span>
                </div>
              )}

              {/* Message bubble */}
              <div
                className={`flex w-full group ${
                  isCurrentUser ? "justify-end" : "justify-start"
                } ${isSequence ? "mt-1" : "mt-4"}`}
              >
                {/* Avatar: Only show for others, and only if it's the start of a sequence or standalone */}
                {!isCurrentUser && (
                  <div
                    className={`flex flex-col justify-end mr-2 w-8 ${
                      isSequence ? "invisible" : ""
                    }`}
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-100 shadow-sm">
                      <span className="text-xs font-semibold uppercase text-slate-600">
                        {msg?.sender?.username?.charAt(0)}
                      </span>
                    </div>
                  </div>
                )}

                <div
                  className={`flex items-end gap-2 max-w-[75%] ${
                    isCurrentUser ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <div
                    className={`relative px-4 py-2.5 shadow-sm transition-all ${
                      isCurrentUser
                        ? "bg-indigo-600 text-white rounded-lg rounded-tr-sm"
                        : "bg-white text-slate-800 border border-slate-200 rounded-lg rounded-tl-sm"
                    }`}
                  >
                    {/* Username: Only show for others in group chats */}
                    {!isCurrentUser && !isSequence && (
                      <span className="mb-1 block text-[11px] font-semibold text-indigo-600">
                        {msg?.sender?.username}
                      </span>
                    )}

                    {/* Conditional Rendering: Edit Input vs Text */}
                    {isEditing ? (
                      <div className="flex flex-col space-y-2 min-w-[220px]">
                        <Input
                          multiline="true"
                          className={`min-h-10 text-sm border-none focus-visible:ring-1 focus-visible:ring-offset-0 ${
                            isCurrentUser
                              ? "bg-white/10 text-white placeholder:text-white/50 focus-visible:ring-white/30"
                              : "bg-slate-50 text-slate-900 focus-visible:ring-indigo-400"
                          }`}
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleUpdate(msg._id);
                            if (e.key === "Escape") handleCancelEdit();
                          }}
                          autoFocus
                        />
                        <div className="flex justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className={`h-6 w-6 hover:bg-black/10 cursor-pointer ${
                              isCurrentUser
                                ? "text-red-200 hover:text-red-100"
                                : "text-red-500 hover:text-red-600"
                            }`}
                            onClick={handleCancelEdit}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className={`h-6 w-6 hover:bg-black/10 cursor-pointer ${
                              isCurrentUser
                                ? "text-green-200 hover:text-green-100"
                                : "text-green-600 hover:text-green-700"
                            }`}
                            onClick={() => handleUpdate(msg._id)}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-end gap-2">
                        <p
                          ref={(el) => {
                            if (el) messageRefs.current[msg._id] = el;
                          }}
                          className={`text-sm leading-relaxed whitespace-pre-wrap ${
                            isCurrentUser ? "text-white" : "text-gray-800"
                          }`}
                        >
                          {searchState.searchTerm
                            ? renderHighlightedText(
                                typeof msg?.content === "object"
                                  ? JSON.stringify(msg.content)
                                  : msg?.content,
                                searchState.searchTerm,
                                msg._id,
                                isCurrentUser,
                              )
                            : typeof msg?.content === "object"
                              ? JSON.stringify(msg.content)
                              : msg?.content}
                          {msg.isEdited && (
                            <span className="text-[10px] ml-1 opacity-60 italic">
                              (edited)
                            </span>
                          )}
                        </p>
                        <span
                          className={`min-w-fit text-[10px] ${
                            isCurrentUser ? "text-indigo-100" : "text-slate-400"
                          }`}
                        >
                          {new Date(msg?.createdAt)?.toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {msg.failed && (
                          <button
                            type="button"
                            aria-label="Retry sending message"
                            title="Retry sending message"
                            onClick={createRetryMessageHandler(msg._id)}
                            className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Options Menu (Three Dots) */}
                  {isCurrentUser &&
                    !isEditing &&
                    !msg.pending &&
                    !msg.failed && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-full hover:bg-gray-200/50"
                          >
                            <MoreVertical className="h-3.5 w-3.5 text-gray-500" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-36 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
                        >
                          <DropdownMenuItem
                            onClick={() => handleEditClick(msg)}
                            className="cursor-pointer rounded-md px-3 py-2 text-xs text-slate-700 focus:bg-indigo-50 focus:text-indigo-700"
                          >
                            <span className="flex items-center">
                              <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                            </span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleDelete(msg._id)}
                            className="cursor-pointer rounded-md px-3 py-2 text-xs text-red-600 focus:bg-red-50 focus:text-red-700"
                          >
                            <span className="flex items-center">
                              <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                            </span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                </div>
              </div>
            </React.Fragment>
          );
        })
      )}

      {/* Improved Typing Indicator */}
      {isTyping && (
        <div className="flex items-center gap-2 mt-4 ml-10 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-3">
            <span className="text-xs font-medium text-gray-500">
              {typingUsers?.length > 2
                ? "Several people are typing"
                : `${typingUsers?.map((c) => c.username).join(", ")} is typing`}
            </span>
            <div className="flex space-x-1">
              <span
                className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce"
                style={{ animationDelay: "0ms" }}
              />
              <span
                className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce"
                style={{ animationDelay: "150ms" }}
              />
              <span
                className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce"
                style={{ animationDelay: "300ms" }}
              />
            </div>
          </div>
        </div>
      )}

      {messageToDelete && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/30 p-4 backdrop-blur-sm"
          onClick={() => setMessageToDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-message-title"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                <Trash2 className="h-5 w-5" />
              </div>
              <h2 id="delete-message-title" className="text-lg font-semibold text-slate-900">
                Delete message?
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-slate-500">
              This message will be removed. This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setMessageToDelete(null)}
                disabled={isDeletingMessage}
                className="rounded-md border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmDelete}
                disabled={isDeletingMessage}
                className="rounded-md bg-red-600 text-white hover:bg-red-700"
              >
                {isDeletingMessage ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Auto-scroll anchor */}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessagesList;
