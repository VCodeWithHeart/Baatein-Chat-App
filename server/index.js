const express = require("express");
require("dotenv").config();
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("./models/User");
const Room = require("./models/Room");
const { Server } = require("socket.io");
const { createServer } = require("http");
const cors = require("cors");
const connectDB = require("./config/connectDb");
const authRoutes = require("./routes/auth");
const chatRoutes = require("./routes/chat");
const roomRoutes = require("./routes/room");
const messageRoutes = require("./routes/messages");
const userRoutes = require("./routes/users");
const { protect } = require("./middleware/authMiddleware");

connectDB();

const app = express();
const server = createServer(app);

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL,
  },
});

app.set("io", io);

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication required"));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select("username");
    if (!user) return next(new Error("User not found"));

    socket.data.user = {
      userId: user._id.toString(),
      username: user.username,
    };
    next();
  } catch (error) {
    next(new Error("Invalid authentication token"));
  }
});

let onlineUsers = [];

const addUser = (userData, socketId) => {
  onlineUsers.push({
    userId: userData.userId,
    socketId,
    username: userData?.username,
  });
};

const removeUser = (socketId) => {
  onlineUsers = onlineUsers.filter((user) => user.socketId !== socketId);
};

const isRoomMember = async (roomId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(roomId)) return false;

  try {
    return Boolean(await Room.exists({ _id: roomId, members: userId }));
  } catch {
    return false;
  }
};

io.on("connection", (socket) => {
  console.log("a user connected", socket.id);

  socket.on("joinRoom", async (roomId) => {
    if (!(await isRoomMember(roomId, socket.data.user.userId))) return;

    if (socket.data.roomId) {
      socket.leave(socket.data.roomId);
    }

    socket.data.roomId = roomId;
    socket.join(roomId);
    console.log("User Joined Room with ID :-", roomId);
  });

  // Use the authenticated socket identity rather than client-provided user data.
  socket.on("addUser", () => {
    removeUser(socket.id);

    addUser(socket.data.user, socket.id);

    // const uniqueOnlineUsers = [
    //   ...new Map(onlineUsers.map((user) => [user.socketId, user])).values(),
    // ];

    // Sabhi logon ko updated list bhej do
    io.emit("getUsers", onlineUsers);
  });

  // typing events
  socket.on("typing", async ({ roomId } = {}) => {
    if (!(await isRoomMember(roomId, socket.data.user.userId))) return;

    socket.to(roomId).emit("user-typing", socket.data.user);
  });

  socket.on("stop-typing", async ({ roomId } = {}) => {
    if (!(await isRoomMember(roomId, socket.data.user.userId))) return;

    socket.to(roomId).emit("user-stop-typing", socket.data.user);
  });

  // 2. User chala gaya (Browser band kiya ya net gaya)
  socket.on("disconnect", () => {
    removeUser(socket.id);
    // Sabko bata do ki list change ho gayi hai
    io.emit("getUsers", onlineUsers);
  });
});

app.use(express.json());

app.use("/api/auth/", authRoutes);

app.use("/api/", protect, chatRoutes);

app.use("/api/rooms", protect, roomRoutes);
app.use("/api/messages", protect, messageRoutes);
app.use("/api/users", protect, userRoutes);

app.get("/", (req, res) => {
  res.send("Say Hello To Your Chat App!");
});

server.listen(process.env.PORT, () =>
  console.log(`Server is running on port ${process.env.PORT}`),
);
