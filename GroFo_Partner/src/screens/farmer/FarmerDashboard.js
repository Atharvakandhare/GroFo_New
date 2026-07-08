import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Dimensions,
  StatusBar,
  Platform
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography } from '../../theme/colors';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import FrostedCard from '../../components/FrostedCard';

const { width } = Dimensions.get('window');

import { LinearGradient } from 'expo-linear-gradient';

const FarmerDashboard = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalCrops: 0,
    activeOrders: 0,
    totalEarnings: 0,
    pendingVerifications: 0
  });

  const fetchFarmerData = async () => {
    try {
      // Since stats are not implemented in the backend, mock them locally
      const statsRes = {
        data: {
          success: true,
          stats: {
            totalCrops: 12,
            activeOrders: 4,
            totalEarnings: 8500.00,
            pendingVerifications: 2
          }
        }
      };

      if (statsRes.data.success) {
        setStats(statsRes.data.stats);
      }
    } catch (error) {
      console.error('Farmer Dashboard Fetch Error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchFarmerData();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchFarmerData();
  }, []);

  if (loading && !refreshing) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={Colors.farmer.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 30 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            colors={[Colors.white]} 
            tintColor={Colors.white} 
            progressBackgroundColor={Colors.farmer.primary}
          />
        }
      >
        <LinearGradient
          colors={[Colors.farmer.primary, '#1B4332']}
          style={[styles.premiumHeader, { paddingTop: insets.top + 10 }]}
        >
          <View style={styles.headerTop}>
            <View style={styles.profileInfo}>
              <View style={styles.avatarGlow}>
                <Ionicons name="leaf" size={24} color={Colors.white} />
              </View>
              <View style={styles.greetingBox}>
                <Text style={styles.greetingText}>Proud Farmer,</Text>
                <Text style={styles.nameText} numberOfLines={1}>{user?.name}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.glassBtn} onPress={logout}>
              <Ionicons name="log-out-outline" size={22} color={Colors.white} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <View style={styles.mainContent}>
          <View style={styles.statsGrid}>
            <StatCard 
              title="Total Earnings" 
              value={`₹${(stats.totalEarnings || 0).toLocaleString()}`} 
              icon="wallet" 
              color={Colors.farmer.primary} 
            />
            <StatCard 
              title="Active Orders" 
              value={stats.activeOrders.toString()} 
              icon="basket" 
              color={Colors.farmer.secondary} 
            />
            <StatCard 
              title="My Crops" 
              value={stats.totalCrops.toString()} 
              icon="leaf" 
              color={Colors.farmer.leaf} 
            />
            <StatCard 
              title="Verifications" 
              value={stats.pendingVerifications.toString()} 
              icon="shield-checkmark" 
              color={Colors.farmer.gold} 
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Farm Management</Text>
            <View style={styles.actionGrid}>
              <TouchableOpacity 
                style={styles.actionCard} 
                activeOpacity={0.8}
                onPress={() => navigation.navigate('AddProduct')}
              >
                <View style={[styles.actionIconBox, { backgroundColor: Colors.farmer.background }]}>
                  <Ionicons name="add" size={28} color={Colors.farmer.primary} />
                </View>
                <Text style={styles.actionLabel}>List Crop</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.actionCard} 
                activeOpacity={0.8}
                onPress={() => navigation.navigate('Crops')}
              >
                <View style={[styles.actionIconBox, { backgroundColor: '#EEF2FF' }]}>
                  <Ionicons name="grid" size={24} color="#4F46E5" />
                </View>
                <Text style={styles.actionLabel}>My Produce</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.actionCard} 
                activeOpacity={0.8}
                onPress={() => navigation.navigate('FarmerOrders')}
              >
                <View style={[styles.actionIconBox, { backgroundColor: '#FFF7ED' }]}>
                  <Ionicons name="calendar" size={24} color="#EA580C" />
                </View>
                <Text style={styles.actionLabel}>Sales Log</Text>
              </TouchableOpacity>
            </View>
          </View>

          <FrostedCard style={styles.tipCard} intensity={0.95}>
            <View style={styles.tipHeader}>
              <View style={styles.bulbIconBox}>
                <Ionicons name="bulb" size={18} color={Colors.farmer.gold} />
              </View>
              <Text style={styles.tipTitle}>Harvest Insight</Text>
            </View>
            <Text style={styles.tipText}>
              Keep your crop inventory updated to attract more buyers. Using field photos of your actual harvest increases trust and sales!
            </Text>
          </FrostedCard>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  premiumHeader: {
    paddingBottom: 45,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginTop: 10,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarGlow: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  avatarText: {
    fontSize: 22,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.white,
  },
  greetingBox: {
    marginLeft: 16,
  },
  greetingText: {
    fontSize: 13,
    fontFamily: Typography.fontFamily.medium,
    color: 'rgba(255,255,255,0.6)',
  },
  nameText: {
    fontSize: 20,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.white,
    marginTop: 2,
  },
  headerButtons: {
    flexDirection: 'row',
  },
  glassBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  mainContent: {
    paddingHorizontal: 24,
    marginTop: -25,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  section: {
    marginTop: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
    marginBottom: 18,
  },
  actionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionCard: {
    backgroundColor: Colors.white,
    flex: 1,
    paddingVertical: 20,
    borderRadius: 24,
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  actionIconBox: {
    width: 52,
    height: 52,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionLabel: {
    fontSize: 12,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
  },
  tipCard: {
    marginTop: 32,
    marginBottom: 40,
    borderRadius: 30,
    padding: 24,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  bulbIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#FFF7ED',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tipTitle: {
    fontSize: 16,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
    marginLeft: 12,
  },
  tipText: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLight,
    lineHeight: 22,
  },
});

export default FarmerDashboard;
