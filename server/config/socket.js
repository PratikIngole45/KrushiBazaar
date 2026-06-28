import { Server } from 'socket.io';
import Message from '../models/Message.js';
import Chat from '../models/Chat.js';
import { createNotification } from '../controllers/notificationController.js';
import User from '../models/User.js';

export const configureSocket = (httpServer) => {
  const allowedOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
  if (process.env.FRONTEND_URL) {
    allowedOrigins.push(process.env.FRONTEND_URL);
  }

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on('setup', (userData) => {
      socket.join(userData._id);
      socket.emit('connected');
    });

    socket.on('join chat', (room) => {
      socket.join(room);
      console.log(`User joined room: ${room}`);
    });

    socket.on('new message', async (newMessageRecieved) => {
      const chat = newMessageRecieved.chatId; // Assume client sends full chat object or just ID. For simplicity, we just need ID to broadcast, but we need participants.
      
      if (!chat.participants) return console.log('chat.participants not defined');

      // Save message to DB
      try {
        const unseenRetentionDays = parseInt(process.env.MESSAGE_UNSEEN_RETENTION_DAYS) || 7;
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + unseenRetentionDays);

        const savedMessage = await Message.create({
          chatId: chat._id,
          senderId: newMessageRecieved.senderId,
          text: newMessageRecieved.text,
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
          tempId: newMessageRecieved.tempId
        });

        // Broadcast to all participants except sender
        for (const user of chat.participants) {
          if (user.userId._id == newMessageRecieved.senderId) continue;

          socket.in(user.userId._id).emit('message recieved', {
            ...savedMessage._doc,
            chat: chat
          });

          // Create notification for the receiver
          try {
            const receiverUser = await User.findById(user.userId._id);
            if (receiverUser) {
              const link = receiverUser.role === 'farmer' ? '/farmer/messages' : '/buyer/messages';
              await createNotification(
                receiverUser._id,
                'message',
                'New Message',
                `You have received a new message.`,
                link
              );
            }
          } catch (err) {
            console.error('Failed to notify message', err);
          }
        }
      } catch (error) {
        console.error('Error saving message:', error);
      }
    });

    socket.on('message delivered', async ({ messageId, senderId }) => {
      try {
        await Message.findOneAndUpdate(
          { _id: messageId, status: 'sent' }, 
          { status: 'delivered' }
        );
        socket.in(senderId).emit('message status updated', { messageId, status: 'delivered' });
      } catch (error) {
        console.error('Error updating delivered status:', error);
      }
    });

    socket.on('messages seen', async ({ chatId, senderId }) => {
      try {
        await Message.updateMany(
          { chatId, senderId: senderId, status: { $ne: 'seen' } },
          { status: 'seen', isRead: true }
        );
        socket.in(senderId).emit('messages status updated bulk', { chatId, status: 'seen' });
      } catch (error) {
        console.error('Error updating seen status:', error);
      }
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};
