import { Platform } from 'react-native';

const BASE_URL = 'http://10.0.2.2:5000';

/**
 * Ensures an image URL is accessible from the current environment.
 * Particularly important for Android emulators accessing localhost.
 */
export const getImageUrl = (url) => {
  if (!url) return 'https://via.placeholder.com/150?text=No+Image';
  
  // If it's already a full URL but contains localhost
  if (Platform.OS === 'android' && url.includes('localhost')) {
    return url.replace('localhost', '10.0.2.2');
  }
  
  // If it's a relative path
  if (!url.startsWith('http')) {
    return `${BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
  }
  
  return url;
};
