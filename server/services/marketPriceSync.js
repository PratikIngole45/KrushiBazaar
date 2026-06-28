import axios from 'axios';
import MarketPrice from '../models/MarketPrice.js';

/**
 * Service to sync APMC Mandi prices from data.gov.in
 */
export const syncMarketPrices = async () => {
  const apiKey = process.env.DATAGOV_API_KEY;
  // Default resource ID for Mandi Prices
  const resourceId = process.env.DATAGOV_RESOURCE_ID || '9ef84268-d588-465a-a308-a864a43d0070';
  
  if (!apiKey) {
    console.error('[MarketSync] DATAGOV_API_KEY is not set. Skipping sync.');
    return;
  }

  console.log('[MarketSync] Starting daily market price sync from data.gov.in...');

  try {
    // Fetch 1000 latest records (can be paginated if needed)
    const url = `https://api.data.gov.in/resource/${resourceId}?api-key=${apiKey}&format=json&limit=1000`;
    
    const response = await axios.get(url);
    
    if (response.data && response.data.records) {
      const records = response.data.records;
      console.log(`[MarketSync] Fetched ${records.length} records from data.gov.in`);

      let newRecordsCount = 0;
      let updatedRecordsCount = 0;

      for (const record of records) {
        // Record fields from data.gov.in: state, district, market, commodity, variety, arrival_date, min_price, max_price, modal_price
        
        // Parse the arrival date (format usually DD/MM/YYYY)
        const dateParts = record.arrival_date.split('/');
        let priceDate = new Date();
        if (dateParts.length === 3) {
           priceDate = new Date(`${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`);
        } else {
           priceDate = new Date(record.arrival_date);
        }

        const minPrice = parseFloat(record.min_price);
        const maxPrice = parseFloat(record.max_price);
        const modalPrice = parseFloat(record.modal_price);
        
        // Skip if prices are invalid
        if (isNaN(minPrice) || isNaN(maxPrice) || isNaN(modalPrice)) continue;

        const query = {
          cropName: record.commodity,
          marketName: record.market,
          priceDate: {
            $gte: new Date(priceDate.setHours(0,0,0,0)),
            $lt: new Date(priceDate.setHours(23,59,59,999))
          }
        };

        const existingRecord = await MarketPrice.findOne(query);

        if (existingRecord) {
          // Calculate trend based on previous price (simplified: we just update it)
          existingRecord.minPrice = minPrice;
          existingRecord.maxPrice = maxPrice;
          existingRecord.modalPrice = modalPrice;
          existingRecord.avgPrice = (minPrice + maxPrice) / 2;
          await existingRecord.save();
          updatedRecordsCount++;
        } else {
          // Try to get previous day's price to calculate trend
          const yesterday = new Date(priceDate);
          yesterday.setDate(yesterday.getDate() - 1);
          
          const prevDayRecord = await MarketPrice.findOne({
            cropName: record.commodity,
            marketName: record.market,
            priceDate: {
              $gte: new Date(yesterday.setHours(0,0,0,0)),
              $lt: new Date(yesterday.setHours(23,59,59,999))
            }
          });

          let priceChange = 0;
          let priceChangePercent = 0;
          let trend = 'stable';

          if (prevDayRecord) {
            priceChange = modalPrice - prevDayRecord.modalPrice;
            priceChangePercent = (priceChange / prevDayRecord.modalPrice) * 100;
            trend = priceChange > 0 ? 'up' : (priceChange < 0 ? 'down' : 'stable');
          }

          await MarketPrice.create({
            cropName: record.commodity,
            variety: record.variety,
            minPrice,
            maxPrice,
            modalPrice,
            avgPrice: (minPrice + maxPrice) / 2,
            marketName: record.market,
            state: record.state,
            district: record.district,
            priceDate,
            priceChange,
            priceChangePercent,
            trend,
            source: 'data.gov.in'
          });
          newRecordsCount++;
        }
      }

      console.log(`[MarketSync] Sync complete. Added: ${newRecordsCount}, Updated: ${updatedRecordsCount}`);
    } else {
      console.warn('[MarketSync] No records found in the API response.');
    }
  } catch (error) {
    console.error('[MarketSync] Failed to sync market prices:', error.message);
  }
};
