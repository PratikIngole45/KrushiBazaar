import axios from 'axios';
import MarketPrice from '../models/MarketPrice.js';

// The data.gov.in API base endpoint for APMC markets
const API_BASE_URL = 'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070';

/**
 * Fetch real-time market data from the government API
 * @param {Object} queryParams - Filters (e.g. { state: 'Maharashtra', district: 'Akola', commodity: 'Soyabean' })
 * @returns {Array} List of market records
 */
export const fetchLiveGovernmentData = async (queryParams) => {
  const apiKey = process.env.AGMARKNET_API_KEY;

  if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
    console.warn("⚠️ AGMARKNET_API_KEY is not configured in .env. Falling back to internal DB.");
    return null; // Return null to signal the controller to use the fallback database
  }

  // Loop backwards up to 2 days to avoid long delays
  const maxAttempts = 2; 
  let currentDate = new Date(); // Start with today

  // If the user provided a calendar date (DD/MM/YYYY), start looping backwards from that date
  if (queryParams.date) {
    const [day, month, year] = queryParams.date.split('/');
    currentDate = new Date(`${year}-${month}-${day}T00:00:00`);
  }

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const filters = {};
      if (queryParams.state) filters['filters[state]'] = queryParams.state;
      if (queryParams.district) filters['filters[district]'] = queryParams.district;
      
      // Format the dynamically checked date as DD/MM/YYYY
      const dd = String(currentDate.getDate()).padStart(2, '0');
      const mm = String(currentDate.getMonth() + 1).padStart(2, '0'); // January is 0!
      const yyyy = currentDate.getFullYear();
      filters['filters[arrival_date]'] = `${dd}/${mm}/${yyyy}`;

      // The government API often spells crops differently (e.g., "Soyabean" instead of "Soybean")
      if (queryParams.commodity) {
        let comm = queryParams.commodity;
        if (comm.toLowerCase() === 'soybean') comm = 'Soyabean';
        filters['filters[commodity]'] = comm;
      }

      const response = await axios.get(API_BASE_URL, {
        timeout: 2500,
        params: {
          'api-key': apiKey,
          format: 'json',
          limit: 50,
          ...filters
        }
      });

      if (response.data && response.data.records && response.data.records.length > 0) {
        return response.data.records.map(record => ({
          cropName: queryParams.commodity || record.commodity,
          marketName: record.market,
          state: record.state,
          district: record.district,
          minPrice: parseFloat(record.min_price),
          maxPrice: parseFloat(record.max_price),
          avgPrice: parseFloat(record.modal_price) || ((parseFloat(record.min_price) + parseFloat(record.max_price)) / 2),
          priceDate: new Date(record.arrival_date),
          source: 'agmarknet-live'
        }));
      }

      // If we got 0 records, and we didn't specifically ask for a date, go back 1 day
      currentDate.setDate(currentDate.getDate() - 1);
      
    } catch (error) {
      console.error("❌ Error fetching live data from data.gov.in:", error.message);
      // If the API crashes/timeouts, don't keep looping. Just fallback to DB immediately.
      return null;
    }
  }

  return []; // Return empty array if we checked all past 7 days and got nothing
};
