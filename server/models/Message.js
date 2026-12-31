// models/Message.js
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      trim: true,
    },
    // Lets optimistic client messages reconcile with the persisted message after send/broadcast.
    clientMessageId: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    isEdited: {
      type: Boolean,
      default: false,
    },
    // for future: files, images, etc.
    // attachments: [ ... ],
  },
  { timestamps: true },
);

module.exports = mongoose.model("Message", messageSchema);
