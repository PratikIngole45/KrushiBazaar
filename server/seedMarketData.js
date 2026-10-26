import mongoose from 'mongoose';
import dotenv from 'dotenv';
import MarketPrice from './models/MarketPrice.js';

dotenv.config();

const marketPriceEntries = [
  // Groundnut
  { cropName: 'Groundnut', variety: 'Bold', cropCategory: 'Oilseeds', marketName: 'Latur APMC', state: 'Maharashtra', district: 'Latur', minPrice: 6250, maxPrice: 6950, avgPrice: 6600, modalPrice: 6650, priceChange: 120, priceChangePercent: 1.8, trend: 'up' },
  { cropName: 'Groundnut', variety: 'Local', cropCategory: 'Oilseeds', marketName: 'Solapur APMC', state: 'Maharashtra', district: 'Solapur', minPrice: 6300, maxPrice: 7100, avgPrice: 6700, modalPrice: 6750, priceChange: 80, priceChangePercent: 1.2, trend: 'up' },
  { cropName: 'Groundnut', variety: 'Bold', cropCategory: 'Oilseeds', marketName: 'Kolhapur APMC', state: 'Maharashtra', district: 'Kolhapur', minPrice: 6400, maxPrice: 7200, avgPrice: 6800, modalPrice: 6850, priceChange: 50, priceChangePercent: 0.7, trend: 'up' },
  { cropName: 'Groundnut', variety: 'Java', cropCategory: 'Oilseeds', marketName: 'Akola APMC', state: 'Maharashtra', district: 'Akola', minPrice: 6200, maxPrice: 6850, avgPrice: 6525, modalPrice: 6550, priceChange: -40, priceChangePercent: -0.6, trend: 'down' },
  { cropName: 'Groundnut', variety: 'Bold', cropCategory: 'Oilseeds', marketName: 'Amravati APMC', state: 'Maharashtra', district: 'Amravati', minPrice: 6350, maxPrice: 7000, avgPrice: 6675, modalPrice: 6700, priceChange: 100, priceChangePercent: 1.5, trend: 'up' },
  { cropName: 'Groundnut', variety: 'Bold 32', cropCategory: 'Oilseeds', marketName: 'Rajkot APMC', state: 'Gujarat', district: 'Rajkot', minPrice: 6300, maxPrice: 7150, avgPrice: 6725, modalPrice: 6780, priceChange: 90, priceChangePercent: 1.3, trend: 'up' },

  // Soyabean
  { cropName: 'Soyabean', variety: 'Yellow', cropCategory: 'Oilseeds', marketName: 'Akot APMC', state: 'Maharashtra', district: 'Akola', minPrice: 6505, maxPrice: 7280, avgPrice: 7140, modalPrice: 7140, priceChange: -109, priceChangePercent: -1.5, trend: 'down' },
  { cropName: 'Soyabean', variety: 'Yellow', cropCategory: 'Oilseeds', marketName: 'Akola APMC', state: 'Maharashtra', district: 'Akola', minPrice: 6505, maxPrice: 7280, avgPrice: 7140, modalPrice: 7140, priceChange: -109, priceChangePercent: -1.5, trend: 'down' },
  { cropName: 'Soyabean', variety: 'Yellow', cropCategory: 'Oilseeds', marketName: 'Amravati APMC', state: 'Maharashtra', district: 'Amravati', minPrice: 6600, maxPrice: 7300, avgPrice: 7180, modalPrice: 7200, priceChange: 150, priceChangePercent: 2.1, trend: 'up' },
  { cropName: 'Soyabean', variety: 'Yellow', cropCategory: 'Oilseeds', marketName: 'Latur APMC', state: 'Maharashtra', district: 'Latur', minPrice: 6550, maxPrice: 7350, avgPrice: 7150, modalPrice: 7180, priceChange: 60, priceChangePercent: 0.8, trend: 'up' },
  { cropName: 'Soyabean', variety: 'Yellow', cropCategory: 'Oilseeds', marketName: 'Nagpur APMC', state: 'Maharashtra', district: 'Nagpur', minPrice: 6450, maxPrice: 7200, avgPrice: 7080, modalPrice: 7100, priceChange: 50, priceChangePercent: 0.7, trend: 'up' },

  // Cotton
  { cropName: 'Cotton', variety: 'Long Staple', cropCategory: 'Fiber Crops', marketName: 'Akola APMC', state: 'Maharashtra', district: 'Akola', minPrice: 7300, maxPrice: 7900, avgPrice: 7600, modalPrice: 7650, priceChange: -80, priceChangePercent: -1.1, trend: 'down' },
  { cropName: 'Cotton', variety: 'Medium Staple', cropCategory: 'Fiber Crops', marketName: 'Yavatmal APMC', state: 'Maharashtra', district: 'Yavatmal', minPrice: 7200, maxPrice: 7750, avgPrice: 7475, modalPrice: 7500, priceChange: 110, priceChangePercent: 1.5, trend: 'up' },
  { cropName: 'Cotton', variety: 'Long Staple', cropCategory: 'Fiber Crops', marketName: 'Wardha APMC', state: 'Maharashtra', district: 'Wardha', minPrice: 7350, maxPrice: 7950, avgPrice: 7650, modalPrice: 7700, priceChange: 90, priceChangePercent: 1.2, trend: 'up' },
  { cropName: 'Cotton', variety: 'Medium Staple', cropCategory: 'Fiber Crops', marketName: 'Jalgaon APMC', state: 'Maharashtra', district: 'Jalgaon', minPrice: 7250, maxPrice: 7800, avgPrice: 7525, modalPrice: 7550, priceChange: 40, priceChangePercent: 0.5, trend: 'up' },

  // Wheat
  { cropName: 'Wheat', variety: 'Lokwan', cropCategory: 'Cereals', marketName: 'Amravati APMC', state: 'Maharashtra', district: 'Amravati', minPrice: 2800, maxPrice: 3150, avgPrice: 2975, modalPrice: 3000, priceChange: 30, priceChangePercent: 1.0, trend: 'up' },
  { cropName: 'Wheat', variety: 'Sharbati', cropCategory: 'Cereals', marketName: 'Pune APMC', state: 'Maharashtra', district: 'Pune', minPrice: 3300, maxPrice: 3750, avgPrice: 3525, modalPrice: 3550, priceChange: 70, priceChangePercent: 2.0, trend: 'up' },
  { cropName: 'Wheat', variety: 'Lokwan', cropCategory: 'Cereals', marketName: 'Akola APMC', state: 'Maharashtra', district: 'Akola', minPrice: 2750, maxPrice: 3100, avgPrice: 2925, modalPrice: 2950, priceChange: -20, priceChangePercent: -0.7, trend: 'down' },

  // Rice / Paddy
  { cropName: 'Rice', variety: 'Kolam', cropCategory: 'Cereals', marketName: 'Gondia APMC', state: 'Maharashtra', district: 'Gondia', minPrice: 3200, maxPrice: 3800, avgPrice: 3500, modalPrice: 3550, priceChange: 50, priceChangePercent: 1.4, trend: 'up' },
  { cropName: 'Paddy', variety: 'Common', cropCategory: 'Cereals', marketName: 'Bhandara APMC', state: 'Maharashtra', district: 'Bhandara', minPrice: 2350, maxPrice: 2700, avgPrice: 2525, modalPrice: 2550, priceChange: 60, priceChangePercent: 2.4, trend: 'up' },

  // Pulses
  { cropName: 'Tur (Pigeon Pea)', variety: 'White', cropCategory: 'Pulses', marketName: 'Latur APMC', state: 'Maharashtra', district: 'Latur', minPrice: 8600, maxPrice: 9400, avgPrice: 9000, modalPrice: 9100, priceChange: 200, priceChangePercent: 2.2, trend: 'up' },
  { cropName: 'Tur (Pigeon Pea)', variety: 'Red', cropCategory: 'Pulses', marketName: 'Akola APMC', state: 'Maharashtra', district: 'Akola', minPrice: 8500, maxPrice: 9250, avgPrice: 8875, modalPrice: 8900, priceChange: 150, priceChangePercent: 1.7, trend: 'up' },
  { cropName: 'Tur (Pigeon Pea)', variety: 'Local', cropCategory: 'Pulses', marketName: 'Amravati APMC', state: 'Maharashtra', district: 'Amravati', minPrice: 8550, maxPrice: 9300, avgPrice: 8925, modalPrice: 8950, priceChange: 80, priceChangePercent: 0.9, trend: 'up' },

  { cropName: 'Chana (Chickpea)', variety: 'Desi', cropCategory: 'Pulses', marketName: 'Latur APMC', state: 'Maharashtra', district: 'Latur', minPrice: 5900, maxPrice: 6450, avgPrice: 6175, modalPrice: 6200, priceChange: 40, priceChangePercent: 0.6, trend: 'up' },
  { cropName: 'Chana (Chickpea)', variety: 'Kabuli', cropCategory: 'Pulses', marketName: 'Akola APMC', state: 'Maharashtra', district: 'Akola', minPrice: 8200, maxPrice: 9200, avgPrice: 8700, modalPrice: 8800, priceChange: 150, priceChangePercent: 1.7, trend: 'up' },

  { cropName: 'Moong (Green Gram)', variety: 'Bold', cropCategory: 'Pulses', marketName: 'Buldhana APMC', state: 'Maharashtra', district: 'Buldhana', minPrice: 7800, maxPrice: 8600, avgPrice: 8200, modalPrice: 8300, priceChange: 100, priceChangePercent: 1.2, trend: 'up' },
  { cropName: 'Urad (Black Gram)', variety: 'Local', cropCategory: 'Pulses', marketName: 'Nanded APMC', state: 'Maharashtra', district: 'Nanded', minPrice: 6900, maxPrice: 7600, avgPrice: 7250, modalPrice: 7300, priceChange: -50, priceChangePercent: -0.7, trend: 'down' },

  // Vegetables
  { cropName: 'Onion', variety: 'Red', cropCategory: 'Vegetables', marketName: 'Nashik APMC', state: 'Maharashtra', district: 'Nashik', minPrice: 1500, maxPrice: 2200, avgPrice: 1850, modalPrice: 1900, priceChange: 180, priceChangePercent: 10.5, trend: 'up' },
  { cropName: 'Onion', variety: 'Garva', cropCategory: 'Vegetables', marketName: 'Lasalgaon APMC', state: 'Maharashtra', district: 'Nashik', minPrice: 1600, maxPrice: 2350, avgPrice: 1975, modalPrice: 2000, priceChange: 220, priceChangePercent: 12.3, trend: 'up' },
  { cropName: 'Onion', variety: 'Red', cropCategory: 'Vegetables', marketName: 'Pune APMC', state: 'Maharashtra', district: 'Pune', minPrice: 1700, maxPrice: 2400, avgPrice: 2050, modalPrice: 2100, priceChange: 150, priceChangePercent: 7.7, trend: 'up' },

  { cropName: 'Tomato', variety: 'Hybrid', cropCategory: 'Vegetables', marketName: 'Pune APMC', state: 'Maharashtra', district: 'Pune', minPrice: 2000, maxPrice: 2800, avgPrice: 2400, modalPrice: 2500, priceChange: -150, priceChangePercent: -5.7, trend: 'down' },
  { cropName: 'Tomato', variety: 'Local', cropCategory: 'Vegetables', marketName: 'Nashik APMC', state: 'Maharashtra', district: 'Nashik', minPrice: 1800, maxPrice: 2600, avgPrice: 2200, modalPrice: 2300, priceChange: -100, priceChangePercent: -4.2, trend: 'down' },

  { cropName: 'Potato', variety: 'Jyoti', cropCategory: 'Vegetables', marketName: 'Pune APMC', state: 'Maharashtra', district: 'Pune', minPrice: 1500, maxPrice: 2100, avgPrice: 1800, modalPrice: 1850, priceChange: 60, priceChangePercent: 3.3, trend: 'up' },
  { cropName: 'Chilli', variety: 'G4', cropCategory: 'Vegetables', marketName: 'Nagpur APMC', state: 'Maharashtra', district: 'Nagpur', minPrice: 13000, maxPrice: 17500, avgPrice: 15250, modalPrice: 15500, priceChange: 400, priceChangePercent: 2.6, trend: 'up' },

  // Spices
  { cropName: 'Turmeric', variety: 'Rajapuri', cropCategory: 'Spices', marketName: 'Sangli APMC', state: 'Maharashtra', district: 'Sangli', minPrice: 12500, maxPrice: 15800, avgPrice: 14150, modalPrice: 14400, priceChange: 350, priceChangePercent: 2.5, trend: 'up' },
  { cropName: 'Turmeric', variety: 'Salem', cropCategory: 'Spices', marketName: 'Hingoli APMC', state: 'Maharashtra', district: 'Hingoli', minPrice: 12000, maxPrice: 15200, avgPrice: 13600, modalPrice: 13800, priceChange: 200, priceChangePercent: 1.5, trend: 'up' },
  { cropName: 'Ginger', variety: 'Fresh', cropCategory: 'Spices', marketName: 'Satara APMC', state: 'Maharashtra', district: 'Satara', minPrice: 8000, maxPrice: 11000, avgPrice: 9500, modalPrice: 9700, priceChange: 250, priceChangePercent: 2.6, trend: 'up' },
  { cropName: 'Garlic', variety: 'Desi', cropCategory: 'Spices', marketName: 'Pune APMC', state: 'Maharashtra', district: 'Pune', minPrice: 12000, maxPrice: 16500, avgPrice: 14250, modalPrice: 14500, priceChange: 500, priceChangePercent: 3.5, trend: 'up' },

  // Cereals & Millets
  { cropName: 'Maize', variety: 'Yellow', cropCategory: 'Cereals', marketName: 'Chhatrapati Sambhajinagar APMC', state: 'Maharashtra', district: 'Chhatrapati Sambhajinagar', minPrice: 2150, maxPrice: 2450, avgPrice: 2300, modalPrice: 2320, priceChange: 40, priceChangePercent: 1.7, trend: 'up' },
  { cropName: 'Jowar (Sorghum)', variety: 'Maldandi', cropCategory: 'Cereals', marketName: 'Solapur APMC', state: 'Maharashtra', district: 'Solapur', minPrice: 3400, maxPrice: 3950, avgPrice: 3675, modalPrice: 3700, priceChange: 50, priceChangePercent: 1.4, trend: 'up' },
  { cropName: 'Bajra (Pearl Millet)', variety: 'Hybrid', cropCategory: 'Cereals', marketName: 'Jalgaon APMC', state: 'Maharashtra', district: 'Jalgaon', minPrice: 2400, maxPrice: 2750, avgPrice: 2575, modalPrice: 2600, priceChange: 30, priceChangePercent: 1.2, trend: 'up' },

  // Oilseeds - Sunflower & Mustard
  { cropName: 'Sunflower', variety: 'Standard', cropCategory: 'Oilseeds', marketName: 'Latur APMC', state: 'Maharashtra', district: 'Latur', minPrice: 6800, maxPrice: 7450, avgPrice: 7125, modalPrice: 7180, priceChange: 80, priceChangePercent: 1.1, trend: 'up' },
  { cropName: 'Mustard', variety: 'Black', cropCategory: 'Oilseeds', marketName: 'Nagpur APMC', state: 'Maharashtra', district: 'Nagpur', minPrice: 5500, maxPrice: 6100, avgPrice: 5800, modalPrice: 5850, priceChange: 60, priceChangePercent: 1.0, trend: 'up' },

  // Fruits
  { cropName: 'Banana', variety: 'Grand Naine', cropCategory: 'Fruits', marketName: 'Jalgaon APMC', state: 'Maharashtra', district: 'Jalgaon', minPrice: 1100, maxPrice: 1650, avgPrice: 1375, modalPrice: 1400, priceChange: -40, priceChangePercent: -2.8, trend: 'down' },
  { cropName: 'Pomegranate', variety: 'Bhagwa', cropCategory: 'Fruits', marketName: 'Solapur APMC', state: 'Maharashtra', district: 'Solapur', minPrice: 8500, maxPrice: 12500, avgPrice: 10500, modalPrice: 10800, priceChange: 200, priceChangePercent: 1.9, trend: 'up' },
  { cropName: 'Grapes', variety: 'Tas-A-Ganesh', cropCategory: 'Fruits', marketName: 'Nashik APMC', state: 'Maharashtra', district: 'Nashik', minPrice: 4800, maxPrice: 6800, avgPrice: 5800, modalPrice: 6000, priceChange: 250, priceChangePercent: 4.3, trend: 'up' },
  { cropName: 'Mango', variety: 'Hapoos', cropCategory: 'Fruits', marketName: 'Ratnagiri APMC', state: 'Maharashtra', district: 'Ratnagiri', minPrice: 4500, maxPrice: 7500, avgPrice: 6000, modalPrice: 6200, priceChange: 300, priceChangePercent: 5.1, trend: 'up' },
];

async function seedMarketData() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB for MarketPrice seeding.');

    let inserted = 0;
    let updated = 0;

    for (const item of marketPriceEntries) {
      const now = new Date();
      const query = {
        cropName: item.cropName,
        marketName: item.marketName,
        state: item.state
      };

      const existing = await MarketPrice.findOne(query);
      if (existing) {
        existing.minPrice = item.minPrice;
        existing.maxPrice = item.maxPrice;
        existing.modalPrice = item.modalPrice;
        existing.avgPrice = item.avgPrice;
        existing.priceChange = item.priceChange;
        existing.priceChangePercent = item.priceChangePercent;
        existing.trend = item.trend;
        existing.priceDate = now;
        await existing.save();
        updated++;
      } else {
        await MarketPrice.create({
          ...item,
          priceDate: now,
          source: 'krushibazaar-verified'
        });
        inserted++;
      }
    }

    console.log(`✅ Market prices seeded successfully! Added: ${inserted}, Updated: ${updated}`);
    const totalCount = await MarketPrice.countDocuments();
    console.log(`Total MarketPrice documents in DB: ${totalCount}`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Error seeding market prices:', err);
    process.exit(1);
  }
}

seedMarketData();
