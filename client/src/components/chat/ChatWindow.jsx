import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

export default function ChatWindow({ chat, socket, user, onBack, updateChatList }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchMessages();
    socket.emit('join chat', chat._id);

    // Attach listeners
    const handleMessageReceived = (newMessageReceived) => {
      if (!chat || chat._id !== newMessageReceived.chatId) {
        socket.emit('message delivered', { 
          messageId: newMessageReceived._id, 
          senderId: newMessageReceived.senderId 
        });
      } else {
        setMessages((prev) => {
          if (prev.some(m => m._id === newMessageReceived._id)) return prev;
          return [...prev, newMessageReceived];
        });
        
        socket.emit('messages seen', { 
          chatId: chat._id, 
          senderId: newMessageReceived.senderId 
        });
        
        updateChatList({
          ...chat,
          lastMessage: {
            text: newMessageReceived.text,
            senderId: newMessageReceived.senderId,
            timestamp: newMessageReceived.createdAt
          }
        });
      }
    };

    const handleMessageSaved = (savedMessage) => {
      setMessages((prev) => 
        prev.map(msg => msg.tempId === savedMessage.tempId ? { ...savedMessage, tempId: undefined } : msg)
      );
    };

    const handleStatusUpdated = ({ messageId, status }) => {
      setMessages((prev) => 
        prev.map(msg => msg._id === messageId ? { ...msg, status } : msg)
      );
    };

    const handleBulkStatus = ({ chatId, status }) => {
      if (chat && chat._id === chatId) {
        setMessages((prev) => 
          prev.map(msg => msg.senderId === user._id && msg.status !== 'seen' ? { ...msg, status } : msg)
        );
      }
    };

    socket.on('message received', handleMessageReceived);
    socket.on('message saved', handleMessageSaved);
    socket.on('message status updated', handleStatusUpdated);
    socket.on('messages status updated bulk', handleBulkStatus);

    return () => {
      socket.off('message received', handleMessageReceived);
      socket.off('message saved', handleMessageSaved);
      socket.off('message status updated', handleStatusUpdated);
      socket.off('messages status updated bulk', handleBulkStatus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat._id]); // Only re-run when the chat ID changes

  const fetchMessages = async () => {
    if (!chat) return;
    try {
      setLoading(true);
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/chat/${chat._id}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(data);

      // Tell the other user we have seen their messages
      const otherParticipantId = chat.otherParticipant?.userId?._id || chat.otherParticipant?.userId || chat.participants?.find(p => p.userId?._id !== user._id)?.userId?._id;
      if (otherParticipantId) {
        socket.emit('messages seen', { 
          chatId: chat._id, 
          senderId: otherParticipantId 
        });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (e) => {
    if (e.key === 'Enter' || e.type === 'click') {
      if (!newMessage.trim()) return;

      const tempId = Date.now().toString();
      const messageData = {
        tempId,
        chatId: chat._id,
        senderId: user._id,
        text: newMessage,
        createdAt: new Date().toISOString(),
        status: 'pending'
      };

      // Optimistic UI update
      setMessages((prev) => [...prev, messageData]);
      setNewMessage('');

      // Update list
      updateChatList({
        ...chat,
        lastMessage: {
          text: messageData.text,
          senderId: messageData.senderId,
          timestamp: messageData.createdAt
        }
      });

      socket.emit('new message', {
        ...messageData,
        chatId: chat
      });
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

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
    <div className="chat-window">
      <div className="chat-window-header">
        <button className="btn-back mobile-only" onClick={onBack}>←</button>
        <div className="chat-header-info">
          <h3>{chat.otherParticipant?.companyName || chat.otherParticipant?.fullName || 'Unknown User'}</h3>
          {chat.listingId && <span className="badge">Crop: {chat.listingId.cropName}</span>}
        </div>
      </div>

      <div className="chat-messages">
        {loading ? (
          <div className="chat-loading">Loading messages...</div>
        ) : (
          messages.map((m, i) => {
            const currentDateLabel = formatDateLabel(m.createdAt);
            const previousDateLabel = i > 0 ? formatDateLabel(messages[i - 1].createdAt) : null;
            const showDateLabel = currentDateLabel !== previousDateLabel;

            return (
              <div key={m._id || i} style={{ display: 'flex', flexDirection: 'column' }}>
                {showDateLabel && (
                  <div className="chat-date-divider">
                    <span>{currentDateLabel}</span>
                  </div>
                )}
                <div className={`message-bubble ${m.senderId === user._id ? 'sent' : 'received'}`}>
                  <div className="message-text">{m.text}</div>
                  <div className="message-time">
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {m.senderId === user._id && (
                      <span className={`message-status ${m.status || 'pending'}`}>
                        {(m.status === 'sent' || m.status === 'delivered' || m.status === 'seen') ? '✓' : '🕒'}
                        {(m.status === 'delivered' || m.status === 'seen') && '✓'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-area">
        <input
          type="text"
          placeholder="Type a message..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyDown={sendMessage}
        />
        <button className="btn-send" onClick={sendMessage} title="Send Message">
          ➤
        </button>
      </div>
    </div>
  );
}
