import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import './AIChatbot.css';

const LANG_MAP = {
  'hi': 'hi-IN', 'mr': 'mr-IN', 'ta': 'ta-IN', 'te': 'te-IN',
  'kn': 'kn-IN', 'gu': 'gu-IN', 'bn': 'bn-IN', 'pa': 'pa-IN',
  'ml': 'ml-IN', 'en': 'en-IN'
};

const GREETINGS = {
  'mr': 'नमस्कार! मी तुमचा कृषी AI सहाय्यक आहे. मी आज तुमच्या शेती, पिके किंवा बाजारभावाबाबत कशी मदत करू शकतो?',
  'hi': 'नमस्ते! मैं आपका कृषि AI सहायक हूँ। आज मैं आपकी खेती, फसलों या मंडी भाव से संबंधित कैसे सहायता कर सकता हूँ?',
  'en': 'Hello! I am your AI Assistant. How can I help you with your farming or pricing today?',
  'gu': 'નમસ્તે! હું તમારો કૃષિ AI સહાયક છું. આજે હું તમારી ખેતી, પાક અથવા બજારભાવ અંગે કેવી રીતે મદદ કરી શકું?',
  'ta': 'வணக்கம்! நான் உங்கள் விவசாய AI உதவியாளர். உங்கள் பயிர்கள் அல்லது சந்தை விலைகள் குறித்து நான் எவ்வாறு உதவ முடியும்?',
  'te': 'నమస్కారం! నేను మీ వ్యవసాయ AI సహాయకుడిని. మీ పంటలు లేదా మార్కెట్ ధరల గురించి నేను మీకు ఎలా సహాయపడగలను?',
  'kn': 'ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಕೃಷಿ AI ಸಹಾಯಕ. ನಿಮ್ಮ ಬೆಳೆಗಳು ಅಥವಾ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳ ಬಗ್ಗೆ ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?',
  'bn': 'নমস্কার! আমি আপনার কৃষি AI সহকারী। আজ আমি আপনার চাষাবাদ, ফসল বা বাজার দর সম্পর্কে কীভাবে সাহায্য করতে পারি?',
  'pa': 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਤੁਹਾਡਾ ਖੇਤੀਬਾੜੀ AI ਸਹਾਇਕ ਹਾਂ। ਅੱਜ ਮੈਂ ਤੁਹਾਡੀ ਖੇਤੀ ਜਾਂ ਮੰਡੀ ਦੇ ਭਾਵ ਬਾਰੇ ਕਿਵੇਂ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ?',
  'ml': 'നമസ്കാരം! ഞാൻ നിങ്ങളുടെ കാർഷിക AI സഹായിയാണ്. വിളകളെക്കുറിച്ചോ വിപണി വിലകളെക്കുറിച്ചോ എനിക്ക് എങ്ങനെ സഹായിക്കാനാകും?'
};

const PLACEHOLDERS = {
  'mr': 'पिके, खते, बाजारभाव विचारा...',
  'hi': 'फसलें, मंडी भाव या खाद पूछें...',
  'en': 'Ask about crops, prices, pests...',
  'gu': 'પાક, ભાવ અથવા ખાતર પૂછો...',
  'ta': 'பயிர்கள், விலைகள் பற்றி கேளுங்கள்...',
  'te': 'పంటలు, ధరల గురించి అడగండి...',
  'kn': 'ಬೆಳೆಗಳು, ಬೆಲೆಗಳ ಬಗ್ಗೆ ಕೇಳಿ...',
  'bn': 'ফসল বা দর সম্পর্কে জিজ্ঞাসা করুন...',
  'pa': 'ਫ਼ਸਲਾਂ ਜਾਂ ਰੇਟਾਂ ਬਾਰੇ ਪੁੱਛੋ...',
  'ml': 'വിളകൾ, വിലകൾ എന്നിവ ചോദിക്കുക...'
};

const TITLES = {
  'mr': '🤖 AI सहाय्यक',
  'hi': '🤖 AI सहायक',
  'en': '🤖 AI Assistant',
  'gu': '🤖 AI સહાયક',
  'ta': '🤖 AI உதவியாளர்',
  'te': '🤖 AI సహాయకుడు',
  'kn': '🤖 AI ಸಹಾಯಕ',
  'bn': '🤖 AI সহকারী',
  'pa': '🤖 AI ਸਹਾਇਕ',
  'ml': '🤖 AI സഹായി'
};

const TOGGLE_LABELS = {
  'mr': 'AI सहाय्यक',
  'hi': 'AI सहायक',
  'en': 'Ask AI Assistant',
  'gu': 'AI સહાયક',
  'ta': 'AI உதவியாளர்',
  'te': 'AI సహాయకుడు',
  'kn': 'AI ಸಹಾಯಕ',
  'bn': 'AI সহকারী',
  'pa': 'AI ਸਹਾਇਕ',
  'ml': 'AI സഹായി'
};

const LISTENING_LABELS = {
  'mr': 'ऐकत आहे... आता बोला',
  'hi': 'सुन रहे हैं... अब बोलिए',
  'en': 'Listening... Speak now',
  'gu': 'સાંભળી રહ્યા છીએ... હવે બોલો',
  'ta': 'கேட்கிறது... இப்போது பேசுங்கள்',
  'te': 'వింటున్నాము... ఇప్పుడు మాట్లాడండి',
  'kn': 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇವೆ... ಈಗ ಮಾತನಾಡಿ',
  'bn': 'শুনছি... এখন বলুন',
  'pa': 'ਸੁਣ ਰਹੇ ਹਾਂ... ਹੁਣ ਬੋਲੋ',
  'ml': 'കേൾക്കുന്നു... സംസാരിക്കൂ'
};

const DONE_LABELS = {
  'mr': 'पूर्ण ✓',
  'hi': 'हो गया ✓',
  'en': 'Done ✓',
  'gu': 'પૂર્ણ ✓',
  'ta': 'முடிந்தது ✓',
  'te': 'పూర్తయింది ✓',
  'kn': 'ಮುಗಿದಿದೆ ✓',
  'bn': 'সম্পন্ন ✓',
  'pa': 'ਹੋ ਗਿਆ ✓',
  'ml': 'കഴിഞ്ഞു ✓'
};

const getInitialLangCode = () => {
  try {
    return localStorage.getItem('krushibazaar_lang') || 
      (document.cookie.match(/googtrans=\/[^/]+\/([a-z]{2})/)?.[1]) || 'en';
  } catch (e) {
    return 'en';
  }
};

export default function AIChatbot({ externalPrompt, externalOpenState, onCloseExternal }) {
  const [isOpen, setIsOpen] = useState(false);
  const [langCode, setLangCode] = useState(getInitialLangCode());
  const [activeSpeechLang, setActiveSpeechLang] = useState(LANG_MAP[getInitialLangCode()] || 'en-IN');
  const [messages, setMessages] = useState([
    { sender: 'ai', text: GREETINGS[getInitialLangCode()] || GREETINGS['en'] }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [micError, setMicError] = useState('');
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const latestAiMessageRef = useRef(null);
  const textareaRef = useRef(null);
  const recognitionRef = useRef(null);
  const baseInputRef = useRef('');

  // Dynamically synchronize when language changes in navbar LanguageSwitcher
  useEffect(() => {
    const handleLangChange = (e) => {
      const newLang = e?.detail || localStorage.getItem('krushibazaar_lang') || 'en';
      setLangCode(newLang);
      const newSpeechLang = LANG_MAP[newLang] || 'en-IN';
      setActiveSpeechLang(newSpeechLang);

      // If only greeting message is in chat, update to greeting of new language
      setMessages(prev => {
        if (prev.length === 1 && prev[0].sender === 'ai') {
          return [{ sender: 'ai', text: GREETINGS[newLang] || GREETINGS['en'] }];
        }
        return prev;
      });

      // If speech recognition is actively listening, smoothly switch language
      if (isListening && recognitionRef.current) {
        stopListening();
        setTimeout(() => startListening(newSpeechLang), 200);
      }
    };

    window.addEventListener('app_language_changed', handleLangChange);
    window.addEventListener('storage', handleLangChange);

    return () => {
      window.removeEventListener('app_language_changed', handleLangChange);
      window.removeEventListener('storage', handleLangChange);
    };
  }, [isListening]);


  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToTopAnswer = () => {
    if (latestAiMessageRef.current) {
      latestAiMessageRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (messagesContainerRef.current) {
      const aiWrappers = messagesContainerRef.current.querySelectorAll('.message-wrapper.ai');
      const lastAi = aiWrappers[aiWrappers.length - 1];
      if (lastAi) {
        lastAi.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleSpeakToggle = (text, idx) => {
    if (!('speechSynthesis' in window)) return;
    
    // If clicking the same message that is currently speaking, stop it
    if (speakingIndex === idx) {
      window.speechSynthesis.cancel();
      setSpeakingIndex(null);
      return;
    }

    // Otherwise, stop anything currently playing and start this new message
    window.speechSynthesis.cancel();
    setSpeakingIndex(idx);

    // Strip basic markdown formatting before speaking
    const cleanText = text.replace(/[*_#`~]/g, '');

    const targetLang = activeSpeechLang || LANG_MAP[langCode] || 'en-IN';
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = targetLang;
    
    // Explicitly find and set the voice
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      let selectedVoice = voices.find(v => v.lang === targetLang || v.lang === targetLang.replace('-', '_'));
      
      if (!selectedVoice) {
        const code = targetLang.split('-')[0];
        selectedVoice = voices.find(v => v.lang.toLowerCase().startsWith(code));
      }
      
      // Fallback for Marathi to Hindi voice if Marathi voice is not installed on OS
      if (!selectedVoice && targetLang.startsWith('mr')) {
        selectedVoice = voices.find(v => v.lang.toLowerCase().startsWith('hi'));
      }
      
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
    }

    utterance.rate = 0.9; // Slightly slower for better comprehension
    
    utterance.onend = () => setSpeakingIndex(null);
    utterance.onerror = () => setSpeakingIndex(null);

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    if (messages.length <= 1) return;

    const lastMsg = messages[messages.length - 1];
    if (lastMsg?.sender === 'ai') {
      // When AI gives an answer, scroll to the top of the answer so user reads from the beginning
      const timer = setTimeout(() => {
        scrollToTopAnswer();
      }, 100);
      const timerFallback = setTimeout(() => {
        scrollToTopAnswer();
      }, 250);
      return () => {
        clearTimeout(timer);
        clearTimeout(timerFallback);
      };
    } else {
      // When user asks question, scroll to bottom to show user's message and typing indicator
      const timer = setTimeout(() => {
        scrollToBottom();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [messages]);

  useEffect(() => {
    if (isLoading) {
      scrollToBottom();
    }
  }, [isLoading]);

  useEffect(() => {
    // Pre-load voices for TTS
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }

    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Real-time ChatGPT / Gemini voice dictation controller
  const startListening = (langOverride) => {
    setMicError('');
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMicError('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    // Abort existing instance cleanly
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) {}
    }

    const langToUse = langOverride || activeSpeechLang || LANG_MAP[langCode] || 'en-IN';
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true; // Real-time word streaming
    recognition.lang = langToUse;

    baseInputRef.current = input ? input.trim() + ' ' : '';
    let finalChunk = '';

    recognition.onstart = () => {
      setIsListening(true);
      setMicError('');
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const item = event.results[i];
        if (item.isFinal) {
          finalChunk += item[0].transcript + ' ';
        } else {
          interim += item[0].transcript;
        }
      }
      const combined = (baseInputRef.current + finalChunk + interim).trimStart();
      if (combined) {
        setInput(combined);
      }
    };

    recognition.onerror = (event) => {
      console.warn('Speech recognition status:', event.error);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicError('Microphone blocked. Please allow mic permissions in your browser address bar.');
        setIsListening(false);
      } else if (event.error === 'network') {
        setMicError('Network issue with speech service. Check internet connection.');
        setIsListening(false);
      } else if (event.error !== 'no-speech') {
        setIsListening(false);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (err) {
      console.error('Failed to start speech recognition:', err);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    setIsListening(false);
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result); // Base64 string
      };
      reader.readAsDataURL(file);
    }
  };


  useEffect(() => {
    if (externalOpenState !== undefined) {
      setIsOpen(externalOpenState);
    }
  }, [externalOpenState]);

  useEffect(() => {
    if (externalPrompt) {
      setInput(externalPrompt);
    }
  }, [externalPrompt]);

  const handleClose = () => {
    if (isListening) stopListening();
    setIsOpen(false);
    if (onCloseExternal) onCloseExternal();
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (isListening) stopListening();
    if (!input.trim() && !selectedImage) return;

    const userMessage = input.trim();
    setMessages(prev => [...prev, { sender: 'user', text: userMessage, image: selectedImage }]);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = '40px';
    }
    const imageToSend = selectedImage;
    setSelectedImage(null);
    setIsLoading(true);

    try {
      const userStr = localStorage.getItem('krushibazaar_user') || localStorage.getItem('userInfo');
      let token = null;
      try {
        if (userStr) {
          const parsed = JSON.parse(userStr);
          token = parsed.token || parsed.accessToken || null;
        }
      } catch (e) {}
      
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/ai/chat`, {
        history: messages,
        message: userMessage,
        image: imageToSend,
        language: activeSpeechLang || LANG_MAP[langCode] || 'en-IN'
      }, config);

      if (data && data.reply) {
        setMessages(prev => [...prev, { sender: 'ai', text: data.reply }]);
      } else {
        throw new Error('Empty reply received');
      }
    } catch (error) {
      console.error('AI Chat Error:', error);
      const friendlyFallbacks = {
        'mr': '🙏 नमस्कार! सध्या AI सर्व्हरशी संपर्क होण्यात अडचण येत आहे. कृपया थोड्या वेळाने पुन्हा विचारा किंवा थेट बाजारभाव टॅब तपासा.',
        'hi': '🙏 नमस्ते! वर्तमान में AI सेवा से जुड़ने में समस्या आ रही है। कृपया कुछ देर बाद पुनः प्रयास करें या मंडी भाव टैब देखें।',
        'en': '🙏 Namaste! Having trouble connecting to the AI assistant right now. Please try asking again in a moment, or check the Market Prices tab for live APMC rates.'
      };
      const serverMsg = error.response?.data?.reply || error.response?.data?.message;
      const isGenericInternal = !serverMsg || serverMsg.includes('Something went wrong') || serverMsg.includes('Internal server error');
      const cleanMsg = isGenericInternal ? (friendlyFallbacks[langCode] || friendlyFallbacks['en']) : serverMsg;
      setMessages(prev => [...prev, { sender: 'ai', text: cleanMsg }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-resize textarea as text grows (like modern AI assistants)
  useEffect(() => {
    if (textareaRef.current) {
      if (!input) {
        textareaRef.current.style.height = '40px';
        return;
      }
      textareaRef.current.style.height = 'auto';
      const scrollH = textareaRef.current.scrollHeight;
      // Clamp between 40px (single line) and 125px (expanded view)
      const targetH = Math.min(Math.max(scrollH, 40), 125);
      textareaRef.current.style.height = `${targetH}px`;
    }
  }, [input]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  const chatbotElement = (
    <div className={`ai-chatbot-container ${isOpen ? 'open' : ''}`}>
      {!isOpen && (
        <button className="chatbot-toggle-btn" onClick={() => setIsOpen(true)}>
          <span className="ai-icon">🤖</span>
          <span className="ai-text">{TOGGLE_LABELS[langCode] || TOGGLE_LABELS['en']}</span>
        </button>
      )}

      {isOpen && (
        <div className="chatbot-window">
          <div className="chatbot-header">
            <h3>{TITLES[langCode] || TITLES['en']}</h3>
            <button className="close-btn" onClick={handleClose}>×</button>
          </div>
          
          <div className="chatbot-messages notranslate" ref={messagesContainerRef}>
            {messages.map((msg, idx) => {
              const isLatestAi = msg.sender === 'ai' && idx === messages.length - 1;
              return (
                <div 
                  key={idx} 
                  ref={isLatestAi ? latestAiMessageRef : null}
                  className={`message-wrapper ${msg.sender}`}
                >
                  <div className={`message-bubble ${msg.sender}`}>
                  {msg.image && <img src={msg.image} alt="User Upload" style={{ maxWidth: '100%', borderRadius: '8px', marginBottom: '8px' }} />}
                  <div className="markdown-content">
                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                  </div>
                  
                  {msg.sender === 'ai' && !msg.text.includes('experiencing high demand') && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                      <button 
                        onClick={(e) => {
                          const contentNode = e.currentTarget.closest('.message-bubble').querySelector('.markdown-content');
                          handleSpeakToggle(contentNode ? contentNode.innerText : msg.text, idx);
                        }} 
                        style={{ 
                          background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem', 
                          padding: '2px', display: 'flex', alignItems: 'center', gap: '4px', 
                          color: speakingIndex === idx ? '#ef4444' : '#555',
                          opacity: speakingIndex === idx ? 1 : 0.6
                        }}
                        title={speakingIndex === idx ? "Stop reading" : "Read aloud"}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
            {isLoading && (
              <div className="message-wrapper ai">
                <div className="message-bubble ai typing">
                  <span className="dot"></span>
                  <span className="dot"></span>
                  <span className="dot"></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="chatbot-input" onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {/* Real-time Voice Waveform Banner (ChatGPT / Gemini style) */}
            {isListening && (
              <div className="voice-banner">
                <div className="voice-status-wrap">
                  <div className="voice-waveform">
                    <span className="wave-bar"></span>
                    <span className="wave-bar"></span>
                    <span className="wave-bar"></span>
                    <span className="wave-bar"></span>
                    <span className="wave-bar"></span>
                  </div>
                  <span className="voice-text">
                    🎙️ {LISTENING_LABELS[langCode] || 'Listening... Speak now'}
                  </span>
                </div>
                <button 
                  type="button" 
                  className="voice-stop-btn" 
                  onClick={stopListening}
                >
                  {DONE_LABELS[langCode] || 'Done ✓'}
                </button>
              </div>
            )}

            {/* Microphone Error Notification */}
            {micError && (
              <div className="mic-error-toast">
                <span>⚠️ {micError}</span>
                <button type="button" onClick={() => setMicError('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#991b1b', fontWeight: 'bold' }}>✕</button>
              </div>
            )}

            {selectedImage && (
              <div style={{ position: 'relative', padding: '0 4px' }}>
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  <img src={selectedImage} alt="Preview" style={{ height: '60px', width: '60px', borderRadius: '8px', objectFit: 'cover' }} />
                  <button type="button" onClick={() => setSelectedImage(null)} style={{ position: 'absolute', top: '-6px', right: '-6px', background: '#374151', color: 'white', borderRadius: '50%', border: '2px solid white', width: '20px', height: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', padding: 0, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', lineHeight: 1 }}>✕</button>
                </div>
              </div>
            )}
            <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-end', width: '100%' }}>
              <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', color: '#6b7280', margin: 0, padding: '8px 2px', flexShrink: 0 }} title="Upload Image (e.g., Crop Disease)">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageChange} />
              </label>
              
              <button 
                type="button" 
                onClick={toggleListening} 
                className={`mic-btn ${isListening ? 'listening' : ''}`} 
                title={isListening ? "Stop listening" : "Click to speak (Voice mode like ChatGPT/Gemini)"}
                style={{ flexShrink: 0, marginBottom: '2px' }}
              >
                {isListening ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="6" width="12" height="12" rx="2" ry="2"></rect>
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                    <line x1="12" x2="12" y1="19" y2="22"></line>
                  </svg>
                )}
              </button>

              <textarea 
                ref={textareaRef}
                rows={1}
                placeholder={isListening ? (LISTENING_LABELS[langCode] || 'Listening... Speak now') : (PLACEHOLDERS[langCode] || PLACEHOLDERS['en'])}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                style={{ 
                  flex: 1, 
                  minWidth: 0, 
                  height: '40px',
                  minHeight: '40px',
                  padding: '8px 14px', 
                  border: isListening ? '1.5px solid #ef4444' : '1px solid #ddd', 
                  borderRadius: '20px', 
                  outline: 'none',
                  fontSize: '0.92rem',
                  lineHeight: '1.4',
                  resize: 'none',
                  maxHeight: '125px',
                  overflowY: 'auto',
                  fontFamily: 'inherit',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s ease, height 0.1s ease'
                }}
              />
              <button type="submit" className="send-btn" disabled={(!input.trim() && !selectedImage) || isLoading} style={{ width: '40px', height: '40px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', flexShrink: 0 }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(chatbotElement, document.body) : chatbotElement;
}
