import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../api/apiClient';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [userToken, setUserToken] = useState(null);
  const [user, setUser] = useState(null);

  const fetchStoreInfo = async (token) => {
    try {
      const response = await apiClient.post('/api/grocery/stores/me/store', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data.success ? response.data.store : null;
    } catch (error) {
      return null;
    }
  };

  const login = async (email, password) => {
    try {
      const response = await apiClient.post('/api/common/auth/login', { email, password });
      const { token, user: userData } = response.data;
      
      if (!['ADMIN', 'OWNER', 'FARMER'].includes(userData.role)) {
        throw new Error('This app is only for Partners and Admins.');
      }

      // Fetch store info if partner
      let store = null;
      if (userData.role === 'OWNER' || userData.role === 'FARMER') {
        store = await fetchStoreInfo(token);
      }

      const finalUser = { ...userData, store };

      await AsyncStorage.setItem('userToken', token);
      await AsyncStorage.setItem('userData', JSON.stringify(finalUser));
      
      setUserToken(token);
      setUser(finalUser);
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || error.message || 'Login failed' 
      };
    }
  };

  const register = async (userData) => {
    try {
      const response = await apiClient.post('/api/common/auth/register', userData);
      const { token, user: registeredUser } = response.data;

      // New users won't have a store yet
      const finalUser = { ...registeredUser, store: null };

      await AsyncStorage.setItem('userToken', token);
      await AsyncStorage.setItem('userData', JSON.stringify(finalUser));
      
      setUserToken(token);
      setUser(finalUser);
      return { success: true, user: finalUser };
    } catch (error) {
      console.error('Registration error:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || error.message || 'Registration failed' 
      };
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('userToken');
      await AsyncStorage.removeItem('userData');
      setUserToken(null);
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const isLoggedIn = async () => {
    try {
      setIsLoading(true);
      const token = await AsyncStorage.getItem('userToken');
      const userData = await AsyncStorage.getItem('userData');
      
      if (token && userData) {
        const parsedUser = JSON.parse(userData);
        // Refresh store info to be safe
        let store = parsedUser.store;
        if (parsedUser.role === 'OWNER' || parsedUser.role === 'FARMER') {
           store = await fetchStoreInfo(token);
        }
        
        const finalUser = { ...parsedUser, store };
        setUserToken(token);
        setUser(finalUser);
      }
    } catch (error) {
      console.error('isLoggedIn error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    isLoggedIn();
  }, []);

  const refreshUser = async () => {
    if (userToken) {
      const store = await fetchStoreInfo(userToken);
      const updatedUser = { ...user, store };
      setUser(updatedUser);
      await AsyncStorage.setItem('userData', JSON.stringify(updatedUser));
    }
  };

  return (
    <AuthContext.Provider value={{ login, register, logout, refreshUser, isLoading, userToken, user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
