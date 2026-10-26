import React, { useState, useEffect } from 'react';
import './LanguageSwitcher.css';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी (Hindi)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)' },
  { code: 'ml', label: 'മലയാളം (Malayalam)' }
];

export default function LanguageSwitcher() {
  const [currentLang, setCurrentLang] = useState('en');

  // Load saved language on mount
  useEffect(() => {
    const saved = localStorage.getItem('krushibazaar_lang') || 'en';
    setCurrentLang(saved);
    window.dispatchEvent(new CustomEvent('app_language_changed', { detail: saved }));
    if (saved !== 'en') {
      setTimeout(() => triggerGoogleTranslate(saved), 1000);
    }
  }, []);

  const triggerGoogleTranslate = (langCode) => {
    try {
      const selectElement = document.querySelector('.goog-te-combo');
      if (selectElement) {
        selectElement.value = langCode;
        selectElement.dispatchEvent(new Event('change'));
      }
    } catch (err) {
      console.error('Google Translate failed to trigger', err);
    }
  };

  const handleChange = (e) => {
    const lang = e.target.value;
    setCurrentLang(lang);
    localStorage.setItem('krushibazaar_lang', lang);
    triggerGoogleTranslate(lang);
    window.dispatchEvent(new CustomEvent('app_language_changed', { detail: lang }));
  };

  return (
    <div className="language-switcher notranslate" translate="no">
      <span className="lang-icon">🌐</span>
      <select value={currentLang} onChange={handleChange} className="lang-select">
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.label}
          </option>
        ))}
      </select>
    </div>
  );
}
