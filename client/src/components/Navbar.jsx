import React from "react";
import { Button } from "@/components/ui/button";
import { Menu, MessageCircle, Users, Settings, LogOut } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import useUIStore from "@/stores/useUIStore";
import useChatStore from "@/stores/useChatStore";
import UserSearchBar from "./navbar/UserSearchBar";

export const Navbar = () => {
  const { tokenSetter, userData } = useAuth();
  const { sidebarOpen, setSidebarOpen } = useUIStore();
  const { startChatHandler } = useChatStore();

  const handleStartChat = async (user) => {
    try {
      await startChatHandler(userData, user);
    } catch (error) {
      console.error("Failed to start chat:", error);
    }
  };

  const handleLogout = () => {
    tokenSetter(null);
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white">
      <div className="mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo Section */}
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="icon"
              className="cursor-pointer md:hidden gap-2! justify-start mr-0!"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu className="h-5 w-5 text-gray-500" />
            </Button>
            <div className="flex items-center space-x-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
                <MessageCircle className="h-5 w-5" />
              </div>
              <span className="text-lg font-semibold tracking-normal text-slate-900">
                Baatein
              </span>
            </div>
          </div>

          {/* Search Section */}
          <div className="hidden md:block max-w-xl mx-auto">
            <UserSearchBar className="w-96" onStartChat={handleStartChat} />
          </div>

          {/* Right Side Controls */}
          <div className="flex items-center space-x-3">
            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-9 w-9 rounded-full"
                >
                  <Avatar className="h-9 w-9">
                    <AvatarImage
                      src={userData?.avatar || "/avatars/01.png"}
                      alt={userData?.username || "User"}
                    />
                    <AvatarFallback className="bg-gray-100 text-gray-600">
                      <span className="font-medium">
                        {userData?.username
                          ?.split(" ")
                          ?.map((c) => c?.charAt(0)?.toUpperCase())
                          ?.join("") || "U"}
                      </span>
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-72 p-1 bg-white/95 backdrop-blur-xl border border-gray-100 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1)] rounded-2xl animate-in fade-in zoom-in-95 duration-200"
                align="end"
                sideOffset={8}
              >
                {/* Header Section */}
                <DropdownMenuLabel className="font-normal p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full border border-indigo-100 bg-indigo-50 text-indigo-700">
                      <span className="text-base font-semibold">
                        {userData?.username?.charAt(0).toUpperCase()}
                      </span>
                    </div>

                    {/* User Info */}
                    <div className="flex flex-col space-y-0.5 overflow-hidden">
                      <p className="text-sm font-bold text-gray-900 truncate">
                        {userData?.username}
                      </p>
                      <p className="text-xs text-gray-500 truncate font-medium max-w-40">
                        {userData?.email || "user@example.com"}
                      </p>
                    </div>
                  </div>
                </DropdownMenuLabel>

                <div className="px-1">
                  <DropdownMenuSeparator className="bg-gray-100 my-1" />
                </div>

                {/* Menu Items */}
                {/*
                  <div className="px-1 space-y-1">
                    <DropdownMenuItem className="cursor-pointer rounded-xl py-2.5 px-3 text-gray-700 focus:bg-gray-50 focus:text-violet-900 transition-all duration-200 group">
                      <div className="bg-gray-50 group-focus:bg-violet-100 border border-gray-100 group-focus:border-violet-200 p-2 rounded-lg mr-3 transition-colors">
                        <Users className="h-4 w-4 text-gray-500 group-focus:text-violet-600" />
                      </div>
                      <span className="font-medium text-sm">Profile</span>
                    </DropdownMenuItem>

                    <DropdownMenuItem className="cursor-pointer rounded-xl py-2.5 px-3 text-gray-700 focus:bg-gray-50 focus:text-violet-900 transition-all duration-200 group">
                      <div className="bg-gray-50 group-focus:bg-violet-100 border border-gray-100 group-focus:border-violet-200 p-2 rounded-lg mr-3 transition-colors">
                        <Settings className="h-4 w-4 text-gray-500 group-focus:text-violet-600" />
                      </div>
                      <span className="font-medium text-sm">Settings</span>
                    </DropdownMenuItem>
                  </div>
                */}

                <div className="px-1">
                  <DropdownMenuSeparator className="bg-gray-100 my-1" />
                </div>

                {/* Logout Section */}
                <div className="px-1 mb-1">
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer rounded-xl py-2.5 px-3 text-red-600 focus:bg-red-50 focus:text-red-700 transition-all duration-200 group"
                  >
                    <div className="bg-red-50 group-focus:bg-red-100 border border-red-50 group-focus:border-red-200 p-2 rounded-lg mr-3 transition-colors">
                      <LogOut className="h-4 w-4 text-red-500 group-focus:text-red-600" />
                    </div>
                    <span className="font-medium text-sm">Log out</span>
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="md:hidden px-4 py-2 border-t border-gray-200">
        <UserSearchBar onStartChat={handleStartChat} />
      </div>
    </nav>
  );
};

export default Navbar;
