import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { 
  MessageSquare, Send, Users, Hash, User, Lock,
  ArrowRight, Moon, LogOut, Sparkles, Smile, Radio, AlertCircle 
} from 'lucide-react';

const PREDEFINED_ROOMS = ['lobby', 'random', 'dev-chat', 'creative'];

export default function App() {
  // Authentication states
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [username, setUsername] = useState('');
  const [tempUsername, setTempUsername] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRoom, setSelectedRoom] = useState(PREDEFINED_ROOMS[0]);
  const [customRoom, setCustomRoom] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Connection & Chat states
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [activeUsers, setActiveUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [isTyping, setIsTyping] = useState(false);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Check sessionStorage on mount to preserve session
  useEffect(() => {
    const savedUser = sessionStorage.getItem('chat_username');
    const savedRoom = sessionStorage.getItem('chat_room');
    if (savedUser && savedRoom) {
      setUsername(savedUser);
      setSelectedRoom(savedRoom);
      setIsLoggedIn(true);
    }
  }, []);

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, typingUsers]);

  // Connect to socket when logged in
  useEffect(() => {
    if (!isLoggedIn || !username) return;

    socketRef.current = io('http://localhost:3001');
    const socket = socketRef.current;

    // Join room
    socket.emit('join_room', { username, room: selectedRoom });

    // Listeners
    socket.on('message_history', (history) => {
      setMessages(history);
    });

    socket.on('message', (message) => {
      setMessages((prev) => [...prev, message]);
    });

    socket.on('room_users', (users) => {
      setActiveUsers(users);
    });

    socket.on('user_typing', ({ username: typingUser, isTyping: userIsTyping }) => {
      setTypingUsers((prev) => {
        if (userIsTyping) {
          if (!prev.includes(typingUser)) {
            return [...prev, typingUser];
          }
          return prev;
        } else {
          return prev.filter((u) => u !== typingUser);
        }
      });
    });

    return () => {
      socket.disconnect();
      setMessages([]);
      setActiveUsers([]);
      setTypingUsers([]);
    };
  }, [isLoggedIn, selectedRoom]);

  // Form Submit: Sign up or Login
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!tempUsername.trim() || !password) return;

    const url = `http://localhost:3001/api/${authMode}`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: tempUsername.trim(),
          password
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      if (authMode === 'signup') {
        // Successful signup: notify and auto-login
        setSuccessMsg('Account created successfully! Logging in...');
        setTimeout(async () => {
          // Trigger Login
          try {
            const loginRes = await fetch('http://localhost:3001/api/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ username: tempUsername.trim(), password })
            });
            const loginData = await loginRes.json();
            if (loginRes.ok) {
              completeLogin(loginData.username);
            } else {
              setAuthMode('login');
              setErrorMsg(loginData.error || 'Auto-login failed. Please log in manually.');
            }
          } catch (err) {
            setAuthMode('login');
            setErrorMsg('Auto-login error. Please log in manually.');
          }
        }, 1000);
      } else {
        // Successful login
        completeLogin(data.username);
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const completeLogin = (loggedUsername) => {
    setUsername(loggedUsername);
    const targetRoom = customRoom.trim() ? customRoom.trim().toLowerCase().replace(/\s+/g, '-') : selectedRoom;
    setSelectedRoom(targetRoom);
    
    // Save to sessionStorage
    sessionStorage.setItem('chat_username', loggedUsername);
    sessionStorage.setItem('chat_room', targetRoom);
    
    setIsLoggedIn(true);
    setPassword('');
    setErrorMsg('');
    setSuccessMsg('');
  };

  // Handle message sending
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!messageText.trim() || !socketRef.current) return;

    socketRef.current.emit('send_message', messageText.trim());
    setMessageText('');
    handleStopTyping();
  };

  // Send typing state signals
  const handleTyping = (e) => {
    setMessageText(e.target.value);

    if (!socketRef.current) return;

    if (!isTyping) {
      setIsTyping(true);
      socketRef.current.emit('typing', true);
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(handleStopTyping, 1500);
  };

  const handleStopTyping = () => {
    setIsTyping(false);
    if (socketRef.current) {
      socketRef.current.emit('typing', false);
    }
  };

  const handleLogout = () => {
    if (socketRef.current) socketRef.current.disconnect();
    sessionStorage.removeItem('chat_username');
    sessionStorage.removeItem('chat_room');
    setIsLoggedIn(false);
    setUsername('');
    setTempUsername('');
    setCustomRoom('');
  };

  // Switch between Login and Signup modes
  const toggleAuthMode = () => {
    setErrorMsg('');
    setSuccessMsg('');
    setPassword('');
    setAuthMode(authMode === 'login' ? 'signup' : 'login');
  };

  // Welcome / Authentication Overlay
  if (!isLoggedIn) {
    return (
      <div className="relative min-h-screen w-full flex items-center justify-center bg-[#080c14] overflow-hidden p-4">
        {/* Glow Effects */}
        <div className="absolute w-[500px] h-[500px] rounded-full blur-[120px] opacity-20 bg-indigo-500 -top-12 -left-12"></div>
        <div className="absolute w-[500px] h-[500px] rounded-full blur-[120px] opacity-20 bg-purple-500 -bottom-12 -right-12"></div>

        <div className="w-full max-w-[460px] bg-slate-900/40 border border-white/5 shadow-2xl backdrop-blur-2xl rounded-3xl p-8 z-10 animate-slide-up">
          <div className="flex flex-col items-center mb-6 text-center">
            <div className="w-14 h-14 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-indigo-500/5">
              <MessageSquare size={28} />
            </div>
            <h2 className="text-2xl font-black font-sans bg-gradient-to-r from-white via-white to-indigo-400 bg-clip-text text-transparent">
              {authMode === 'login' ? 'Sign In to Chat Hub' : 'Create Chat Hub Account'}
            </h2>
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              {authMode === 'login' 
                ? 'Welcome back! Sign in to join your chat rooms.' 
                : 'Get started by creating your secure messaging account.'}
            </p>
          </div>

          {/* Error & Success Banners */}
          {errorMsg && (
            <div className="mb-4 bg-red-500/15 border border-red-500/30 text-red-200 rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs animate-fade-in">
              <AlertCircle size={16} className="text-red-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="mb-4 bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs animate-fade-in">
              <Sparkles size={16} className="text-emerald-500 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">Nickname</label>
              <div className="flex items-center bg-slate-950/40 border border-white/5 rounded-2xl pl-4 pr-2 py-1 focus-within:border-indigo-500/40 transition-all duration-300">
                <User size={16} className="text-gray-500 mr-3 shrink-0" />
                <input
                  type="text"
                  className="w-full bg-transparent border-none outline-none text-gray-200 text-sm py-2 placeholder-gray-600"
                  placeholder="e.g. AstroCoder"
                  value={tempUsername}
                  onChange={(e) => setTempUsername(e.target.value)}
                  maxLength={15}
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">Password</label>
              <div className="flex items-center bg-slate-950/40 border border-white/5 rounded-2xl pl-4 pr-2 py-1 focus-within:border-indigo-500/40 transition-all duration-300">
                <Lock size={16} className="text-gray-500 mr-3 shrink-0" />
                <input
                  type="password"
                  className="w-full bg-transparent border-none outline-none text-gray-200 text-sm py-2 placeholder-gray-600"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
            </div>

            {/* Room choices only for Login mode (or if custom room typed) */}
            {authMode === 'login' && (
              <>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">Select Room</label>
                  <div className="grid grid-cols-2 gap-2">
                    {PREDEFINED_ROOMS.map((room) => (
                      <button
                        key={room}
                        type="button"
                        className={`py-2 px-2 border rounded-xl text-xs font-semibold cursor-pointer text-center capitalize transition-all duration-300 ${
                          selectedRoom === room && !customRoom.trim()
                            ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400'
                            : 'bg-white/[0.01] border-white/5 text-gray-400 hover:bg-white/[0.03]'
                        }`}
                        onClick={() => {
                          setSelectedRoom(room);
                          setCustomRoom('');
                        }}
                      >
                        #{room}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase tracking-wider font-semibold text-gray-500">Or Join Custom Room</label>
                  <div className="flex items-center bg-slate-950/40 border border-white/5 rounded-2xl pl-4 pr-2 py-1 focus-within:border-indigo-500/40 transition-all duration-300">
                    <Hash size={16} className="text-gray-500 mr-3 shrink-0" />
                    <input
                      type="text"
                      className="w-full bg-transparent border-none outline-none text-gray-200 text-sm py-2 placeholder-gray-600"
                      placeholder="custom-room-name"
                      value={customRoom}
                      onChange={(e) => setCustomRoom(e.target.value)}
                      maxLength={20}
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              className="mt-3 w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-3.5 rounded-2xl cursor-pointer flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] transition-all shadow-lg shadow-indigo-500/20"
            >
              {authMode === 'login' ? 'Enter Chat Hub' : 'Register Account'}
              <ArrowRight size={16} />
            </button>
          </form>

          {/* Toggle Login/Signup link */}
          <div className="mt-6 text-center">
            <button
              onClick={toggleAuthMode}
              className="text-xs text-indigo-400 hover:text-indigo-300 hover:underline bg-transparent border-none cursor-pointer"
            >
              {authMode === 'login'
                ? "Don't have an account? Sign up now"
                : 'Already have an account? Sign in here'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Chat Dashboard View
  return (
    <div className="relative h-screen w-screen flex bg-[#080c14] overflow-hidden text-gray-200">
      {/* Sidebar */}
      <div className="w-[280px] shrink-0 border-r border-white/5 bg-slate-950/40 flex flex-col z-20 backdrop-blur-2xl">
        <div className="p-5 border-b border-white/5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Radio className="text-indigo-400 animate-pulse" size={20} />
            <h1 className="font-sans text-lg font-black bg-gradient-to-r from-white to-indigo-400 bg-clip-text text-transparent">
              Chat Hub
            </h1>
          </div>
          <button 
            onClick={handleLogout}
            className="text-gray-500 hover:text-red-400 p-1.5 rounded-full hover:bg-white/5 transition-all"
            title="Log Out"
          >
            <LogOut size={16} />
          </button>
        </div>

        {/* Profile Card */}
        <div className="p-4 mx-4 my-3 bg-white/[0.01] border border-white/5 rounded-2xl flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-sm text-white shadow-md">
            {username[0].toUpperCase()}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-sm text-gray-200 truncate">{username}</span>
            <span className="text-[10px] text-emerald-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-ping"></span>
              Online
            </span>
          </div>
        </div>

        {/* Rooms List */}
        <div className="flex-1 overflow-y-auto px-4 py-2 flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500 px-2">Rooms</span>
            {PREDEFINED_ROOMS.map((room) => (
              <button
                key={room}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold w-full text-left transition-all duration-200 ${
                  selectedRoom === room
                    ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/10'
                    : 'text-gray-400 hover:bg-white/5 hover:text-gray-200 border border-transparent'
                }`}
                onClick={() => setSelectedRoom(room)}
              >
                <Hash size={14} className={selectedRoom === room ? 'text-indigo-400' : 'text-gray-500'} />
                {room}
              </button>
            ))}
            {!PREDEFINED_ROOMS.includes(selectedRoom) && (
              <button
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold w-full text-left bg-indigo-500/10 text-indigo-400 border border-indigo-500/10"
              >
                <Hash size={14} className="text-indigo-400" />
                {selectedRoom}
              </button>
            )}
          </div>

          {/* Active Users */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-[10px] uppercase font-bold tracking-wider text-gray-500 px-2">
              <Users size={12} />
              <span>Online ({activeUsers.length})</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {activeUsers.map((user, i) => (
                <div key={i} className="flex items-center gap-2 px-3 py-1.5 text-xs text-gray-400">
                  <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                  <span className="truncate">{user === username ? `${user} (You)` : user}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Chat Feed */}
      <div className="flex-1 flex flex-col h-full bg-[#080c14] relative z-10">
        <div className="absolute w-[400px] h-[400px] rounded-full blur-[100px] opacity-10 bg-indigo-500 -top-24 right-12 pointer-events-none"></div>

        <div className="h-[68px] border-b border-white/5 flex items-center justify-between px-6 shrink-0 z-10 bg-slate-950/20 backdrop-blur-md">
          <div className="flex flex-col">
            <span className="font-bold text-base text-gray-100 flex items-center gap-1.5">
              <Hash size={18} className="text-indigo-400" />
              {selectedRoom}
            </span>
            <span className="text-[10px] text-gray-500">
              Interactive sandbox channel. Discuss anything in real-time.
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-4">
          {messages.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center opacity-40">
              <MessageSquare size={40} className="text-indigo-400 mb-2" />
              <p className="text-xs">No logs found. Type below to start broadcasting.</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.username === username;
              const isSystem = msg.type === 'system';

              if (isSystem) {
                return (
                  <div key={msg.id} className="text-center my-1.5 animate-fade-in">
                    <span className="bg-slate-900/50 border border-white/5 text-[10px] text-gray-500 px-3 py-1.5 rounded-full font-semibold">
                      {msg.text}
                    </span>
                  </div>
                );
              }

              return (
                <div 
                  key={msg.id} 
                  className={`flex gap-3 max-w-[70%] animate-fade-in ${isMe ? 'self-end flex-row-reverse' : 'self-start'}`}
                >
                  {!isMe && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-xs text-white shrink-0 self-end mb-1">
                      {msg.username[0].toUpperCase()}
                    </div>
                  )}
                  <div className="flex flex-col gap-1">
                    {!isMe && (
                      <span className="text-[10px] text-gray-500 px-1">{msg.username}</span>
                    )}
                    <div className={`px-4.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                      isMe 
                        ? 'bg-indigo-600 text-white rounded-br-none shadow-md shadow-indigo-600/10' 
                        : 'bg-slate-900/50 border border-white/5 text-gray-200 rounded-bl-none'
                    }`}>
                      {msg.text}
                    </div>
                    <span className={`text-[9px] text-gray-600 px-1 mt-0.5 ${isMe ? 'text-right' : ''}`}>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {typingUsers.length > 0 && (
          <div className="px-6 py-1 text-[10px] text-gray-500 italic flex items-center gap-1.5">
            <div className="flex gap-0.5 mt-0.5">
              <span className="w-1 h-1 rounded-full bg-indigo-400 animate-bounce"></span>
              <span className="w-1 h-1 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.2s]"></span>
              <span className="w-1 h-1 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.4s]"></span>
            </div>
            <span>{typingUsers.join(', ')} {typingUsers.length > 1 ? 'are' : 'is'} typing...</span>
          </div>
        )}

        <div className="p-4 border-t border-white/5 bg-slate-950/20 shrink-0">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              className="flex-1 bg-slate-900/40 border border-white/5 focus:border-indigo-500/40 focus:bg-slate-900/70 rounded-2xl px-5 py-3.5 text-sm outline-none placeholder-gray-600 text-gray-200 transition-all"
              placeholder={`Send message to #${selectedRoom}...`}
              value={messageText}
              onChange={handleTyping}
            />
            <button
              type="submit"
              disabled={!messageText.trim()}
              className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold p-3.5 rounded-2xl cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center shrink-0"
            >
              <Send size={18} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
