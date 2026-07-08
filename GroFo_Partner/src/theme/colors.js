export const Colors = {
  // Brand Colors
  primary: '#FF5101', // Electric Orange
  primaryLight: '#FFF5F2',
  primaryDark: '#E64400',
  secondary: '#111827', // Deep Charcoal for text
  
  // Natural Palette (Farmer)
  success: '#10B981', // Emerald Forest
  successLight: '#ECFDF5',
  successDark: '#059669',
  
  // Farmer Specific Theme
  farmer: {
    primary: '#2D6A4F', // Deep Forest Green
    secondary: '#52B788', // Sage Green
    accent: '#95D5B2', // Mint
    background: '#F0F7F4', // Soft Mint White
    text: '#1B4332', // Darkest Green for text
    leaf: '#40916C',
    earth: '#764134', // Brown for earthy feel
    gold: '#FFB703', // For premium/harvest feel
  },

  // Restaurant Specific Theme
  restaurant: {
    primary: '#E11D48', // Rose Crimson
    secondary: '#FBBF24', // Amber Gold
    accent: '#FDA4AF', // Soft Rose
    background: '#FFFBFB', // Warm Cream White
    text: '#4C0519', // Deep Wine for text
    chef: '#334155', // Slate for uniform/pro feel
    spice: '#EA580C', // Saffron/Orange
  },

  // UI Surfaces
  background: '#F9FAFB', // Soft Pearl
  white: '#FFFFFF',
  card: '#FFFFFF',
  
  // Neutral Tones
  text: '#111827', // Obsidian black for primary text
  textLight: '#4B5563', // Slate gray for secondary text
  textLighter: '#9CA3AF',
  border: '#F3F4F6',
  gray: '#6B7280',
  grayLight: '#E5E7EB',
  
  // Functional Colors
  error: '#EF4444',
  warning: '#F59E0B',
  info: '#3B82F6',

  // Special Effects
  glassWhite: 'rgba(255, 255, 255, 0.8)',
  orangeGlow: 'rgba(255, 81, 1, 0.15)',
  emeraldGlow: 'rgba(16, 185, 129, 0.15)',
  restaurantGlow: 'rgba(225, 29, 72, 0.1)',
  shadowColor: '#000000',
};

export const Typography = {
  fontFamily: {
    regular: 'Outfit_400Regular',
    medium: 'Outfit_500Medium',
    bold: 'Outfit_700Bold',
  },
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  }
};
