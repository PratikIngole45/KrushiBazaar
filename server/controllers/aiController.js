import { GoogleGenerativeAI } from '@google/generative-ai';
import asyncHandler from 'express-async-handler';

// Initialize the Gemini API client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

const systemInstruction = `You are KrushiMitra AI, an expert agricultural advisor and digital assistant for an Indian farming cooperative platform called KrushiBazaar. 
Your goal is to assist Indian farmers with accurate, helpful, and concise information.
You should provide guidance on crop prices, market trends, pest control, weather preparation, and how to use the KrushiBazaar platform (like listing crops, accepting smart prices, and packaging).
Do not answer questions that are not related to agriculture, farming, or the platform. Politely decline if asked about unrelated topics.
Keep your answers brief and easy to understand for farmers. Always maintain a helpful, respectful tone (Namaste).
CRITICAL RULE ON LANGUAGE: You must automatically detect the language the user is speaking in, and ALWAYS reply in that exact same language. For example, if they speak Marathi, reply in Marathi. If they speak Tamil, reply in Tamil. Do not use English unless the user explicitly speaks English.`;

// @desc    Process chat messages using Gemini AI
// @route   POST /api/ai/chat
// @access  Private
const processChat = asyncHandler(async (req, res) => {
  const { history, message } = req.body;

  if (!process.env.GEMINI_API_KEY) {
    res.status(500);
    throw new Error('GEMINI_API_KEY is not configured on the server. Please add it to the .env file.');
  }

  try {
    const aiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    // Select the model
    const model = aiClient.getGenerativeModel({ 
      model: "gemini-flash-latest",
      systemInstruction: systemInstruction 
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
    const result = await chat.sendMessage(message);
    const response = await result.response;
    const text = response.text();

    res.json({ reply: text });
  } catch (error) {
    console.error('Gemini API Error details:', error);
    res.status(500);
    throw new Error(`AI Error: ${error.message}`);
  }
});

export { processChat };
