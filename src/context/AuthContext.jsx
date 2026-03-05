import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';
import { apiEndpoints } from '../config/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (storedUser && token) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      const response = await api.post(apiEndpoints.auth.login, { email, password });
      // Backend returns 'accessToken', but we store it as 'token' for consistency
      const { user: userData, accessToken, token } = response.data;
      const authToken = accessToken || token; // Support both field names
      
      if (!authToken) {
        toast.error('No token received from server');
        return { success: false, error: 'No token received from server' };
      }
      
      localStorage.setItem('token', authToken);
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      
      toast.success('Login successful!');
      return { success: true };
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Invalid email or password';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  const logout = async () => {
    try {
      await api.post(apiEndpoints.auth.logout);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
      toast.success('Logged out successfully');
    }
  };

  const forgotPassword = async (email) => {
    try {
      await api.post(apiEndpoints.auth.forgotPassword, { email });
      toast.success('Check your email for a password reset link. If you don\'t see it, check your spam folder.');
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Failed to send reset email' };
    }
  };

  const role = user?.role?.toLowerCase?.() ?? '';
  const isAdminRole = role === 'admin';
  const isEditorRole = role === 'editor';

  const value = {
    user,
    loading,
    login,
    logout,
    forgotPassword,
    isAuthenticated: !!user,
    isAdmin: isAdminRole || isEditorRole,
    isAdminRole,
    isEditorRole,
    role,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
