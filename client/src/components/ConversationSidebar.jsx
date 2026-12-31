import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { MessageCircle, MoreVertical, Trash2, X, Edit2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import useUIStore from "@/stores/useUIStore";
import useChatStore from "@/stores/useChatStore";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { getOnlineStatus } from "@/utils/userUtils";
import { formatRelativeTime } from "@/utils/dateUtils";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";

const ConversationSidebar = () => {
  const { userData } = useAuth();
  const {
    setShowGroupModal,
    sidebarOpen,
    setSidebarOpen,
    openDeleteModal,
    openEditModal,
  } = useUIStore();
  const {
    chats,
    onlineUsers,
    isChatsLoading,
    isChatLoadingError,
    activeChatUser,
    setActiveChatUser,
    getMessagesForUser,
  } = useChatStore();

  const [openMenuId, setOpenMenuId] = useState(null);
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openMenuId !== null) {
        const menuButton = event.target.closest("[data-menu-button]");
        const menuContent = event.target.closest("[data-menu-content]");
        if (!menuButton && !menuContent) {
          setOpenMenuId(null);
        }
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [openMenuId]);

  const handleInitializeChat = (chatObj) => {
    setSidebarOpen(false);

    if (chatObj?.id === activeChatUser?.id) return;
    setActiveChatUser(chatObj);
    getMessagesForUser(chatObj);
  };

  const handleOpenDelete = (e, chatObj) => {
    e.stopPropagation();
    setOpenMenuId(null);
    openDeleteModal(chatObj);
  };

  const handleOpenEdit = (e, chatObj) => {
    e.stopPropagation();
    setOpenMenuId(null);
    openEditModal(chatObj);
  };

  return (
    <aside
      className={`${
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      } md:translate-x-0 transition-transform duration-300 ease-in-out border-r border-slate-200 bg-white w-full md:w-80 lg:w-96 flex flex-col h-[calc(100dvh-117.6px)] fixed md:h-full md:static z-40`}
    >
      {/* Header Section */}
      <div className="border-b border-slate-200 px-5 py-4">
        <h2 className="flex items-center text-base font-semibold text-slate-900">
          <MessageCircle className="mr-2 h-5 w-5 text-indigo-600" />
          Conversations
        </h2>
      </div>

      {/* Conversations List */}
      <div className="sidebar-scrollbar flex-1 overflow-y-auto max-h-[calc(100vh-242px)] md:max-h-none">
        {isChatsLoading ? (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-2" />
            <p className="text-sm text-gray-500">Loading conversations...</p>
          </div>
        ) : isChatLoadingError ? (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="w-10 h-10 mb-2 rounded-full bg-red-100 flex items-center justify-center">
              <svg
                className="w-5 h-5 text-red-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                ></path>
              </svg>
            </div>
            <p className="text-sm text-red-500">Error loading conversations</p>
          </div>
        ) : chats?.length === 0 && !isChatsLoading ? (
          <div className="flex flex-col items-center justify-center h-full p-6 text-center">
            <div className="w-16 h-16 mb-3 rounded-full bg-gray-100 flex items-center justify-center">
              <MessageCircle className="h-6 w-6 text-gray-400" />
            </div>
            <h3 className="font-medium text-gray-800 mb-1">
              No conversations yet
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Start a new chat to begin
            </p>
          </div>
        ) : (
          <div>
            {chats?.map((chatObj, i) => {
              const onlineStatus = getOnlineStatus(chatObj, onlineUsers);
              const isGroupAdmin = (chatObj?.admins || []).some(
                (adminId) => String(adminId) === String(userData?.userId),
              );

              return (
                <div
                  key={i}
                  className={cn(
                    "group relative cursor-pointer border-l-[3px] transition-colors duration-150",
                    String(activeChatUser?.id || activeChatUser?._id) ===
                      String(chatObj?.id || chatObj?._id)
                      ? "border-indigo-600 bg-indigo-50/70"
                      : "border-transparent hover:bg-slate-50",
                  )}
                  onClick={() => handleInitializeChat(chatObj)}
                >
                  <div className="p-4 flex items-center gap-3">
                    <div className="relative shrink-0">
                      <Avatar className="w-11 h-11 border border-indigo-100">
                        <AvatarImage
                          src={chatObj?.avatar}
                          alt={chatObj?.name}
                        />
                        <AvatarFallback className="baatein-avatar-mark font-medium text-indigo-700">
                          {chatObj?.name?.[0]?.toUpperCase() || "?"}
                        </AvatarFallback>
                      </Avatar>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span
                            className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white
                           ${
                             onlineStatus === "green"
                               ? "bg-indigo-500"
                               : onlineStatus === "blue"
                                 ? "bg-indigo-400"
                                 : "bg-slate-400"
                           }`}
                          ></span>
                        </TooltipTrigger>
                        <TooltipContent
                          className="[&_svg]:hidden!"
                          align="right"
                          sideOffset={4}
                          side="right"
                        >
                          <p
                            className={`rounded-md px-2 py-1 text-xs text-slate-700 ${
                              onlineStatus === "green"
                                ? "bg-indigo-50"
                                : onlineStatus === "blue"
                                  ? "bg-indigo-50"
                                  : "bg-slate-100"
                            }`}
                          >
                            {onlineStatus === "green"
                              ? "Online"
                              : onlineStatus === "blue"
                                ? "Someone is online"
                                : "Offline"}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    <div className="flex-1 min-w-0 overflow-hidden">
                      <h3 className="font-medium text-slate-900 truncate mb-1">
                        {chatObj?.name}
                      </h3>

                      <p className="text-sm text-slate-500 truncate">
                        {chatObj?.lastMessage?.content || "No messages yet"}
                      </p>
                    </div>

                    {/* Timestamp and three-dots menu */}
                    <div className="relative w-20 shrink-0 self-stretch flex flex-col items-end justify-between ml-1">
                      <span className="whitespace-nowrap text-xs text-slate-400">
                        {formatRelativeTime(
                          chatObj?.lastMessage?.createdAt || chatObj?.updatedAt,
                          currentTime,
                        )}
                      </span>
                      <button
                        data-menu-button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(
                            openMenuId === chatObj.id ? null : chatObj.id,
                          );
                        }}
                        className="rounded-md p-1 text-slate-500 opacity-0 transition-opacity hover:bg-slate-100 hover:text-indigo-600 group-hover:opacity-100 focus:opacity-100"
                      >
                        <MoreVertical size={18} />
                      </button>

                      {/* Dropdown Menu */}
                      {openMenuId === chatObj.id && (
                        <div
                          data-menu-content
                          className="absolute right-0 z-50 mt-1 w-56 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
                        >
                          {/* Edit Group Name - Only for group administrators */}
                          {chatObj.isGroup && isGroupAdmin && (
                            <button
                              onClick={(e) => handleOpenEdit(e, chatObj)}
                              className="flex w-full items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
                            >
                              <Edit2 size={16} />
                              Edit Group Name
                            </button>
                          )}

                          <button
                            onClick={(e) => handleOpenDelete(e, chatObj)}
                            className={`w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 whitespace-nowrap transition-colors ${
                              chatObj.isGroup ? "rounded-b-lg" : "rounded-lg"
                            }`}
                          >
                            <Trash2 size={16} />
                            Delete Chat
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Start Group Chat Button */}
      <div className="p-4 border-t border-slate-200 bg-white">
        <Button
          className="w-full rounded-md bg-indigo-600 py-2.5 font-medium text-white shadow-sm hover:bg-indigo-700"
          onClick={() => setShowGroupModal(true)}
        >
          <span className="mr-2">+</span> Start Group Chat
        </Button>
      </div>
    </aside>
  );
};

export default ConversationSidebar;
