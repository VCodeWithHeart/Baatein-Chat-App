// pages/Home.js
import React, { useEffect } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import useChatStore from "@/stores/useChatStore";
import Navbar from "@/components/Navbar";
import ConversationSidebar from "@/components/ConversationSidebar";
import ChatArea from "@/components/ChatArea";
import GroupCreationModal from "@/components/GroupCreationModal";
import GlobalModals from "@/components/GlobalModals";
import { useAuth } from "@/context/AuthContext";

const Home = () => {
  const { userData } = useAuth();
  const {
    connectSocket,
    disconnectSocket,
    initializeChats,
    setupSocketListeners,
    cleanupSocket,
  } = useChatStore();

  useEffect(() => {
    if (userData?.userId) {
      setupSocketListeners();
      connectSocket({ userId: userData.userId });
      initializeChats();
    }

    return () => {
      cleanupSocket();
      disconnectSocket();
    };
  }, [
    cleanupSocket,
    connectSocket,
    disconnectSocket,
    initializeChats,
    setupSocketListeners,
    userData?.userId,
  ]);

  return (
    <TooltipProvider>
      <div className="flex flex-col h-screen overflow-hidden bg-slate-50 text-slate-900">
        <Navbar />

        <div className="flex flex-1 min-h-0 overflow-hidden">
          <ConversationSidebar />
          <ChatArea />
        </div>
        <GroupCreationModal />
        <GlobalModals />
      </div>
    </TooltipProvider>
  );
};

export default Home;
