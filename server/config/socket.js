import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import Message from '../models/Message.js';
import Chat from '../models/Chat.js';
import { createNotification } from '../controllers/notificationController.js';
import User from '../models/User.js';

export const configureSocket = (httpServer) => {
  const allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
  ];
  if (process.env.FRONTEND_URL) {
    const envOrigins = process.env.FRONTEND_URL.split(',').map(url => url.trim().replace(/\/$/, ''));
    allowedOrigins.push(...envOrigins);
  }

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST']
    }
  });

  // ─── Socket Authentication Middleware ─────────────────────────
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return next(new Error('User not found'));
      }

      if (!user.isActive) {
        return next(new Error('Account suspended'));
      }

      // Attach verified user to socket
      socket.user = user;
      next();
    } catch (error) {
      return next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    // Socket connected — user is authenticated via middleware

    socket.on('setup', () => {
      // Use verified user ID from JWT, not client-sent data
      socket.join(socket.user._id.toString());
      socket.emit('connected');
    });

    socket.on('join chat', (room) => {
      if (typeof room === 'string' && room.length <= 50) {
        socket.join(room);
      }
    });

    socket.on('new message', async (newMessageReceived) => {
      const chat = newMessageReceived.chatId;
      
      if (!chat || !chat.participants) return;

      // Validate message text
      const text = newMessageReceived.text;
      if (!text || typeof text !== 'string' || text.trim().length === 0 || text.length > 2000) {
        socket.emit('error', { message: 'Message text is required and must be under 2000 characters' });
        return;
      }

      // Verify sender is the authenticated user
      const authenticatedUserId = socket.user._id.toString();

      // Verify sender is a participant of the chat
      const isParticipant = chat.participants.some(
        (p) => p.userId._id.toString() === authenticatedUserId || p.userId.toString() === authenticatedUserId
      );
      if (!isParticipant) {
        socket.emit('error', { message: 'Not authorized to send messages in this chat' });
        return;
      }

      // Save message to DB
      try {
        const unseenRetentionDays = parseInt(process.env.MESSAGE_UNSEEN_RETENTION_DAYS) || 7;
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + unseenRetentionDays);

        const savedMessage = await Message.create({
          chatId: chat._id,
          senderId: authenticatedUserId, // Use verified user ID, not client-sent senderId
          text: text.trim(),
          expiresAt: expiresAt
        });

        // Update chat last message
        await Chat.findByIdAndUpdate(chat._id, {
          lastMessage: {
            text: savedMessage.text,
            senderId: savedMessage.senderId,
            timestamp: savedMessage.createdAt,
          }
        });

        // Notify sender that message is saved (1 gray tick)
        socket.emit('message saved', {
          ...savedMessage._doc,
          tempId: newMessageReceived.tempId
        });

        // Broadcast to all participants except sender
        for (const user of chat.participants) {
          const participantId = user.userId._id?.toString() || user.userId.toString();
          if (participantId === authenticatedUserId) continue;

          socket.in(participantId).emit('message received', {
            ...savedMessage._doc,
            chat: chat
          });

          // Create notification for the receiver
          try {
            const receiverUser = await User.findById(participantId);
            if (receiverUser) {
              const link = receiverUser.role === 'farmer' ? '/farmer/messages' : '/buyer/messages';
              const senderRole = socket.user.role ? socket.user.role.charAt(0).toUpperCase() + socket.user.role.slice(1) : 'User';
              const senderName = socket.user.name || socket.user.companyName || senderRole;
              
              await createNotification(
                receiverUser._id,
                'message',
                `New Message from ${senderName} (${senderRole})`,
                `"${text.length > 30 ? text.substring(0, 30) + '...' : text}"`,
                link
              );
            }
          } catch (err) {
            console.error('Failed to notify message:', err.message);
          }
        }
      } catch (error) {
        console.error('Error saving message:', error.message);
      }
    });

    socket.on('message delivered', async ({ messageId, senderId }) => {
      try {
        // Validate inputs
        if (!messageId || !senderId) return;

        await Message.findOneAndUpdate(
          { _id: messageId, status: 'sent' }, 
          { status: 'delivered' }
        );
        socket.in(senderId).emit('message status updated', { messageId, status: 'delivered' });
      } catch (error) {
        console.error('Error updating delivered status:', error.message);
      }
    });

    socket.on('messages seen', async ({ chatId, senderId }) => {
      try {
        // Validate inputs
        if (!chatId || !senderId) return;

        await Message.updateMany(
          { chatId, senderId: senderId, status: { $ne: 'seen' } },
          { status: 'seen', isRead: true }
        );
        socket.in(senderId).emit('messages status updated bulk', { chatId, status: 'seen' });
      } catch (error) {
        console.error('Error updating seen status:', error.message);
      }
    });

    socket.on('disconnect', () => {
    });
  });

  return io;
};

