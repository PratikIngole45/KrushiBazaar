import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import './Toast.css';

export default function Toast({ message, type = 'success', onClose, duration = 3000 }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (message) {
      setIsVisible(true);
      const timer = setTimeout(() => {
        setIsVisible(false);
        setTimeout(onClose, 300); // Wait for exit animation
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [message, duration, onClose]);

  if (!message) return null;

  const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ';

  return createPortal(
    <div className={`toast-container ${isVisible ? 'toast-enter' : 'toast-exit'}`}>
      <div className={`toast-content toast-${type}`}>
        <div className="toast-icon">{icon}</div>
        <div className="toast-message">{message}</div>
      </div>
    </div>,
    document.body
  );
}
