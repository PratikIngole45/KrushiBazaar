import cron from 'node-cron';
import { syncMarketPrices } from './services/marketPriceSync.js';
import Chat from './models/Chat.js';
import Message from './models/Message.js';

export const initCronJobs = () => {
  // Schedule the sync script to run every day at 12:00 AM (Midnight)
  cron.schedule('0 0 * * *', async () => {
    console.log('[Cron] Running daily market price sync job at midnight...');
    await syncMarketPrices();
  });

  // Clean up empty chats (where all messages have expired) at 2:00 AM daily
  cron.schedule('0 2 * * *', async () => {
    console.log('[Cron] Running daily empty chat cleanup job at 2:00 AM...');
    try {
      // Find all chats with no messages using aggregation
      const chatsWithNoMessages = await Chat.aggregate([
        {
          $lookup: {
            from: 'messages',
            localField: '_id',
            foreignField: 'chatId',
            as: 'messages'
          }
        },
        { $match: { messages: { $size: 0 } } },
        { $project: { _id: 1 } }
      ]);

      const emptyChatIds = chatsWithNoMessages.map(chat => chat._id);
      
      if (emptyChatIds.length > 0) {
        await Chat.deleteMany({ _id: { $in: emptyChatIds } });
        console.log(`[Cron] Successfully deleted ${emptyChatIds.length} empty chats.`);
      } else {
        console.log('[Cron] No empty chats found to delete.');
      }
    } catch (error) {
      console.error('[Cron] Error running empty chat cleanup:', error);
    }
  });

  console.log('[Cron] Background jobs initialized.');
};
