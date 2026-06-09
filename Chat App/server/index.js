import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HISTORY_FILE = path.join(__dirname, 'messages.json');
const USERS_FILE = path.join(__dirname, 'users.json');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3001;

// Maps socket.id -> { username, room }
const activeUsers = new Map();

// --- CRYPTOGRAPHY HELPERS FOR PASSWORDS ---
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, hash) {
  const checkHash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return hash === checkHash;
}

// --- DATABASE HELPERS ---
function readUsers() {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const data = fs.readFileSync(USERS_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Failed to read users database:', error);
  }
  return {};
}

function writeUsers(users) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
  } catch (error) {
    console.error('Failed to write users database:', error);
  }
}

function readMessageHistory() {
  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const data = fs.readFileSync(HISTORY_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Failed to read chat history:', error);
  }
  return {};
}

function saveMessageHistory(history) {
  try {
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf8');
  } catch (error) {
    console.error('Failed to save chat history:', error);
  }
}

let messageHistory = readMessageHistory();

function getUsersInRoom(roomName) {
  const users = [];
  activeUsers.forEach((user, id) => {
    if (user.room === roomName) {
      users.push(user.username);
    }
  });
  return users;
}

// --- EXPRESS ROUTING FOR SIGNUP & LOGIN ---
app.post('/api/signup', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const cleanUsername = username.trim();
  if (cleanUsername.length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters long' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long' });
  }

  const users = readUsers();
  const lowerUsername = cleanUsername.toLowerCase();
  
  if (users[lowerUsername]) {
    return res.status(400).json({ error: 'Username already taken' });
  }

  // Hash password using crypto
  const { salt, hash } = hashPassword(password);
  users[lowerUsername] = {
    username: cleanUsername,
    salt,
    hash
  };

  writeUsers(users);
  res.status(201).json({ success: true, username: cleanUsername });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const users = readUsers();
  const lowerUsername = username.trim().toLowerCase();
  const userRecord = users[lowerUsername];

  if (!userRecord) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  // Verify signature
  const isMatch = verifyPassword(password, userRecord.salt, userRecord.hash);
  if (!isMatch) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  res.json({ success: true, username: userRecord.username });
});

// --- SOCKET.IO HANDLERS ---
io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('join_room', ({ username, room }) => {
    if (!username || !room) return;

    socket.join(room);
    activeUsers.set(socket.id, { username, room });

    console.log(`${username} joined room: ${room}`);

    const history = messageHistory[room] || [];
    socket.emit('message_history', history);

    io.to(room).emit('room_users', getUsersInRoom(room));

    const joinMsg = {
      id: `sys-${Date.now()}`,
      username: 'System',
      text: `${username} joined the chat.`,
      timestamp: new Date().toISOString(),
      type: 'system'
    };
    
    io.to(room).emit('message', joinMsg);
  });

  socket.on('send_message', (text) => {
    const user = activeUsers.get(socket.id);
    if (!user) return;

    const { username, room } = user;
    const newMsg = {
      id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      username,
      text,
      timestamp: new Date().toISOString(),
      type: 'user'
    };

    if (!messageHistory[room]) {
      messageHistory[room] = [];
    }
    messageHistory[room].push(newMsg);
    if (messageHistory[room].length > 50) {
      messageHistory[room].shift();
    }
    saveMessageHistory(messageHistory);

    io.to(room).emit('message', newMsg);
  });

  socket.on('typing', (isTyping) => {
    const user = activeUsers.get(socket.id);
    if (!user) return;
    socket.to(user.room).emit('user_typing', { username: user.username, isTyping });
  });

  socket.on('disconnect', () => {
    const user = activeUsers.get(socket.id);
    if (user) {
      const { username, room } = user;
      activeUsers.delete(socket.id);
      console.log(`${username} disconnected`);

      io.to(room).emit('room_users', getUsersInRoom(room));

      const leaveMsg = {
        id: `sys-${Date.now()}`,
        username: 'System',
        text: `${username} left the chat.`,
        timestamp: new Date().toISOString(),
        type: 'system'
      };
      io.to(room).emit('message', leaveMsg);
    }
  });
});

server.listen(PORT, () => {
  console.log(`Chat server running on port ${PORT}`);
});
