import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import CropCategory from './models/CropCategory.js';
import MarketPrice from './models/MarketPrice.js';

dotenv.config();
connectDB();

const cropCategories = [
  { categoryName: 'Oilseeds', categoryNameHi: 'तिलहन', categoryNameMr: 'तेलबिया', crops: [
    { name: 'Soyabean', nameHi: 'सोयाबीन', nameMr: 'सोयाबीन', varieties: ['Yellow', 'Black'], icon: '🌻', defaultUnit: 'Quintal' },
    { name: 'Groundnut', nameHi: 'मूंगफली', nameMr: 'भुईमूग', varieties: ['Bold', 'Java'], icon: '🥜', defaultUnit: 'Quintal' }
  ]},
  { categoryName: 'Cereals', categoryNameHi: 'अनाज', categoryNameMr: 'धान्य', crops: [
    { name: 'Wheat', nameHi: 'गेहूं', nameMr: 'गहू', varieties: ['Lokwan', 'Sharbati'], icon: '🌾', defaultUnit: 'Quintal' },
    { name: 'Jowar (Sorghum)', nameHi: 'ज्वार', nameMr: 'ज्वारी', varieties: ['Maldandi', 'Hybrid'], icon: '🌾', defaultUnit: 'Quintal' }
  ]},
  { categoryName: 'Pulses', categoryNameHi: 'दालें', categoryNameMr: 'कडधान्य', crops: [
    { name: 'Tur (Pigeon Pea)', nameHi: 'तूर', nameMr: 'तूर', varieties: ['Local', 'Hybrid'], icon: '🫘', defaultUnit: 'Quintal' },
    { name: 'Chana (Chickpea)', nameHi: 'चना', nameMr: 'हरभरा', varieties: ['Desi', 'Kabuli'], icon: '🫘', defaultUnit: 'Quintal' }
  ]},
  { categoryName: 'Vegetables', categoryNameHi: 'सब्जियां', categoryNameMr: 'भाजीपाला', crops: [
    { name: 'Onion', nameHi: 'प्याज', nameMr: 'कांदा', varieties: ['Red', 'White'], icon: '🧅', defaultUnit: 'Quintal' },
    { name: 'Tomato', nameHi: 'टमाटर', nameMr: 'टोमॅटो', varieties: ['Hybrid', 'Local'], icon: '🍅', defaultUnit: 'Crate' }
  ]},
  { categoryName: 'Fruits', categoryNameHi: 'फल', categoryNameMr: 'फळे', crops: [
    { name: 'Banana', nameHi: 'केला', nameMr: 'केळी', varieties: ['Cavendish'], icon: '🍌', defaultUnit: 'Quintal' },
    { name: 'Grapes', nameHi: 'अंगूर', nameMr: 'द्राक्षे', varieties: ['Thompson Seedless'], icon: '🍇', defaultUnit: 'Quintal' }
  ]},
  { categoryName: 'Spices', categoryNameHi: 'मसाले', categoryNameMr: 'मसाले', crops: [
    { name: 'Turmeric', nameHi: 'हल्दी', nameMr: 'हळद', varieties: ['Rajapuri', 'Salem'], icon: '🌶️', defaultUnit: 'Quintal' }
  ]},
  { categoryName: 'Fiber Crops', categoryNameHi: 'रेशे की फसलें', categoryNameMr: 'तंतू पिके', crops: [
    { name: 'Cotton', nameHi: 'कपास', nameMr: 'कापूस', varieties: ['Long Staple', 'Medium Staple'], icon: '🧶', defaultUnit: 'Quintal' }
  ]}
];

const mockMarketPrices = [
  { cropName: 'Soyabean', variety: 'Yellow', cropCategory: 'Oilseeds', marketName: 'Akot APMC', state: 'Maharashtra', district: 'Akola', minPrice: 5100, maxPrice: 5600, avgPrice: 5350, modalPrice: 5400, priceChange: 120, priceChangePercent: 2.3, trend: 'up', priceDate: new Date('2026-06-23') },
  { cropName: 'Soyabean', variety: 'Yellow', cropCategory: 'Oilseeds', marketName: 'Akola APMC', state: 'Maharashtra', district: 'Akola', minPrice: 5050, maxPrice: 5550, avgPrice: 5300, modalPrice: 5350, priceChange: 80, priceChangePercent: 1.5, trend: 'up', priceDate: new Date('2026-06-23') },
  { cropName: 'Cotton', variety: 'Long Staple', cropCategory: 'Fiber Crops', marketName: 'Akola APMC', state: 'Maharashtra', district: 'Akola', minPrice: 7200, maxPrice: 7800, avgPrice: 7500, modalPrice: 7550, priceChange: -80, priceChangePercent: -1.1, trend: 'down', priceDate: new Date('2026-06-23') },
  { cropName: 'Wheat', variety: 'Lokwan', cropCategory: 'Cereals', marketName: 'Amravati APMC', state: 'Maharashtra', district: 'Amravati', minPrice: 2800, maxPrice: 3100, avgPrice: 2950, modalPrice: 2980, priceChange: 30, priceChangePercent: 1.0, trend: 'up', priceDate: new Date('2026-06-23') },
  { cropName: 'Tur (Pigeon Pea)', variety: 'Local', cropCategory: 'Pulses', marketName: 'Latur APMC', state: 'Maharashtra', district: 'Latur', minPrice: 8500, maxPrice: 9200, avgPrice: 8850, modalPrice: 8900, priceChange: 200, priceChangePercent: 2.3, trend: 'up', priceDate: new Date('2026-06-23') },
  { cropName: 'Onion', variety: 'Red', cropCategory: 'Vegetables', marketName: 'Nashik APMC', state: 'Maharashtra', district: 'Nashik', minPrice: 1200, maxPrice: 1800, avgPrice: 1500, modalPrice: 1550, priceChange: 300, priceChangePercent: 25.0, trend: 'up', priceDate: new Date('2026-06-23') },
  { cropName: 'Tomato', variety: 'Hybrid', cropCategory: 'Vegetables', marketName: 'Pune APMC', state: 'Maharashtra', district: 'Pune', minPrice: 2000, maxPrice: 3000, avgPrice: 2500, modalPrice: 2600, priceChange: -200, priceChangePercent: -7.4, trend: 'down', priceDate: new Date('2026-06-23') },
  { cropName: 'Turmeric', variety: 'Rajapuri', cropCategory: 'Spices', marketName: 'Sangli APMC', state: 'Maharashtra', district: 'Sangli', minPrice: 12000, maxPrice: 15000, avgPrice: 13500, modalPrice: 13800, priceChange: 500, priceChangePercent: 3.8, trend: 'up', priceDate: new Date('2026-06-23') },
];

const importData = async () => {
  try {
    // Clear existing data
    await CropCategory.deleteMany();
    await MarketPrice.deleteMany();

    console.log('Old Data Destroyed!');

    // Import new data
    await CropCategory.insertMany(cropCategories);
    await MarketPrice.insertMany(mockMarketPrices);

    console.log('Data Imported!');
    process.exit();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

importData();
