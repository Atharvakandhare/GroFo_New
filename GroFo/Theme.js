/**
 * GroFo Design Tokens
 * Share this file with your colleague to maintain visual consistency.
 */

export const THEMES = {
    FOOD: {
        primary: '#FF5722',
        primaryLight: '#FFB74D',
        gradient: ['#FFB74D', '#FF5722'],
        secondary: '#F44336',
    },
    GROCERY: {
        primary: '#FF5722',
        primaryLight: '#FFB74D',
        gradient: ['#FFB74D', '#FF5722'],
        secondary: '#F44336',
    },
    FARMDIRECT: {
        primary: '#1B3A20',             // Deep Forest Green (Professional)
        primaryLight: '#FCF9F2',        // Champagne Cream (Premium Header)
        gradient: ['#FCF9F2', '#F3F0E9'], // Clean Neutral Gradient
        secondary: '#A5A58D',           // Muted Sage
        accent: '#BF9B30',              // Muted Gold (Harvest)
        neonGreen: '#388E3C',           // Muted version of neon for indicators
        glassyWhite: 'rgba(255, 255, 255, 0.8)',
        glassyBorder: 'rgba(27, 58, 32, 0.15)',
        textDark: '#263238',            // Deep Slate for text
    }
};

export const COLORS = {
    ...THEMES.FOOD, // Default to Food theme
    success: '#4CAF50',
    error: '#F44336',
    white: '#FFFFFF',
    background: '#F8F9FA',
    text: {
        dark: '#111111',
        standard: '#333333',
        medium: '#666666',
        light: '#888888',
        muted: '#AAAAAA'
    },
    divider: '#EEEEEE',
    border: '#F0F0F0'
};

export const TYPOGRAPHY = {
    hero: { fontSize: 24, fontWeight: '900' },
    title: { fontSize: 18, fontWeight: 'bold' },
    body: { fontSize: 15, fontWeight: '500' },
    caption: { fontSize: 12, color: '#888' }
};

export const SHADOWS = {
    standard: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
    },
    heavy: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 8,
    },
    premium: {
        shadowColor: "#2E7D32",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 12,
    }
};

export const SPACING = {
    cardPadding: 20,
    sectionMargin: 25,
    borderRadius: {
        card: 20,
        button: 16,
        pill: 30,
        image: 12
    }
};
