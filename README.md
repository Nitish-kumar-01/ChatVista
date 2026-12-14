# ChatVista — Real-Time Chat Application

> A full-stack real-time messaging application built with Node.js, Express, MongoDB, React, and Socket.io, featuring direct and group messaging, live presence tracking, typing indicators, and cloud avatar storage.

---

## Features

### Authentication & Account Security
- **User Registration**: Sign up with full name, required unique username (`@username`, 3–30 characters), email, password, and optional JPG avatar.
- **JWT Authentication**: Authenticated via JSON Web Tokens passed via the `Authorization: Bearer <token>` header (with `httpOnly` cookie support) for reliable authentication across both same-origin and cross-domain deployments.
- **Password Security**: Passwords salted and hashed with `bcryptjs` before database persistence.
- **Route Guards & Session Restore**: Client-side route protection (`ProtectedRoute`) and automatic session re-validation on page refresh via `GET /api/auth/me`.

### Real-Time 1-on-1 Messaging
- **Instant Messaging**: Direct bidirectional message delivery powered by Socket.io rooms with sub-second message delivery.
- **History Persistence**: Conversations and messages stored in MongoDB and loaded with pagination upon opening a chat.
- **Optimistic UI Updates**: Outgoing messages appear instantly in the chat window while awaiting server confirmation.

### Multi-User Group Chats
- **Group Creation**: Create named groups and select multiple members via a contact checklist.
- **Admin Management**: Group creators are assigned admin privileges with permissions to rename groups and add or remove members.
- **Attributed Messages**: Group messages display sender avatars, display names, and `@username` identifiers above message bubbles.

### Presence & Typing Indicators
- **Live Online Tracking**: Real-time presence detection powered by socket connection lifecycle, displaying active status dots and last-seen timestamps.
- **Live Typing Feedback**: Debounced typing indicators ("*username is typing...*") that broadcast to active conversation participants and dismiss automatically on inactivity.

### User Profiles & Avatar Hosting
- **Profile Customization**: Users can update their unique `@username` and add a custom bio (enforced 150-character limit).
- **ImageKit Cloud Storage**: Avatars are uploaded via Multer memory buffers directly to ImageKit CDN storage, strictly accepting JPG/JPEG files under 2MB.
- **Full-Size Lightbox Preview**: Interactive modal with dark backdrop blur to view high-resolution avatar photos from profile cards and popovers.
- **Profile Popover**: Read-only profile view allowing users to inspect contact details, presence, and bios from any chat header or message bubble.

### UX & Interface Design
- **Warm & Editorial Theme**: Custom-tailored color palette built on Cream (`#FAF6F0`), Sand (`#EFE7DC`), Terracotta (`#C1502E`), Ink (`#2B2B2B`), and Sage (`#4A6C4A`) with serif typography.
- **Dynamic List Sorting**: Conversations automatically bump to the top upon receiving incoming messages.
- **Unread Counters**: Real-time unread badges that increment per conversation and clear immediately when the conversation is opened.
- **Mobile Responsive Layout**: Adaptive layout featuring a collapsible drawer on mobile devices (<768px) with back-to-list navigation.

---

## Tech Stack

| Layer | Technology | Why It Was Chosen |
|---|---|---|
| **Frontend Framework** | React 19 (Vite) | Fast development server, rapid HMR, and component-driven UI architecture. |
| **Styling** | Tailwind CSS v4 | Flexible utility classes with custom theme tokens; zero runtime CSS overhead. |
| **Real-Time Layer** | Socket.io (Client & Server) | Event-driven WebSocket communication with automatic reconnection and built-in room abstractions. |
| **Backend Framework** | Node.js + Express | Lightweight, asynchronous event loop ideal for I/O-heavy chat and REST endpoints. |
| **Database** | MongoDB + Mongoose | Document-oriented schema flexibility for message trees, conversation memberships, and populated references. |
| **Cloud Storage** | ImageKit (Node.js SDK) | Reliable CDN image hosting that avoids file loss on ephemeral server containers. |
| **File Handling** | Multer (`memoryStorage`) | Buffers uploaded avatar files in memory for validation before streaming to ImageKit. |
| **Authentication** | JWT + `Authorization: Bearer` Header | Stateless token authorization using Bearer headers (with `httpOnly` cookie fallback) for cross-domain resilience. |
| **Password Hashing** | `bcryptjs` | Industry-standard slow hashing algorithm with automated salting. |
| **Hosting (Target)** | Flexible (Single-Origin or Split Hosting) | Supports Express serving the built React SPA on one origin, or split static frontend + Node.js WebSocket server hosting. |

---

## Architecture Overview

```
+---------------------------------------------------------------------------------+
|                                 CLIENT (React SPA)                              |
|                                                                                 |
|   +-------------------+    +--------------------+    +----------------------+   |
|   |    AuthContext    |    |    ChatContext     |    |    SocketContext     |   |
|   +-------------------+    +--------------------+    +----------------------+   |
+-------------|------------------------|---------------------------^--------------+
              |                        |                           |
     REST API Requests         REST API Requests            WebSocket Events
    (POST /login, signup,     (GET /conversations,         (send_message, typing,
     PATCH /users/me, etc.)    messages, search users)      receive_message, etc.)
              |                        |                           |
              v                        v                           v
+---------------------------------------------------------------------------------+
|                               SERVER (Node.js / Express)                        |
|                                                                                 |
|   +-------------------+    +--------------------+    +----------------------+   |
|   |  authMiddleware   |    | Controllers/Routes |    |    Socket Handler    |   |
|   |  (Verify JWT)     |    | (Business Logic)   |    |   (Room Management)  |   |
|   +-------------------+    +--------------------+    +----------------------+   |
+-------------|------------------------|---------------------------|--------------+
              |                        |                           |
              |                        +-------------+-------------+
              |                                      |
              v                                      v
+-----------------------------+        +------------------------------------------+
|          ImageKit           |        |              MongoDB Atlas               |
|  (Avatar Cloud CDN Storage) |        | (Users, Conversations, Messages Models)  |
+-----------------------------+        +------------------------------------------+
```

### Communication Flow
1. **HTTP / REST API**: Used for standard request-response operations including registration, login, profile editing, contact search, and paginated conversation history retrieval.
2. **WebSockets (Socket.io)**: A persistent TCP connection is established upon authentication. When a user opens a conversation, the client joins a dedicated room (`socket.join(conversationId)`). Messages emitted to the server are saved to MongoDB and immediately broadcast to all sockets in that room.
3. **Authentication Lifecycle**:
   - On signup or login, the server issues a signed JWT token in the JSON response and sets an `httpOnly` cookie with `SameSite: 'none'` and `secure: true`.
   - The React client saves the token and an Axios request interceptor automatically attaches `Authorization: Bearer <token>` on all outgoing REST requests, ensuring requests succeed even when browsers block third-party cross-site cookies in split-domain deployments.
   - `authMiddleware` validates the token from the Bearer header (or cookie) and attaches `req.user`.
   - During the Socket.io handshake, the token is passed in `socket.handshake.auth.token` (or cookies) so real-time socket events remain strictly authenticated.

---

## Folder Structure

```
ChatVista/
├── client/                          # React frontend (Vite)
│   ├── public/                      # Static assets and favicons
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/                # AuthForm (Login and Signup cards)
│   │   │   ├── chat/                # ChatWindow, MessageBubble, MessageInput, TypingIndicator
│   │   │   ├── common/              # Reusable Avatar and ProtectedRoute wrapper
│   │   │   ├── layout/              # Sidebar with conversation feed and user footer
│   │   │   └── modals/              # ProfileModal, UserProfileModal, NewChatModal, NewGroupModal, GroupInfoModal
│   │   ├── context/                 # AuthContext, ChatContext, SocketContext
│   │   ├── pages/                   # LoginPage, SignupPage, ChatPage
│   │   ├── services/                # Axios instance (api.js), authService, chatService
│   │   ├── App.jsx                  # Route definitions and context provider tree
│   │   ├── index.css                # Tailwind directives and Warm & Editorial theme tokens
│   │   └── main.jsx                 # Application entry point
│   ├── package.json
│   └── vite.config.js
│
├── server/                          # Express & Socket.io backend
│   ├── src/
│   │   ├── config/                  # MongoDB connection (db.js) and ImageKit client (imagekit.js)
│   │   ├── controllers/             # authController, userController, conversationController, messageController
│   │   ├── middleware/              # authMiddleware, uploadMiddleware (Multer buffer), errorMiddleware
│   │   ├── models/                  # Mongoose models: User.js, Conversation.js, Message.js
│   │   ├── routes/                  # authRoutes, userRoutes, conversationRoutes
│   │   ├── socket/                  # socketHandler.js (connection tracking, rooms, messaging events)
│   │   └── utils/                   # generateToken.js, sanitize.js (XSS sanitization)
│   ├── package.json
│   └── server.js                    # HTTP server, Socket.io initialization, CORS, and Express app entry
│
├── PRD_MERN_Chat_App.md             # Backend technical specifications and schemas
├── PRD_Frontend_Chat_App.md         # Frontend components, styling tokens, and interaction requirements
├── PHASES.md                        # Master development roadmap and completed milestones
└── README.md                        # Project documentation and interview guide
```

---

## Setup / Local Development

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- MongoDB Atlas database URI (or local MongoDB instance)
- ImageKit account (free tier) for cloud avatar storage

### 1. Clone the Repository
```bash
git clone https://github.com/Nitish-kumar-01/ChatVista.git
cd ChatVista
```

### 2. Backend Setup
```bash
cd server
npm install
```

Create a `.env` file in `/server` based on `.env.example`:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/chatvista
JWT_SECRET=your_jwt_secret_key
CLIENT_URL=http://localhost:5173
NODE_ENV=development

# ImageKit Configuration
IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/your_endpoint
```

Start the backend server:
```bash
npm run dev   # Runs with nodemon on port 5000
```

### 3. Frontend Setup
Open a second terminal window:
```bash
cd client
npm install
```

Create a `.env` file in `/client` based on `.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Start the Vite development server:
```bash
npm run dev   # Runs on http://localhost:5173
```

Open your browser at `http://localhost:5173` to test the application.

---

## Key Technical Decisions

### 1. Socket.io over Plain REST Polling
- **Decision**: Used Socket.io WebSockets for real-time messaging, typing events, and presence updates instead of client-side HTTP short or long polling.
- **Why**: Chat messaging is inherently event-driven. Polling requires clients to send continuous HTTP requests every few seconds, generating wasted server CPU cycles and network overhead when no new messages exist, while still introducing an artificial latency gap equal to the polling interval. WebSockets maintain a single persistent full-duplex TCP connection, allowing the server to push messages instantly.
- **Trade-off**: WebSockets are stateful. While stateless REST APIs scale trivially across serverless functions, WebSocket servers must maintain open socket connections in memory. Scaling WebSockets horizontally requires persistent backend instances and an adapter (such as Redis Pub/Sub) to broadcast events between server nodes.

### 2. JWT: `Authorization: Bearer` Header + `httpOnly` Cookie Fallback
- **Decision**: Implemented a dual-authentication strategy using the `Authorization: Bearer <token>` header via Axios request interceptors alongside `httpOnly` cookies.
- **Why**: While `httpOnly` cookies are ideal for same-domain apps to mitigate XSS risks, modern browsers (Chrome, Safari, Brave) block third-party cross-site cookies by default when the frontend and backend are hosted on different root domains. Attaching the JWT in the `Authorization: Bearer` header guarantees that every API call is authenticated without being dropped by browser cross-site cookie policies.
- **Trade-off**: Storing the token in `localStorage` requires diligence against XSS vulnerabilities (which we address by sanitizing inputs and avoiding `dangerouslySetInnerHTML`). The benefit is complete cross-domain reliability and immediate readiness for mobile/desktop clients.

### 3. ImageKit Cloud Storage vs. Local Filesystem
- **Decision**: Used ImageKit with Multer memory buffers (`memoryStorage`) to handle avatar uploads rather than saving images directly to the server's local disk.
- **Why**: Cloud deployment platforms often run containers on ephemeral filesystems where files written to local disk are lost whenever a container restarts or redeploys. Using ImageKit ensures avatars are persisted permanently on object storage and distributed via a global CDN.
- **Trade-off**: Introduces an external third-party API dependency and network hop during avatar uploads. We mitigated memory bloat by strictly limiting file sizes to 2MB and restricting formats strictly to JPG/JPEG images before uploading.

### 4. Flexible Deployment Architecture (Single-Origin or Split Hosting)
- **Decision**: Configured Express to optionally serve the built React SPA (`client/dist`) in production while keeping API/Socket URLs configurable via `VITE_API_URL`, `VITE_SOCKET_URL`, and `CLIENT_URL`.
- **Why**: Serverless static hosts cannot maintain long-lived WebSocket connections, whereas Node.js hosts can serve both or run as a dedicated WebSocket/API backend. Keeping both modes supported lets you deploy on a VPS/Docker/PaaS as one service or split frontend and backend across providers.
- **Trade-off**: Split-origin deployments require setting CORS (`CLIENT_URL`) and frontend API/Socket URLs at build time, while single-origin deployments route everything through the same Node process.

### 5. Challenge Encountered: UI Redundancy & Presence Indicator De-duplication
- **Challenge**: As features were developed iteratively across phases, several UI elements accumulated redundant controls and duplicated visual feedback. Specifically, the chat header was displaying two green online indicators for the same user (one badge dot overlapping the avatar and a second dot adjacent to the "Online" text), the Messages sidebar list was rendering redundant `@username` text below display names that crowded small screens, and the profile editor had four separate avatar actions (two overlapping icon badges plus two duplicate text buttons below).
- **Solution**: We audited each component's visual hierarchy. In `ChatWindow`, we removed the avatar badge dot in the header, keeping only the status text indicator dot. In `ConversationListItem`, we removed the `@username` line to prioritize clean last-message previews. In `ProfileModal`, we eliminated the redundant text buttons, leaving two clean, high-contrast icon badges overlapping the avatar (an eye icon to trigger full-size lightbox preview and a camera icon to trigger native JPG file selection).

### 6. Challenge Encountered: Cross-Origin Third-Party Cookie Blocking
- **Challenge**: When deploying the frontend and backend across two different top-level domains, modern browsers (Chrome, Safari, Brave) block third-party cross-site cookies by default. Without a header fallback, authenticated requests can arrive without the `jwt` cookie and return `401 Unauthorized`.
- **Solution**: We implemented a dual-authentication strategy. In `client/src/services/api.js`, an Axios request interceptor attaches `Authorization: Bearer <token>` from `localStorage` as a cross-origin fallback, and `AuthContext` persists the token across sessions. The backend's `authMiddleware` checks cookies first and smoothly falls back to the Bearer header, resolving cross-domain authentication across all browsers.

---

## Possible Future Improvements

These features were intentionally excluded from the initial v1 scope to focus on rock-solid real-time messaging fundamentals:
- **In-Chat Media & File Attachments**: Support sending photos, audio voice notes, and PDF attachments directly inside conversation threads via ImageKit/S3.
- **Message Read Receipts**: Add visual double-check indicators distinguishing between message *sent*, *delivered*, and *seen* states.
- **Web Push Notifications**: Integrate browser Push API and service workers to notify users of incoming direct messages when the application tab is closed.
- **Full-Text Message Search**: Implement text indexing in MongoDB to allow users to search historical messages across all conversations.
- **Horizontal Socket Scaling**: Integrate the `@socket.io/redis-adapter` to synchronize socket rooms across multiple backend cluster instances.

---

## My Interview Notes

*(Personal prep sheet: quick spoken summaries to explain this project confidently in an interview setting)*

### 30-Second Elevator Pitch
> *"I built ChatVista, a full-stack real-time chat application using the MERN stack and Socket.io. It supports instant 1-on-1 and group conversations, live typing indicators, and online presence tracking. I implemented dual JWT authentication with httpOnly cookies and an Authorization Bearer fallback for cross-origin deployments, and integrated ImageKit with Multer memory buffers so user avatars are hosted permanently on a CDN rather than being lost on ephemeral container restarts. The frontend is built in React and styled with a custom warm editorial Tailwind design that is fully responsive."*

### 2-Minute Architectural Deep-Dive
> *"When designing this chat app, my main priority was keeping a clean separation between request-response operations and real-time event streaming.*
>
> *For bootstrapping and persistence, the React frontend talks to an Express REST API. That handles registration, login, profile editing, and fetching paginated conversation history from MongoDB. But for the messaging itself, I used Socket.io to establish a persistent full-duplex WebSocket connection. Whenever a user opens a conversation, the client joins a socket room identified by the conversation ID. When someone sends a message, the server validates it, saves it to MongoDB, and immediately broadcasts it to everyone in that room in milliseconds.*
>
> *One technical decision I focused on was cross-domain authorization and storage. Because modern browsers block third-party cookies by default when frontend and backend are hosted on separate domains, I configured an Axios request interceptor that automatically attaches an Authorization: Bearer token to all outgoing requests, while the backend authMiddleware validates both Bearer headers and cookies. For avatar images, because cloud containers can be ephemeral and wipe local files on restart, I used Multer with memoryStorage to buffer incoming files in RAM, validate that they're strictly JPGs under 2MB, and stream them directly to ImageKit's CDN.*
>
> *If I were taking this further, my next step would be adding a Redis adapter to Socket.io so multiple backend instances can broadcast events across each other, and adding Web Push notifications for background alerts."*
