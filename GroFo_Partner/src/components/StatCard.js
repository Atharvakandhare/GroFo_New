import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography } from '../theme/colors';
import { Ionicons } from '@expo/vector-icons';

import { LinearGradient } from 'expo-linear-gradient';

const StatCard = ({ title, value, icon, color }) => {
  return (
    <View style={styles.card}>
      <LinearGradient
        colors={[Colors.white, '#FDFDFD']}
        style={styles.gradient}
      >
        <View style={[styles.iconBox, { backgroundColor: color + '12' }]}>
          <Ionicons name={icon} size={22} color={color} />
        </View>
        <View style={styles.info}>
          <Text style={styles.label}>{title}</Text>
          <Text style={styles.value}>{value}</Text>
        </View>
        <View style={[styles.glow, { backgroundColor: color }]} />
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: 24,
    width: '47%',
    marginBottom: 16,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.01)',
  },
  gradient: {
    padding: 18,
    width: '100%',
    minHeight: 120,
    justifyContent: 'space-between',
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    marginTop: 12,
  },
  label: {
    fontSize: 12,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.textLighter,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  value: {
    fontSize: 24,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
  },
  glow: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 4,
    opacity: 0.8,
  },
});

export default StatCard;
