import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';
import { useAuth } from '../../../context/AuthContext';
import './Messages.css';

export default function Messages() {
  const { user } = useAuth();
  const location = useLocation();
  const [chats, setChats] = setChatsState => setChats(setChatsState);
  const [chatsData, setChatsData] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);
  const socket = useRef();
  const messagesEndRef = useRef(null);
  
  // Use a ref to access the latest activeChat inside socket listeners without recreating the socket
  const activeChatRef = useRef(activeChat);
  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);
  
  // Use a query param to select chat on load if provided
  const queryParams = new URLSearchParams(location.search);
  const initialChatId = queryParams.get('chatId');

  // Initialize Socket.io
  useEffect(() => {
    if (!user) return;
    
    // Connect to backend socket only once
    socket.current = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000');
    
    socket.current.emit('setup', user);
    socket.current.on('connected', () => setSocketConnected(true));

    socket.current.on('message recieved', (newMessageReceived) => {
      const currentActiveChat = activeChatRef.current;
      // If we are not currently in this chat, send a delivered signal
      if (!currentActiveChat || currentActiveChat._id !== newMessageReceived.chat._id) {
        socket.current.emit('message delivered', { 
          messageId: newMessageReceived._id, 
          senderId: newMessageReceived.senderId 
        });
      } else {
        // If we ARE in this chat, append the message and send a seen signal
        setMessages((prev) => {
          // Prevent duplicates by checking if message already exists
          if (prev.some(m => m._id === newMessageReceived._id)) return prev;
          return [...prev, newMessageReceived];
        });
        socket.current.emit('messages seen', { 
          chatId: currentActiveChat._id, 
          senderId: newMessageReceived.senderId 
        });
      }
      
      // Update the chat list's last message regardless
      setChatsData((prevChats) => {
        return prevChats.map(chat => {
          if (chat._id === newMessageReceived.chat._id) {
            return {
              ...chat,
              lastMessage: {
                text: newMessageReceived.text,
                senderId: newMessageReceived.senderId,
                timestamp: newMessageReceived.createdAt
              }
            };
          }
          return chat;
        });
      });
    });

    socket.current.on('message saved', (savedMessage) => {
      setMessages((prev) => 
        prev.map(msg => msg._id === savedMessage.tempId ? { ...savedMessage, tempId: undefined } : msg)
      );
    });

    socket.current.on('message status updated', ({ messageId, status }) => {
      setMessages((prev) => 
        prev.map(msg => msg._id === messageId ? { ...msg, status } : msg)
      );
    });

    socket.current.on('messages status updated bulk', ({ chatId, status }) => {
      const currentActiveChat = activeChatRef.current;
      if (currentActiveChat && currentActiveChat._id === chatId) {
        setMessages((prev) => 
          prev.map(msg => msg.senderId === user._id && msg.status !== 'seen' ? { ...msg, status } : msg)
        );
      }
    });

    return () => {
      socket.current.disconnect();
    };
  }, [user]);

  // Fetch Chats
  useEffect(() => {
    const fetchChats = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/chat`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setChatsData(data);

        // If a chatId was passed in URL, auto select it
        if (initialChatId && !activeChat) {
          const chat = data.find(c => c._id === initialChatId);
          if (chat) setActiveChat(chat);
        }
      } catch (error) {
        console.error("Failed to load chats:", error);
      }
    };
    fetchChats();
  }, [initialChatId]);

  // Fetch Messages when activeChat changes
  useEffect(() => {
    if (!activeChat) return;

    const fetchMessages = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/chat/${activeChat._id}/messages`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setMessages(data);
        socket.current.emit('join chat', activeChat._id);

        // Tell the other user we have seen their messages
        const otherParticipant = activeChat.participants?.find(p => p.userId?._id !== user._id);
        if (otherParticipant?.userId?._id) {
          socket.current.emit('messages seen', { 
            chatId: activeChat._id, 
            senderId: otherParticipant.userId._id 
          });
        }
      } catch (error) {
        console.error("Failed to load messages:", error);
      }
    };

    fetchMessages();
  }, [activeChat, user._id]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat) return;

    const messageText = newMessage;
    setNewMessage(''); // optimistic clear

    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      // We manually hit an endpoint, OR we can just use socket. 
      // The backend actually didn't provide a POST /api/chat/message route in chatRoutes!
      // Looking at the socket.js, the backend actually handles DB saving directly in 'new message' socket event!
      // This is a direct socket-based architecture.
      
      const tempId = Date.now().toString();

      const messagePayload = {
        chatId: activeChat,
        senderId: user._id,
        text: messageText,
        tempId: tempId
      };

      socket.current.emit('new message', messagePayload);
      
      // Optimistically add it locally since we sent it via socket
      const optimisticMsg = {
        _id: tempId,
        chatId: activeChat._id,
        senderId: user._id,
        text: messageText,
        createdAt: new Date().toISOString(),
        status: 'pending'
      };
      
      setMessages((prev) => [...prev, optimisticMsg]);
      
      // Update local chat list preview
      setChatsData((prevChats) => {
        return prevChats.map(chat => {
          if (chat._id === activeChat._id) {
            return {
              ...chat,
              lastMessage: {
                text: messageText,
                senderId: user._id,
                timestamp: new Date().toISOString()
              }
            };
          }
          return chat;
        });
      });

    } catch (error) {
      console.error("Failed to send message", error);
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDateLabel = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }
  };

  return (
    <div className="messages-page animate-fade-in">
      {/* Sidebar List */}
      <div className={`messages-sidebar ${activeChat ? 'hidden-mobile' : ''}`}>
        <div className="messages-sidebar-header">
          <h2>Messages</h2>
        </div>
        <div className="chat-list">
          {chatsData.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No active conversations.
            </div>
          ) : (
            chatsData.map((chat) => {
              const other = chat.otherParticipant || { fullName: 'Unknown User' };
              const isSelected = activeChat && activeChat._id === chat._id;
              
              return (
                <div 
                  key={chat._id} 
                  className={`chat-list-item ${isSelected ? 'active' : ''}`}
                  onClick={() => setActiveChat(chat)}
                >
                  <div className="chat-avatar">
                    {other.fullName?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div className="chat-list-info">
                    <div className="chat-list-name">
                      {other.fullName}
                      {chat.lastMessage?.timestamp && (
                        <span className="chat-list-time">{formatTime(chat.lastMessage.timestamp)}</span>
                      )}
                    </div>
                    {chat.listingId && (
                      <div style={{ fontSize: '0.7rem', color: 'var(--green-600)', marginBottom: '2px' }}>
                        Crop: {chat.listingId.cropName}
                      </div>
                    )}
                    <div className="chat-list-preview">
                      {chat.lastMessage?.text || 'No messages yet'}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className={`messages-main ${activeChat ? 'visible-mobile' : ''}`}>
        {activeChat ? (
          <>
            <div className="chat-header">
              <button className="back-to-list-btn" onClick={() => setActiveChat(null)}>←</button>
              <div className="chat-avatar" style={{ width: '40px', height: '40px', fontSize: '1rem', marginRight: '10px' }}>
                {activeChat.otherParticipant?.fullName?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="chat-header-info">
                <h3>{activeChat.otherParticipant?.fullName || 'Unknown User'}</h3>
                {activeChat.listingId && <p>Regarding: {activeChat.listingId.cropName}</p>}
              </div>
            </div>
            
            <div className="chat-messages">
              {messages.map((m, i) => {
                const currentDateLabel = formatDateLabel(m.createdAt);
                const previousDateLabel = i > 0 ? formatDateLabel(messages[i - 1].createdAt) : null;
                const showDateLabel = currentDateLabel !== previousDateLabel;
                const isSent = m.senderId === user._id;
                
                return (
                  <React.Fragment key={m._id || i}>
                    {showDateLabel && (
                      <div className="chat-date-divider">
                        <span>{currentDateLabel}</span>
                      </div>
                    )}
                    <div className={`message-bubble ${isSent ? 'message-sent' : 'message-received'}`}>
                      <div className="message-text">{m.text}</div>
                      <div className="message-time">
                        {formatTime(m.createdAt)}
                        {isSent && (
                          <span className={`message-status ${m.status || 'pending'}`}>
                            {(m.status === 'sent' || m.status === 'delivered' || m.status === 'seen') ? '✓' : '🕒'}
                            {(m.status === 'delivered' || m.status === 'seen') && '✓'}
                          </span>
                        )}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <form className="chat-input-container" onSubmit={handleSendMessage}>
              <input 
                type="text" 
                className="chat-input"
                placeholder="Type a message..." 
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
              />
              <button 
                type="submit" 
                className="chat-send-btn"
                disabled={!newMessage.trim() || !socketConnected}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13"></line>
                  <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                </svg>
              </button>
            </form>
          </>
        ) : (
          <div className="empty-chat">
            <div className="empty-chat-icon">💬</div>
            <h3>Select a conversation</h3>
            <p>Choose an existing chat from the left to start messaging.</p>
          </div>
        )}
      </div>
    </div>
  );
}
