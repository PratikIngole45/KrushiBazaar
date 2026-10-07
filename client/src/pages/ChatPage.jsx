import { useState, useEffect } from 'react';
import axios from 'axios';
import io from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import ChatWindow from '../components/chat/ChatWindow';
import './Chat.css';

const ENDPOINT = (import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'); // Make this dynamic via process.env in production

export default function ChatPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, socket } = useAuth();
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [chatFilter, setChatFilter] = useState('all');
  
  const isDirectChat = location.state?.directChat === true;

  useEffect(() => {
    // Fetch initial chats
    const fetchChats = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/chat`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setChats(data);

        // Auto-select chat if chatId is in URL
        const queryParams = new URLSearchParams(location.search);
        const chatIdParam = queryParams.get('chatId');
        if (chatIdParam) {
          const chatToSelect = data.find(c => c._id === chatIdParam);
          if (chatToSelect) {
            setSelectedChat(chatToSelect);
          }
        }
      } catch (error) {
        console.error('Failed to load chats:', error);
      }
    };
    fetchChats();
  }, [user, location.search]);

  // Handle global incoming messages updating the chat list dynamically
  useEffect(() => {
    if (!socket) return;
    
    const handleNewMessage = (newMessageReceived) => {
      setChats(prevChats => {
        const chatExists = prevChats.some(c => c._id === newMessageReceived.chatId || c._id === newMessageReceived.chat?._id);
        
        if (!chatExists && newMessageReceived.chat) {
          // It's a brand new chat, add it to the top of the list
          return [{
            ...newMessageReceived.chat,
            lastMessage: {
              text: newMessageReceived.text,
              senderId: newMessageReceived.senderId,
              timestamp: newMessageReceived.createdAt
            }
          }, ...prevChats];
        }

        // Update existing chat's last message
        return prevChats.map(chat => {
          if (chat._id === newMessageReceived.chatId || chat._id === newMessageReceived.chat?._id) {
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
    };
    
    socket.on('message received', handleNewMessage);
    return () => {
      socket.off('message received', handleNewMessage);
    };
  }, [socket]);

  const enhancedChats = chats.map(chat => {
    const otherParticipant = chat.participants.find(p => p.userId._id !== user._id);
    return {
      ...chat,
      otherParticipantRole: otherParticipant ? otherParticipant.role : null
    };
  });

  const filteredChats = enhancedChats.filter(chat => {
    if (chatFilter === 'all') return true;
    if (chatFilter === 'farmer' && chat.otherParticipantRole === 'farmer') return true;
    if (chatFilter === 'buyer' && ['buyer', 'industry'].includes(chat.otherParticipantRole)) return true;
    if (chatFilter === 'society' && chat.otherParticipantRole === 'society') return true;
    return false;
  });

  return (
    <div className="chat-container">
      <div className="chat-layout">
        {/* Chat List Sidebar */}
        {!isDirectChat && (
          <div className={`chat-list-section ${selectedChat ? 'hidden-on-mobile' : ''}`}>
            <div className="chat-list-header">
              <h2>Messages</h2>
            </div>
          
          {user?.role === 'society' && (
            <div className="chat-filters" style={{ display: 'flex', gap: '8px', padding: '0 20px 10px', overflowX: 'auto', borderBottom: '1px solid #eee' }}>
              <button className={`btn ${chatFilter === 'all' ? 'btn-primary' : 'btn-outline'} btn-sm`} onClick={() => setChatFilter('all')}>All</button>
              <button className={`btn ${chatFilter === 'farmer' ? 'btn-primary' : 'btn-outline'} btn-sm`} onClick={() => setChatFilter('farmer')}>Farmers</button>
              <button className={`btn ${chatFilter === 'buyer' ? 'btn-primary' : 'btn-outline'} btn-sm`} onClick={() => setChatFilter('buyer')}>Buyers/Industry</button>
            </div>
          )}

          <div className="chat-list">
            {filteredChats.length === 0 ? (
              <p className="empty-chats" style={{ padding: '20px', textAlign: 'center', color: '#666' }}>No active conversations found.</p>
            ) : (
              filteredChats.map((chat) => (
                <div
                  key={chat._id}
                  className={`chat-list-item ${selectedChat?._id === chat._id ? 'active' : ''}`}
                  onClick={() => setSelectedChat(chat)}
                >
                  <div className="chat-avatar">
                    {chat.otherParticipant?.profileImage ? (
                      <img src={chat.otherParticipant.profileImage} alt="avatar" />
                    ) : (
                      <span>{chat.otherParticipant?.fullName?.charAt(0) || '👤'}</span>
                    )}
                  </div>
                  <div className="chat-list-info">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <h4 style={{ margin: 0 }}>{chat.otherParticipant?.companyName || chat.otherParticipant?.fullName || 'Unknown User'}</h4>
                      {chat.otherParticipantRole && (
                        <span style={{ 
                          fontSize: '0.65rem', padding: '2px 6px', borderRadius: '10px', textTransform: 'capitalize',
                          backgroundColor: chat.otherParticipantRole === 'farmer' ? '#e8f5e9' : chat.otherParticipantRole === 'buyer' ? '#e3f2fd' : '#fff3e0',
                          color: chat.otherParticipantRole === 'farmer' ? '#2e7d32' : chat.otherParticipantRole === 'buyer' ? '#1565c0' : '#e65100'
                        }}>
                          {chat.otherParticipantRole}
                        </span>
                      )}
                    </div>
                    {chat.listingId && <span className="chat-listing-context">Crop: {chat.listingId.cropName}</span>}
                    <p className="last-message">
                      {chat.lastMessage?.text || <em>No messages yet</em>}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        )}

        {/* Chat Window */}
        <div className={`chat-window-section ${!selectedChat && !isDirectChat ? 'hidden-on-mobile' : ''}`}>
          {isDirectChat && (
            <div style={{ padding: '10px', background: '#f5f7fa', borderBottom: '1px solid #eee' }}>
              <button 
                className="btn btn-outline btn-sm" 
                onClick={() => navigate('.', { replace: true, state: { directChat: false } })}
              >
                ← Back to all messages
              </button>
            </div>
          )}
          {selectedChat ? (
            <ChatWindow 
              chat={selectedChat} 
              socket={socket} 
              user={user} 
              onBack={() => setSelectedChat(null)} 
              updateChatList={(updatedChat) => {
                setChats(prevChats => prevChats.map(c => c._id === updatedChat._id ? updatedChat : c));
              }}
            />
          ) : (
            <div className="chat-window-empty">
              <div className="empty-icon">💬</div>
              <h3>Your Messages</h3>
              <p>Select a conversation to start chatting</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
