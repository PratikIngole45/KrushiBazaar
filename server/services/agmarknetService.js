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

  try {
    // Convert generic query params into the specific format expected by data.gov.in
    const filters = {};
    if (queryParams.state) filters['filters[state]'] = queryParams.state;
    if (queryParams.district) filters['filters[district]'] = queryParams.district;
    if (queryParams.date) filters['filters[arrival_date]'] = queryParams.date;

    // The government API often spells crops differently (e.g., "Soyabean" instead of "Soybean")
    if (queryParams.commodity) {
      let comm = queryParams.commodity;
      if (comm.toLowerCase() === 'soybean') comm = 'Soyabean';
      filters['filters[commodity]'] = comm;
    }

    const response = await axios.get(API_BASE_URL, {
      params: {
        'api-key': apiKey,
        format: 'json',
        limit: 50,
        ...filters
      }
    });

    if (response.data && response.data.records) {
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

    return [];
  } catch (error) {
    console.error("❌ Error fetching live data from data.gov.in:", error.message);
    return null; // Fallback on error
  }
};
