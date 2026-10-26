// Official Government Minimum Support Price (MSP) & APMC Market Benchmarks
// Rates are in INR (₹) per Quintal (100 kg), benchmarked to 2024–2026 agricultural marketing seasons.

export const CROP_MSP_BENCHMARKS = {
  // Oilseeds
  'groundnut': { msp: 6783, modal: 6650, min: 6200, max: 7200, category: 'oilseeds' },
  'soybean': { msp: 4892, modal: 5250, min: 4900, max: 5600, category: 'oilseeds' },
  'soyabean': { msp: 4892, modal: 5250, min: 4900, max: 5600, category: 'oilseeds' },
  'sunflower': { msp: 7280, modal: 7100, min: 6700, max: 7500, category: 'oilseeds' },
  'mustard': { msp: 5650, modal: 5800, min: 5400, max: 6200, category: 'oilseeds' },
  'sesame': { msp: 9267, modal: 9600, min: 9000, max: 10400, category: 'oilseeds' },
  'safflower': { msp: 5800, modal: 5900, min: 5500, max: 6300, category: 'oilseeds' },
  'linseed': { msp: 5400, modal: 5600, min: 5200, max: 6000, category: 'oilseeds' },
  'castor': { msp: 5800, modal: 6100, min: 5700, max: 6500, category: 'oilseeds' },

  // Cereals
  'wheat': { msp: 2425, modal: 2800, min: 2500, max: 3100, category: 'cereals' },
  'rice': { msp: 2300, modal: 2700, min: 2350, max: 3200, category: 'cereals' },
  'paddy': { msp: 2300, modal: 2500, min: 2200, max: 2900, category: 'cereals' },
  'jowar': { msp: 3371, modal: 3600, min: 3200, max: 3900, category: 'cereals' },
  'sorghum': { msp: 3371, modal: 3600, min: 3200, max: 3900, category: 'cereals' },
  'bajra': { msp: 2625, modal: 2550, min: 2350, max: 2800, category: 'cereals' },
  'pearl millet': { msp: 2625, modal: 2550, min: 2350, max: 2800, category: 'cereals' },
  'maize': { msp: 2225, modal: 2300, min: 2100, max: 2550, category: 'cereals' },
  'ragi': { msp: 4290, modal: 4200, min: 3900, max: 4600, category: 'cereals' },
  'barley': { msp: 1850, modal: 2100, min: 1900, max: 2300, category: 'cereals' },

  // Pulses
  'tur': { msp: 7550, modal: 8800, min: 8200, max: 9400, category: 'pulses' },
  'pigeon pea': { msp: 7550, modal: 8800, min: 8200, max: 9400, category: 'pulses' },
  'arhar': { msp: 7550, modal: 8800, min: 8200, max: 9400, category: 'pulses' },
  'moong': { msp: 8682, modal: 8300, min: 7800, max: 8900, category: 'pulses' },
  'green gram': { msp: 8682, modal: 8300, min: 7800, max: 8900, category: 'pulses' },
  'urad': { msp: 7400, modal: 7200, min: 6800, max: 7800, category: 'pulses' },
  'black gram': { msp: 7400, modal: 7200, min: 6800, max: 7800, category: 'pulses' },
  'chana': { msp: 5440, modal: 6100, min: 5700, max: 6500, category: 'pulses' },
  'chickpea': { msp: 5440, modal: 6100, min: 5700, max: 6500, category: 'pulses' },
  'gram': { msp: 5440, modal: 6100, min: 5700, max: 6500, category: 'pulses' },
  'masoor': { msp: 6425, modal: 6600, min: 6200, max: 7100, category: 'pulses' },
  'lentil': { msp: 6425, modal: 6600, min: 6200, max: 7100, category: 'pulses' },
  'matki': { msp: 7200, modal: 7500, min: 7000, max: 8100, category: 'pulses' },
  'moth bean': { msp: 7200, modal: 7500, min: 7000, max: 8100, category: 'pulses' },

  // Fiber
  'cotton': { msp: 7521, modal: 7600, min: 7100, max: 8100, category: 'fiber' },
  'jute': { msp: 5050, modal: 5300, min: 4900, max: 5700, category: 'fiber' },
  'hemp': { msp: 4500, modal: 4800, min: 4400, max: 5200, category: 'fiber' },

  // Cash Crops
  'sugarcane': { msp: 340, modal: 350, min: 320, max: 380, category: 'cash_crops' }, // FRP per Quintal
  'tobacco': { msp: 6500, modal: 7200, min: 6600, max: 7800, category: 'cash_crops' },

  // Vegetables (APMC modal per Quintal)
  'onion': { msp: 1600, modal: 1950, min: 1400, max: 2400, category: 'vegetables' },
  'tomato': { msp: 1800, modal: 2400, min: 1800, max: 3100, category: 'vegetables' },
  'potato': { msp: 1300, modal: 1750, min: 1400, max: 2200, category: 'vegetables' },
  'brinjal': { msp: 1800, modal: 2300, min: 1900, max: 2800, category: 'vegetables' },
  'cabbage': { msp: 1100, modal: 1400, min: 1100, max: 1800, category: 'vegetables' },
  'cauliflower': { msp: 1500, modal: 2000, min: 1600, max: 2500, category: 'vegetables' },
  'chilli': { msp: 12000, modal: 16000, min: 13500, max: 19500, category: 'vegetables' },
  'okra': { msp: 2500, modal: 3200, min: 2700, max: 3900, category: 'vegetables' },
  'bhendi': { msp: 2500, modal: 3200, min: 2700, max: 3900, category: 'vegetables' },
  'cucumber': { msp: 1200, modal: 1600, min: 1300, max: 2000, category: 'vegetables' },
  'bitter gourd': { msp: 2200, modal: 2800, min: 2400, max: 3400, category: 'vegetables' },
  'bottle gourd': { msp: 1200, modal: 1500, min: 1200, max: 1900, category: 'vegetables' },
  'drumstick': { msp: 3000, modal: 4200, min: 3400, max: 5200, category: 'vegetables' },
  'coriander': { msp: 2000, modal: 2800, min: 2200, max: 3600, category: 'vegetables' },
  'fenugreek': { msp: 1800, modal: 2400, min: 2000, max: 3000, category: 'vegetables' },

  // Fruits
  'banana': { msp: 1000, modal: 1350, min: 1100, max: 1700, category: 'fruits' },
  'mango': { msp: 3500, modal: 5200, min: 4200, max: 6500, category: 'fruits' },
  'grapes': { msp: 4000, modal: 5500, min: 4500, max: 6800, category: 'fruits' },
  'pomegranate': { msp: 7500, modal: 10200, min: 8500, max: 12500, category: 'fruits' },
  'orange': { msp: 2800, modal: 3900, min: 3200, max: 4800, category: 'fruits' },
  'sweet lime': { msp: 2500, modal: 3600, min: 3000, max: 4400, category: 'fruits' },
  'papaya': { msp: 1200, modal: 1800, min: 1400, max: 2300, category: 'fruits' },
  'guava': { msp: 1800, modal: 2600, min: 2100, max: 3200, category: 'fruits' },
  'watermelon': { msp: 800, modal: 1200, min: 900, max: 1600, category: 'fruits' },
  'custard apple': { msp: 3500, modal: 5000, min: 4000, max: 6200, category: 'fruits' },

  // Spices
  'turmeric': { msp: 11000, modal: 13800, min: 12000, max: 15800, category: 'spices' },
  'ginger': { msp: 7000, modal: 9500, min: 8000, max: 11500, category: 'spices' },
  'garlic': { msp: 10000, modal: 14500, min: 12000, max: 18000, category: 'spices' },
  'cumin': { msp: 22000, modal: 27500, min: 24000, max: 32000, category: 'spices' },
  'coriander seeds': { msp: 7000, modal: 8600, min: 7500, max: 9800, category: 'spices' },
  'red chilli': { msp: 14000, modal: 18500, min: 15000, max: 22000, category: 'spices' },
  'black pepper': { msp: 45000, modal: 52000, min: 47000, max: 58000, category: 'spices' },

  // Fodder
  'lucerne': { msp: 1200, modal: 1500, min: 1200, max: 1800, category: 'fodder' },
  'napier grass': { msp: 800, modal: 1100, min: 800, max: 1400, category: 'fodder' },
  'maize fodder': { msp: 900, modal: 1200, min: 900, max: 1500, category: 'fodder' },
  'oat fodder': { msp: 1000, modal: 1300, min: 1000, max: 1600, category: 'fodder' },

  // Flowers
  'marigold': { msp: 2500, modal: 3800, min: 3000, max: 4800, category: 'flowers' },
  'rose': { msp: 4000, modal: 6500, min: 5000, max: 8200, category: 'flowers' },
  'jasmine': { msp: 8000, modal: 12000, min: 9500, max: 15000, category: 'flowers' },
  'chrysanthemum': { msp: 3500, modal: 5000, min: 4000, max: 6400, category: 'flowers' },
  'tuberose': { msp: 5000, modal: 7500, min: 6000, max: 9500, category: 'flowers' },
};

// Fallback category averages when an unlisted or novel custom crop is submitted
export const CATEGORY_DEFAULTS = {
  oilseeds: { modal: 6200, msp: 5500 },
  cereals: { modal: 2600, msp: 2300 },
  pulses: { modal: 7400, msp: 6800 },
  vegetables: { modal: 2200, msp: 1600 },
  fruits: { modal: 4500, msp: 3200 },
  spices: { modal: 14500, msp: 10500 },
  cash_crops: { modal: 3500, msp: 3000 },
  fiber: { modal: 7200, msp: 6800 },
  fodder: { modal: 1400, msp: 1000 },
  flowers: { modal: 5200, msp: 3800 },
  default: { modal: 3800, msp: 2800 }
};

/**
 * Clean and match crop against benchmark catalog
 * @param {string} rawName 
 * @param {string} rawCategory 
 * @returns {Object} { msp, modal, min, max, matchedName }
 */
export const getCropBenchmark = (rawName, rawCategory = '') => {
  if (!rawName) return CATEGORY_DEFAULTS.default;

  const clean = rawName.toLowerCase()
    .replace(/[()]/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .trim();

  const words = clean.split(/\s+/).filter(Boolean);

  // 1. Direct exact key match
  if (CROP_MSP_BENCHMARKS[clean]) {
    return { ...CROP_MSP_BENCHMARKS[clean], matchedName: clean };
  }

  // 2. Exact word match in catalog keys
  for (const word of words) {
    if (word.length >= 3 && CROP_MSP_BENCHMARKS[word]) {
      return { ...CROP_MSP_BENCHMARKS[word], matchedName: word };
    }
  }

  // 3. Substring / Includes matching
  for (const [key, data] of Object.entries(CROP_MSP_BENCHMARKS)) {
    if (clean.includes(key) || key.includes(clean)) {
      return { ...data, matchedName: key };
    }
    for (const word of words) {
      if (word.length >= 4 && key.includes(word)) {
        return { ...data, matchedName: key };
      }
    }
  }

  // 4. Category fallback
  const catKey = (rawCategory || '').toLowerCase().replace(/[^a-z]/g, '');
  const catFallback = CATEGORY_DEFAULTS[catKey] || CATEGORY_DEFAULTS.default;
  return {
    ...catFallback,
    min: Math.round(catFallback.modal * 0.90),
    max: Math.round(catFallback.modal * 1.10),
    matchedName: rawName
  };
};

/**
 * Return regex that matches both standard names and common government variants
 * e.g., Soybean matches both "Soybean" and "Soyabean"
 */
export const getCropSearchRegex = (cropName) => {
  if (!cropName) return /.*/;
  const lower = cropName.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (lower.includes('soya') || lower.includes('soybean')) return /soya?bean/i;
  if (lower.includes('tur') || lower.includes('arhar') || lower.includes('pigeonpea')) return /(tur|arhar|pigeon\s*pea)/i;
  if (lower.includes('chana') || lower.includes('chickpea') || lower.includes('bengalgram') || lower.includes('gram')) return /(chana|chickpea|bengal\s*gram|gram)/i;
  if (lower.includes('moong') || lower.includes('greengram')) return /(moong|green\s*gram)/i;
  if (lower.includes('urad') || lower.includes('urd') || lower.includes('blackgram')) return /(urad|urd|black\s*gram)/i;
  if (lower.includes('bajra') || lower.includes('pearlmillet') || lower.includes('cumbu')) return /(bajra|pearl\s*millet|cumbu)/i;
  if (lower.includes('jowar') || lower.includes('sorghum')) return /(jowar|sorghum)/i;
  if (lower.includes('groundnut') || lower.includes('peanut')) return /(groundnut|ground\s*nut|peanut)/i;
  if (lower.includes('rice') || lower.includes('paddy') || lower.includes('dhan')) return /(rice|paddy|dhan)/i;
  if (lower.includes('chilli') || lower.includes('mirchi')) return /(chilli|chili|mirch)/i;

  const clean = cropName.split('(')[0].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(clean, 'i');
};

