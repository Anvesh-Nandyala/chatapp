INTERN ID : CITS2106


# Chat Hub - Real-time Collaborative Chat Application
A standalone, premium, and visually stunning real-time messaging application designed with a sleek glassmorphic dark theme. It features a complete user authentication cycle (secure registration and login), channel-based room routing, online status indicators, and live typing alerts.
---
## 🚀 Tech Stack
- **Frontend**: 
  - **ReactJS** (bootstrapped with Vite)
  - **Tailwind CSS** (utility-first premium styling)
  - **Lucide React** (modern iconography)
  - **Socket.io-client** (persistent WebSocket pipelines)
- **Backend**:
  - **NodeJS** & **Express**
  - **Socket.io** (real-time communication gateway)
  - **Node Crypto** (built-in secure PBKDF2 password hashing with random salt generation)
  - **Local JSON DB** (`users.json` and `messages.json` file-based storage)
---
## ✨ Features
1. **User Authentication (Login & Signup)**:
   - Secure account registration.
   - Credentials stored in `/server/users.json` with passwords hashed using `pbkdf2Sync` (64-byte hash, 1000 iterations, custom salt).
   - Graceful login validation with error/success feedback banners.
   - Session retention (`sessionStorage`) keeping the user connected on page refreshes.
2. **Real-time Messaging**:
   - Bidirectional text delivery powered by WebSockets.
   - Channel list showing pre-defined rooms (`#lobby`, `#random`, `#dev-chat`, `#creative`) or custom rooms.
   - Threaded visual message cards aligned dynamically (indigo tags for current user, slate tags for other users).
   - System message logs for user entry/exit announcements.
3. **User Engagement Indicators**:
   - **Online Roster**: A live counter and username listing of active peers in the current channel.
   - **Typing Indicator**: Real-time pulsing notification showing who is currently typing in the channel.
   - **Auto-scrolling**: The chat container automatically scrolls down to display incoming messages.
---
## 🛠️ Project Structure
```text
Chat App/
├── package.json           # Root package.json managing client & server concurrently
├── README.md              # Project documentation
├── server/                # NodeJS Express backend
│   ├── index.js           # Server application, signup/login API, socket.io handlers
│   ├── package.json       # Backend packages (express, cors, socket.io)
│   ├── users.json         # Local user account database
│   └── messages.json      # Local chat message history log
└── client/                # ReactJS frontend
    ├── index.html         # Document index & SEO metadata
    ├── tailwind.config.js # Tailwind CSS utility styles config
    ├── postcss.config.js  # PostCSS configuration
    ├── package.json       # Frontend packages (react, socket.io-client, tailwindcss)
    └── src/
        ├── main.jsx       # Client entry point
        ├── index.css      # Custom scrollbars and styling resets
        └── App.jsx        # App routing, login/signup forms, sockets handlers
```
---
## ⚡ Running Locally
### 1. Prerequisite
Ensure you have **Node.js** (v18.19+ or higher) and **NPM** installed.
### 2. Install Dependencies
Run the install command at the root directory:
```bash
npm run install:all
```
This will automatically initialize dependencies for the monorepo root, client, and server folders.
### 3. Launch Development Server
Execute the start script at the root directory:
```bash
npm run dev
```
This script will concurrently launch the backend server on `http://localhost:3001` and the Vite frontend on `http://localhost:5173`.
### 4. Experience Chat Hub
Open your browser and navigate to:
```text
http://localhost:5173
```
*To test real-time communication, open a second browser window in normal or incognito mode, create another account, join the same channel room, and message concurrently!*
