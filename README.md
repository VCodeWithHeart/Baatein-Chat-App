# Baatein Chat App

Baatein is a full-stack real-time chat application with direct chats, group chats, message editing/deletion, typing indicators, online presence, and group administration.

## Stack

### Client

- React 19
- Vite 7
- React Router
- Zustand
- Axios
- Socket.IO Client
- React Hook Form and Zod
- Tailwind CSS
- Radix UI components
- Lucide icons

### Server

- Node.js
- Express 5
- MongoDB with Mongoose 9
- Socket.IO
- JWT authentication
- bcryptjs password hashing
- CORS

## Features

- User registration and login
- JWT-protected REST APIs
- JWT-authenticated Socket.IO connections
- Direct and group chat creation
- Chat member and group admin data
- Group renaming restricted to group administrators
- Message sending, editing, and deletion
- Sender ownership checks for message edits/deletes
- Real-time message, edit, delete, typing, presence, and chat events
- Optimistic pending message handling
- Search and message grouping in the chat interface
- Direct-chat deletion with a confirmation workflow
- Group leave behavior

## Repository Layout

```text
Baatein-Chat-App/
├── client/                 # React/Vite frontend
│   ├── src/components/     # Application and reusable UI components
│   ├── src/context/        # Authentication context
│   ├── src/hooks/          # API and search hooks
│   ├── src/lib/            # Axios and Socket.IO setup
│   ├── src/pages/          # Login, registration, and home views
│   ├── src/services/       # REST API calls
│   └── src/stores/         # Zustand application state
└── server/                 # Express/MongoDB/Socket.IO backend
    ├── config/             # Database connection
    ├── controllers/        # REST request handlers
    ├── middleware/         # JWT authorization
    ├── models/             # Mongoose schemas
    └── routes/             # Express routes
```

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB Atlas or a reachable MongoDB instance
- Two terminal sessions, one for the client and one for the server

## Environment Variables

Create `server/.env`:

```env
PORT=3000
FRONTEND_URL=http://localhost:4000
JWT_SECRET=replace-with-a-long-random-secret
MONGODB_URI=mongodb://localhost:27017/chatapp
NODE_ENV=development
```

Create `client/.env`:

```env
VITE_BASE_URL=http://localhost:3000
```

Do not commit real credentials or secrets. The server uses `MONGODB_URI` and `JWT_SECRET`; the client uses `VITE_BASE_URL` for both REST and Socket.IO connections.

## Installation

Install dependencies independently in both directories:

```powershell
cd server
npm install

cd ../client
npm install
```

## Running Locally

Start the backend:

```powershell
cd server
npm run dev
```

Start the frontend in another terminal:

```powershell
cd client
npm run dev
```

The default local URLs are:

- Frontend: `http://localhost:4000`
- Backend: `http://localhost:3000`
- REST API prefix: `http://localhost:3000/api`

## Available Commands

### Client

```powershell
npm run dev      # Start Vite development server
npm run build    # Create production build
npm run lint     # Run ESLint
npm run preview  # Preview production build
```

### Server

```powershell
npm run dev      # Start server with nodemon
npm start        # Start server with Node.js
```

The server currently has no test script or automated test suite.

## API Overview

All routes below are relative to `/api`. Auth routes are public; chat, room, message, and user routes require a bearer token.

- `POST /auth/register` - register a user
- `POST /auth/login` - log in and receive a JWT
- `GET /chats` - fetch chats for the authenticated user
- `DELETE /chats/:roomId` - delete/leave a chat
- `PUT /chats/:roomId` - rename a group; group admin required
- `POST /rooms/direct` - create or reuse a direct chat
- `POST /rooms/group` - create a group chat
- `GET /messages/:roomId` - fetch messages for an accessible room
- `POST /messages` - send a message
- `PUT /messages/:messageId` - edit an owned message
- `DELETE /messages/:messageId` - delete an owned message
- `GET /users/search` - search for users

## Interview Preparation Guide

For a detailed Hinglish walkthrough of authentication, architecture, schemas, Socket.IO behavior, typing/presence design, system design, folder structure, and interview questions, see [INTERVIEW_GUIDE.md](INTERVIEW_GUIDE.md).

## Current Review Notes

- Direct-chat deletion is destructive: the room and its messages are removed for both participants. The UI should clearly warn that the operation is permanent.
- Group rename authorization is enforced on the server and the rename control is limited to group administrators in the UI.
- Message loading currently fetches the complete room history rather than cursor-paginated history; `hasMore` pagination is not implemented.
- Socket reconnection currently re-registers the authenticated user but does not explicitly re-fetch missed messages or provide a reconnect history reconciliation flow.
- REST and Socket.IO CORS currently use `FRONTEND_URL`; production deployments should use an explicit environment-specific origin allowlist.
- No automated integration or E2E tests are currently present.
- The current client lint run reports existing `no-undef` errors in `client/src/components/GroupCreationModal.jsx`.
