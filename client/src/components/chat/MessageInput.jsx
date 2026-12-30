import React, { useEffect, useRef, useState } from "react";
import { Textarea } from "../ui/textarea";
import EmojiPicker from "emoji-picker-react";
import { Smile, Paperclip, SendHorizontal } from "lucide-react";
import useChatStore from "@/stores/useChatStore";
import { useAuth } from "@/context/AuthContext";
import { Button } from "../ui/button";

const MessageInput = ({ messagesEndRef }) => {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const emojiRef = useRef(null);
  const { userData } = useAuth();

  const { messages, isTyping, message, setMessage, sendMessageHandler } =
    useChatStore();

  const handleWriteMessage = (e) => {
    setMessage(e.target.value);
  };

  const handleSend = () => {
    if (!message.trim()) return;
    sendMessageHandler(userData).catch(() => {});
  };

  const onEmojiClick = (emojiObject) => {
    setMessage(message + emojiObject.emoji);
  };

  // Scroll to bottom whenever messages change or someone starts typing
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping, messagesEndRef]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (emojiRef.current && !emojiRef.current.contains(event.target)) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative border-t border-slate-200 bg-white px-4 py-3">
      {showEmojiPicker && (
        <div
          ref={emojiRef}
          className="absolute bottom-20 left-4 z-50 overflow-hidden rounded-lg border border-slate-200 shadow-xl"
        >
          <EmojiPicker
            onEmojiClick={onEmojiClick}
            theme="auto"
            searchDisabled={false}
            width={300}
            height={400}
          />
        </div>
      )}
      <div className="mx-auto flex max-w-3xl items-end gap-2">
        <Button
          variant="ghost"
          size="icon"
          className={`h-11 w-11 rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 ${
            showEmojiPicker ? "bg-indigo-50 text-indigo-600" : ""
          }`}
          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
        >
          <Smile className="h-5 w-5" />
        </Button>
        {/*
        <Button
          variant="ghost"
          size="icon"
          className="h-11 w-11 rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
        >
          <Paperclip className="h-5 w-5" />
        </Button>
        */}

        <div className="min-w-0 flex-1">
          <Textarea
            placeholder="Type a message..."
            className="max-h-[200px] min-h-11 resize-none rounded-md border-slate-300 bg-slate-50 px-3 py-3 focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-100"
            value={message}
            onChange={handleWriteMessage}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
        </div>

        <Button
          size="icon"
          className="h-11 w-11 rounded-md bg-indigo-600 text-white shadow-sm hover:bg-indigo-700"
          onClick={handleSend}
        >
          <SendHorizontal className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
};

export default MessageInput;
