import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import './AIChatbot.css';

export default function AIChatbot({ externalPrompt, externalOpenState, onCloseExternal }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { sender: 'ai', text: 'Hello! I am KrushiMitra AI. How can I help you with your farming or pricing today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  const getSpeechLang = () => {
    try {
      // Matches /en/mr or /auto/hi etc.
      const match = document.cookie.match(/googtrans=\/[^/]+\/([a-z]{2})/);
      if (match && match[1]) {
        const langMap = {
          'hi': 'hi-IN', 'mr': 'mr-IN', 'ta': 'ta-IN', 'te': 'te-IN',
          'kn': 'kn-IN', 'gu': 'gu-IN', 'bn': 'bn-IN', 'pa': 'pa-IN',
          'ml': 'ml-IN', 'en': 'en-IN'
        };
        return langMap[match[1]] || 'en-IN';
      }
    } catch (e) {
      console.error('Error reading translation cookie', e);
    }
    return 'en-IN';
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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

    const targetLang = getSpeechLang();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = targetLang;
    
    // Explicitly find and set the voice, otherwise some browsers fail to switch languages
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      // 1. Try exact match (e.g. 'mr-IN')
      let selectedVoice = voices.find(v => v.lang === targetLang || v.lang === targetLang.replace('-', '_'));
      
      // 2. Try language code match (e.g. 'mr')
      if (!selectedVoice) {
        const langCode = targetLang.split('-')[0];
        selectedVoice = voices.find(v => v.lang.startsWith(langCode));
      }
      
      // 3. Fallback to Hindi for Devangari scripts if specific language voice is missing on OS
      if (!selectedVoice && targetLang.endsWith('-IN')) {
        selectedVoice = voices.find(v => v.lang.startsWith('hi'));
      }
      
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
    }

    utterance.rate = 0.9; // Slightly slower for better comprehension
    
    // Reset state when finished or errored
    utterance.onend = () => setSpeakingIndex(null);
    utterance.onerror = () => setSpeakingIndex(null);

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Pre-load voices for TTS
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, []);

  useEffect(() => {
    // Setup Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true; // Stay on until manually stopped
      recognition.interimResults = false;
      recognition.lang = getSpeechLang();

      recognition.onresult = (event) => {
        // Get the latest transcript segment
        const latestResult = event.results[event.results.length - 1];
        const transcript = latestResult[0].transcript;
        setInput((prev) => prev + (prev ? ' ' : '') + transcript);
        // Do NOT set isListening to false here, so it keeps listening!
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };
      
      recognitionRef.current = recognition;
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        if (recognitionRef.current) {
          recognitionRef.current.lang = getSpeechLang(); // Dynamically update lang based on current translation
          recognitionRef.current.start();
          setIsListening(true);
        }
      } catch (err) {
        console.error("Failed to start listening:", err);
      }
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
    setIsOpen(false);
    if (onCloseExternal) onCloseExternal();
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() && !selectedImage) return;

    const userMessage = input.trim();
    setMessages(prev => [...prev, { sender: 'user', text: userMessage, image: selectedImage }]);
    setInput('');
    const imageToSend = selectedImage;
    setSelectedImage(null);
    setIsLoading(true);

    try {
      const userStr = localStorage.getItem('krushibazaar_user');
      const token = userStr ? JSON.parse(userStr).token : null;
      
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/ai/chat`, {
        history: messages,
        message: userMessage,
        image: imageToSend,
        language: getSpeechLang()
      }, config);

      setMessages(prev => [...prev, { sender: 'ai', text: data.reply }]);
    } catch (error) {
      console.error(error);
      const errorMsg = error.response?.data?.message || "Sorry, I am having trouble connecting right now.";
      setMessages(prev => [...prev, { sender: 'ai', text: errorMsg }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`ai-chatbot-container ${isOpen ? 'open' : ''}`}>
      {!isOpen && (
        <button className="chatbot-toggle-btn" onClick={() => setIsOpen(true)}>
          <span className="ai-icon">🤖</span>
          <span className="ai-text">Ask KrushiMitra AI</span>
        </button>
      )}

      {isOpen && (
        <div className="chatbot-window">
          <div className="chatbot-header">
            <h3>🤖 KrushiMitra AI</h3>
            <button className="close-btn" onClick={handleClose}>×</button>
          </div>
          
          <div className="chatbot-messages notranslate">
            {messages.map((msg, idx) => (
              <div key={idx} className={`message-wrapper ${msg.sender}`}>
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
            ))}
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

          <form className="chatbot-input" onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {selectedImage && (
              <div style={{ position: 'relative', padding: '0 4px' }}>
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  <img src={selectedImage} alt="Preview" style={{ height: '60px', width: '60px', borderRadius: '8px', objectFit: 'cover' }} />
                  <button type="button" onClick={() => setSelectedImage(null)} style={{ position: 'absolute', top: '-6px', right: '-6px', background: '#374151', color: 'white', borderRadius: '50%', border: '2px solid white', width: '20px', height: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', padding: 0, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', lineHeight: 1 }}>✕</button>
                </div>
              </div>
            )}
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center', width: '100%' }}>
              <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', color: '#6b7280', margin: 0, padding: '2px' }} title="Upload Image (e.g., Crop Disease)">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageChange} />
              </label>
              
              <button type="button" onClick={toggleListening} className={`mic-btn ${isListening ? 'listening' : ''}`} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: isListening ? '#ef4444' : '#6b7280', padding: '2px', display: 'flex', alignItems: 'center' }} title="Voice Typing">
                {isListening ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2" ry="2"></rect></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" x2="12" y1="19" y2="22"></line></svg>
                )}
              </button>

              <input 
                type="text" 
                placeholder="Ask about crops, pests..." 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                style={{ flex: 1, minWidth: 0, padding: '10px 14px', border: '1px solid #ddd', borderRadius: '20px', outline: 'none' }}
              />
              <button type="submit" className="send-btn" disabled={(!input.trim() && !selectedImage) || isLoading} style={{ width: '38px', height: '38px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', flexShrink: 0 }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
