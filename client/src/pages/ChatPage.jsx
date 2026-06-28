import { useState, useEffect } from 'react';
import axios from 'axios';
import io from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/common/Navbar';
import ChatWindow from '../components/chat/ChatWindow';
import './Chat.css';

const ENDPOINT = (import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'); // Make this dynamic via process.env in production

export default function ChatPage() {
  const { user, socket } = useAuth();
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);

  useEffect(() => {
    // Fetch initial chats
    const fetchChats = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/chat`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setChats(data);
      } catch (error) {
        console.error('Failed to load chats:', error);
      }
    };
    fetchChats();
  }, [user]);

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
    
    socket.on('message recieved', handleNewMessage);
    return () => {
      socket.off('message recieved', handleNewMessage);
    };
  }, [socket]);

  return (
    <div className="chat-container">
      <div className="chat-layout">
        {/* Chat List Sidebar */}
        <div className={`chat-list-section ${selectedChat ? 'hidden-on-mobile' : ''}`}>
          <div className="chat-list-header">
            <h2>Messages</h2>
          </div>
          <div className="chat-list">
            {chats.length === 0 ? (
              <p className="empty-chats" style={{ padding: '20px', textAlign: 'center', color: '#666' }}>No active conversations yet.</p>
            ) : (
              chats.map((chat) => (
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
                    <h4>{chat.otherParticipant?.companyName || chat.otherParticipant?.fullName || 'Unknown User'}</h4>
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

        {/* Active Chat Window */}
        <div className={`chat-window-section ${!selectedChat ? 'hidden-on-mobile' : ''}`}>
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
