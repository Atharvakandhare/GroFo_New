import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Colors } from '../theme/colors';

const FrostedCard = ({ children, style, intensity = 0.8 }) => {
  return (
    <View style={[styles.card, { backgroundColor: `rgba(255, 255, 255, ${intensity})` }, style]}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.05,
        shadowRadius: 15,
      },
      android: {
        elevation: 4,
      },
    }),
  },
});

export default FrostedCard;
