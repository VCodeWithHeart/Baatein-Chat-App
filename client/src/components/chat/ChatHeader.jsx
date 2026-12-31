import useChatStore from "@/stores/useChatStore";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Info,
  MessageCircle,
  MoreVerticalIcon,
  User,
  Users,
  Video,
  Edit2,
  X,
  Search,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { getOnlineStatus } from "@/utils/userUtils";
import { useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";

const ChatHeader = ({ searchState, setSearchState }) => {
  const {
    activeChatUser,
    onlineUsers,
    messages,
    editGroupNameHandler,
    startChatHandler,
  } = useChatStore();
  const { userData } = useAuth();
  const onlineStatus = getOnlineStatus(activeChatUser, onlineUsers);
  const isGroupAdmin = useMemo(() => {
    if (activeChatUser?.type !== "group") return false;

    return (activeChatUser?.admins || []).some(
      (adminId) => String(adminId) === String(userData?.userId),
    );
  }, [activeChatUser, userData?.userId]);
  const totalMatches = useMemo(() => {
    const searchTerm = searchState.searchTerm.trim().toLowerCase();
    if (!searchTerm) return 0;

    return messages.filter((message) =>
      String(message.content).toLowerCase().includes(searchTerm),
    ).length;
  }, [messages, searchState.searchTerm]);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState(activeChatUser?.name || "");
  const [isEditing, setIsEditing] = useState(false);

  const handleEditGroupName = async () => {
    const trimmedName = newGroupName.trim();
    if (trimmedName.length < 3 || trimmedName.length > 50) return;
    setIsEditing(true);
    try {
      await editGroupNameHandler(activeChatUser?.id, trimmedName);
      setShowEditModal(false);
    } catch (error) {
      console.error("Failed to edit group name:", error);
    } finally {
      setIsEditing(false);
    }
  };

  const handleCloseEditModal = () => {
    setNewGroupName(activeChatUser?.name || "");
    setShowEditModal(false);
  };

  // Start a direct chat and close the group modal before the active chat changes.
  const handleMemberChatClick = async (e, member) => {
    e.stopPropagation();
    setShowMembersModal(false);

    try {
      await startChatHandler(userData, member);
    } catch (err) {
      console.error("Failed to open chat with member:", err);
    }
  };

  return (
    <>
      <div className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Left Section - User Info */}
          <div className="flex min-w-0 items-center space-x-3">
            {/* Avatar */}
            <div className="relative">
              <div className="baatein-avatar-mark flex h-10 w-10 items-center justify-center text-sm font-semibold text-indigo-700">
                {activeChatUser?.name
                  ?.split(" ")
                  .map((word) => word[0])
                  .join("")
                  .substring(0, 3)
                  .toUpperCase() || "U"}
              </div>
            </div>

            {/* User Details */}
            <div className="min-w-0">
              <div className="flex min-w-0 items-center space-x-2">
                <h1
                  className="truncate text-base font-semibold text-slate-900 max-w-[150px] sm:max-w-[180px] md:max-w-[260px]"
                  title={activeChatUser?.name || "User"}
                >
                  {activeChatUser?.name || "User"}
                </h1>

                {activeChatUser?.type.includes("group") && (
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                    Group
                  </span>
                )}
              </div>

              <div className="mt-0.5 flex items-center text-xs text-slate-500">
                <span
                  className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
                    onlineStatus === "green"
                      ? "bg-green-500"
                      : onlineStatus === "blue"
                        ? "bg-blue-500"
                        : "bg-gray-500"
                  }`}
                ></span>
                {onlineStatus === "green"
                  ? "Online"
                  : onlineStatus === "blue"
                    ? "Someone is Online"
                    : "Offline"}
              </div>
            </div>
          </div>

          {/* Right Section - Action Buttons */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                setSearchState({
                  ...searchState,
                  showSearch: !searchState.showSearch,
                  searchTerm: "",
                  currentMatchIndex: 0,
                });
              }}
              className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600"
            >
              <Search className="h-4 w-4" />
            </button>
            {/*
            <button className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600">
              <Video className="h-4 w-4" />
            </button>
            */}

            {/* NEW: Group Options Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600">
                  <MoreVerticalIcon className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 rounded-xl border border-gray-100 bg-white/90 backdrop-blur-sm shadow-lg p-2"
              >
                {activeChatUser?.type.includes("group") ? (
                  <>
                    {/* Group Members Option */}
                    <div
                      onClick={() => setShowMembersModal(true)}
                      className="flex items-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 mr-3">
                        <Users className="h-4 w-4" />
                      </div>
                      <span className="text-sm font-medium text-gray-700">
                        View Group Members
                      </span>
                    </div>

                    {/* Edit Group Name Option */}
                    {isGroupAdmin && (
                      <div
                        onClick={() => {
                          setShowEditModal(true);
                          setNewGroupName(activeChatUser?.name || "");
                        }}
                        className="flex items-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                      >
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 mr-3">
                          <Edit2 className="h-4 w-4" />
                        </div>
                        <span className="text-sm font-medium text-gray-700">
                          Edit Group Name
                        </span>
                      </div>
                    )}

                    {/* Divider */}
                    <div className="my-1 h-px bg-gray-100" />

                    {/* Group ID */}
                    <div className="flex items-center p-3 rounded-lg hover:bg-gray-50 cursor-default">
                      <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 mr-3">
                        <Info className="h-4 w-4" />
                      </div>
                      <span className="text-xs text-gray-500">
                        Group ID: {activeChatUser?.id}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Profile Option */}
                    <div className="flex items-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer">
                      <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 mr-3">
                        <User className="h-4 w-4" />
                      </div>
                      <span className="text-sm font-medium text-gray-700">
                        View Profile
                      </span>
                    </div>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      {searchState.showSearch && (
        <div className="border-b border-gray-200 dark:border-gray-700 p-3 bg-white/80 backdrop-blur-sm flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search messages..."
              value={searchState.searchTerm}
              onChange={(e) => {
                setSearchState({
                  ...searchState,
                  searchTerm: e.target.value,
                  currentMatchIndex: 0,
                });
              }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              autoFocus
            />
            {searchState.searchTerm && (
              <button
                type="button"
                onClick={() =>
                  setSearchState({
                    ...searchState,
                    searchTerm: "",
                    currentMatchIndex: 0,
                  })
                }
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-indigo-600"
                aria-label="Clear message search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {searchState.searchTerm && totalMatches > 0 && (
            <span className="text-sm font-medium text-gray-600 min-w-fit">
              {searchState.currentMatchIndex + 1} of {totalMatches}
            </span>
          )}

          {searchState.searchTerm && totalMatches > 0 && (
            <>
              <button
                onClick={() => {
                  const newIndex =
                    searchState.currentMatchIndex === 0
                      ? totalMatches - 1
                      : searchState.currentMatchIndex - 1;
                  setSearchState({
                    ...searchState,
                    currentMatchIndex: newIndex,
                  });
                  const event = new CustomEvent("scrollToMatch", {
                    detail: newIndex,
                  });
                  window.dispatchEvent(event);
                }}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                title="Previous match"
              >
                <ChevronUp size={18} className="text-gray-600" />
              </button>

              <button
                onClick={() => {
                  const newIndex =
                    searchState.currentMatchIndex === totalMatches - 1
                      ? 0
                      : searchState.currentMatchIndex + 1;
                  setSearchState({
                    ...searchState,
                    currentMatchIndex: newIndex,
                  });
                  const event = new CustomEvent("scrollToMatch", {
                    detail: newIndex,
                  });
                  window.dispatchEvent(event);
                }}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                title="Next match"
              >
                <ChevronDown size={18} className="text-gray-600" />
              </button>
            </>
          )}

          <button
            onClick={() => {
              setSearchState({
                searchTerm: "",
                showSearch: false,
                currentMatchIndex: 0,
                totalMatches: 0,
              });
            }}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X size={18} className="text-gray-600" />
          </button>
        </div>
      )}

      {/* View Group Members Modal */}
      {showMembersModal && (
        <div
          className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50"
          onClick={() => setShowMembersModal(false)}
        >
          <div
            className="bg-white rounded-lg shadow-2xl p-6 w-full max-w-lg mx-4 max-h-[80vh] overflow-y-auto transform transition-all"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-semibold text-slate-900">
                Group Members
              </h2>
              <button
                onClick={() => setShowMembersModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600"
              >
                <X size={18} />
              </button>
            </div>

            {/* Members List */}
            <div className="space-y-1">
              {activeChatUser?.members && activeChatUser.members.length > 0 ? (
                activeChatUser.members.map((member, idx) => {
                  const isCurrentUser = member?._id === userData?._id;

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isCurrentUser}
                      onClick={(event) => handleMemberChatClick(event, member)}
                      className="group flex w-full items-center gap-3 rounded-md p-3 text-left transition-colors enabled:cursor-pointer enabled:hover:bg-slate-50 disabled:cursor-default"
                    >
                      <div className="baatein-avatar-mark flex h-9 w-9 shrink-0 items-center justify-center text-sm font-medium text-indigo-700">
                        {member?.username?.charAt(0)?.toUpperCase() || "?"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="truncate font-medium text-slate-800">
                          {member?.username || "Unknown"}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {member?.email || "Member"}
                        </p>
                      </div>
                      {!isCurrentUser && (
                        <span className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition-colors group-hover:bg-slate-100 group-hover:text-indigo-600">
                          <MessageCircle className="h-5 w-5" />
                        </span>
                      )}
                    </button>
                  );
                })
              ) : (
                <p className="text-center text-gray-500 py-4">No members</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Group Name Modal */}
      {showEditModal && (
        <div
          className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50"
          onClick={handleCloseEditModal}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-lg mx-4 transform transition-all"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center mb-6">
              <div className="w-12 bg-blue-100 rounded-full flex items-center justify-center shrink-0 mr-3 self-stretch min-h-12">
                <Edit2 size={24} className="text-blue-600" />
              </div>
              <div className="min-w-0">
                <h2 className="text-2xl font-bold text-gray-900">
                  Edit Group Name
                </h2>
                <p className="text-gray-600 text-sm">
                  Update your group name to something new
                </p>
              </div>
              <button
                onClick={handleCloseEditModal}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors ml-auto self-start"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>

            {/* Content */}
            <div className="mb-8">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Group Name
              </label>
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Enter new group name"
                maxLength={50}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    handleEditGroupName();
                  }
                }}
              />
              <p
                className={`text-xs mt-2 ${
                  newGroupName.trim().length < 3
                    ? "text-red-500"
                    : "text-gray-500"
                }`}
              >
                {newGroupName.trim().length < 3
                  ? "Group name must be at least 3 characters"
                  : `${newGroupName.length} / 50 characters`}
              </p>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 justify-end">
              <button
                onClick={handleCloseEditModal}
                className="px-6 py-2.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleEditGroupName}
                disabled={
                  isEditing ||
                  newGroupName.trim().length < 3 ||
                  newGroupName.length > 50
                }
                className="px-6 py-2.5 text-white bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isEditing && (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                Update
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatHeader;
