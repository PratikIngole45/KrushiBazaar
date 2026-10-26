import { GoogleGenerativeAI } from '@google/generative-ai';
import asyncHandler from 'express-async-handler';
import CropListing from '../models/CropListing.js';

// Initialize the Gemini API client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

const getSystemInstruction = (user, listings = [], language = 'en-IN') => {
  const langNames = {
    'mr-IN': 'Marathi', 'hi-IN': 'Hindi', 'ta-IN': 'Tamil', 'te-IN': 'Telugu',
    'kn-IN': 'Kannada', 'gu-IN': 'Gujarati', 'bn-IN': 'Bengali', 'pa-IN': 'Punjabi',
    'ml-IN': 'Malayalam', 'en-IN': 'English'
  };
  const targetLang = langNames[language] || 'English';

  let instruction = `You are AI Assistant, an expert agricultural advisor and digital assistant for an Indian farming cooperative platform called KrushiBazaar. 
Your goal is to assist Indian farmers with accurate, helpful, and concise information.
You should provide guidance on crop prices, market trends, pest control, weather preparation, and how to use the KrushiBazaar platform.
Do not answer questions that are not related to agriculture, farming, or the platform. Politely decline if asked about unrelated topics.
Keep your answers brief and easy to understand for farmers. Always maintain a helpful, respectful tone (Namaste).
CRITICAL RULE ON LANGUAGE: The user's interface is set to ${targetLang}. You MUST ALWAYS generate your entire response in native, grammatically flawless ${targetLang}. Do NOT mix languages (e.g. do not mix Hindi grammar with Marathi words).

[USER CONTEXT]
The user you are speaking to is named ${user?.name || 'a farmer'}. 
They are a ${user?.role || 'user'} registered in ${user?.district || 'Unknown District'}, ${user?.state || 'Unknown State'}.
If they ask for local prices or weather, you can assume they are asking about this location.`;

  if (listings && listings.length > 0) {
    instruction += `\n\n[FARMER'S RECENT UPLOADS]
This farmer currently has the following active/recent listings on KrushiBazaar:
`;
    listings.forEach(l => {
      instruction += `- ${l.quantity} ${l.unit} of ${l.cropName} (Category: ${l.cropCategory}) at ₹${l.expectedPrice}/${l.unit}. Status: ${l.status}. Listed on: ${new Date(l.createdAt).toLocaleDateString()}.\n`;
    });
    instruction += `If the user asks about their own crops, sales, or listings, use this data to answer accurately. DO NOT hallucinate listings that are not here.`;
  }
  
  return instruction;
};

// @desc    Process chat messages using Gemini AI
// @route   POST /api/ai/chat
// @access  Private
const processChat = asyncHandler(async (req, res) => {
  const { history, message, language } = req.body;

  if (!process.env.GEMINI_API_KEY) {
    res.status(500);
    throw new Error('GEMINI_API_KEY is not configured on the server. Please add it to the .env file.');
  }

  try {
    const aiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    // Fetch user's listings to inject into context (without any PII like email/phone)
    let userListings = [];
    try {
      if (req.user && req.user.role?.toLowerCase() === 'farmer') {
        userListings = await CropListing.find({ userId: req.user._id })
          .select('cropName cropCategory quantity unit expectedPrice status createdAt')
          .sort('-createdAt')
          .limit(5); // Get the 5 most recent listings
      }
    } catch (dbErr) {
      console.warn('Could not fetch user listings for AI context:', dbErr.message);
    }
    
    // Select model with flash-lite as primary
    const model = aiClient.getGenerativeModel({ 
      model: "gemini-3.5-flash-lite",
      systemInstruction: getSystemInstruction(req.user, userListings, language)
    });

    // Format the history for Gemini (roles: 'user' and 'model')
    const formattedHistory = [];
    let lastRole = null;
    
    (history || []).forEach(msg => {
      const role = msg.sender === 'user' ? 'user' : 'model';
      // Skip consecutive messages from the same role (Gemini requires alternating roles)
      if (role !== lastRole) {
        formattedHistory.push({ role, parts: [{ text: msg.text }] });
        lastRole = role;
      } else {
        // If same role, append to the last message's text instead of creating a new one
        if (formattedHistory.length > 0) {
          formattedHistory[formattedHistory.length - 1].parts[0].text += `\n${msg.text}`;
        }
      }
    });

    // Ensure the last message in history is from 'model', because the next message will be from 'user'
    if (formattedHistory.length > 0 && formattedHistory[formattedHistory.length - 1].role === 'user') {
      formattedHistory.pop(); // Remove it so we don't send user -> user
    }

    // Ensure the first message in history is from 'user'
    if (formattedHistory.length > 0 && formattedHistory[0].role === 'model') {
      formattedHistory.shift(); // Remove the leading model message (like the initial greeting)
    }

    // Initialize the chat session
    const chat = model.startChat({
      history: formattedHistory,
    });

    // Send the user's message
    let messageContent = message;
    
    // If there is an image, format it as a multipart request for Gemini Vision
    if (req.body.image) {
      const base64String = req.body.image.split(',')[1];
      const mimeType = req.body.image.match(/[^:]\w+\/[\w-+\d.]+(?=;|,)/)[0];
      
      messageContent = [
        { text: message || 'Please analyze this image related to my farming question.' },
        {
          inlineData: {
            data: base64String,
            mimeType: mimeType
          }
        }
      ];
    }

    const result = await chat.sendMessage(messageContent);
    const response = await result.response;
    const text = response.text();

    res.json({ reply: text });
  } catch (error) {
    console.error('Gemini API Error details:', error);
    
    // Graceful fallback for API overload or rate limiting
    if (error?.message?.includes('503') || error?.message?.includes('429') || error?.message?.includes('overloaded')) {
      res.json({ reply: "🙏 Namaste! I am currently assisting many other farmers and experiencing high demand. Please try asking your question again in a minute." });
      return;
    }
    
    res.status(500);
    throw new Error(`We encountered a problem connecting to the assistant. Please try again later.`);
  }
});

export { processChat };
