import { createContext, useContext, useState, useCallback, useEffect } from 'react';

const AuthContext = createContext(null);

import axios from 'axios';
import { io } from 'socket.io-client';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth`;
const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000');

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('krushibazaar_user');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.role === 'admin' && !parsed.name) {
        parsed.name = 'Admin';
      }
      return parsed;
    }
    return null;
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [globalSocket, setGlobalSocket] = useState(null);

  // Global Socket Connection
  useEffect(() => {
    if (user) {
      const socketInstance = io(SOCKET_URL, {
        auth: { token: user.token },
      });
      socketInstance.emit('setup');
      
      // Listen for global incoming messages to trigger notifications and delivery receipts
      socketInstance.on('message received', (newMessageReceived) => {
        // Send a delivered signal to the server since it reached the client
        socketInstance.emit('message delivered', { 
          messageId: newMessageReceived._id, 
          senderId: newMessageReceived.senderId 
        });
        
      });

      setGlobalSocket(socketInstance);

      return () => {
        socketInstance.disconnect();
      };
    } else {
      if (globalSocket) {
        globalSocket.disconnect();
        setGlobalSocket(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  // Configure axios to send token if it exists
  if (user?.token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${user.token}`;
  } else {
    delete axios.defaults.headers.common['Authorization'];
  }

  // Setup axios interceptor to gracefully handle 401 unauthorized errors (e.g. token expired)
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token is invalid or expired
          console.error("Token invalid or expired. Logging out.");
          setUser(null);
          localStorage.removeItem('krushibazaar_user');
          delete axios.defaults.headers.common['Authorization'];
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(interceptor);
    };
  }, []);

  const login = useCallback(async (loginId, password) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post(`${API_URL}/login`, { loginId, password });
      setUser(response.data);
      localStorage.setItem('krushibazaar_user', JSON.stringify(response.data));
      return { success: true, user: response.data };
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
      return { success: false, error: err.response?.data?.message || 'Login failed' };
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (userData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post(`${API_URL}/register`, userData);
      setUser(response.data);
      localStorage.setItem('krushibazaar_user', JSON.stringify(response.data));
      return { success: true };
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
      return { success: false, error: err.response?.data?.message || 'Registration failed' };
    } finally {
      setLoading(false);
    }
  }, []);

  const updateUser = useCallback((newUserData) => {
    setUser((prev) => {
      const updated = { ...prev, ...newUserData };
      localStorage.setItem('krushibazaar_user', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('krushibazaar_user');
    delete axios.defaults.headers.common['Authorization'];
  }, []);

  const sendOtp = useCallback(async (email) => {
    setLoading(true);
    try {
      await axios.post(`${API_URL}/send-otp`, { email });
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.message || 'Failed to send OTP' };
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyOtp = useCallback(async (email, otp) => {
    setLoading(true);
    try {
      await axios.post(`${API_URL}/verify-otp`, { email, otp });
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.message || 'Invalid OTP' };
    } finally {
      setLoading(false);
    }
  }, []);

  const resendOtp = useCallback(async (email) => {
    setLoading(true);
    try {
      await axios.post(`${API_URL}/resend-otp`, { email });
      return { success: true };
    } catch (err) {
      const data = err.response?.data;
      return {
        success: false,
        error: data?.message || 'Failed to resend OTP',
        waitTime: data?.waitTime || 0,
      };
    } finally {
      setLoading(false);
    }
  }, []);

  const value = {
    user,
    isAuthenticated: !!user,
    isFarmer: user?.role === 'farmer',
    isBuyer: user?.role === 'buyer',
    login,
    register,
    sendOtp,
    resendOtp,
    verifyOtp,
    logout,
    updateUser,
    loading,
    error,
    socket: globalSocket
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

export default AuthContext;
