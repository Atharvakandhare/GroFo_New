import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// In Expo, 10.0.2.2 is the localhost address for Android emulators
const BASE_URL = 'http://10.0.2.2:5000';

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add the auth token
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error fetching token from storage', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for handling common errors
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized (e.g., token expired)
      await AsyncStorage.removeItem('userToken');
      // Potential redirect to login if necessary
    }
    return Promise.reject(error);
  }
);

export default apiClient;
