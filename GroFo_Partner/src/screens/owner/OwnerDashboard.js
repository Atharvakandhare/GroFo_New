import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  FlatList,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Platform
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import FrostedCard from '../../components/FrostedCard';
import PremiumButton from '../../components/PremiumButton';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../api/apiClient';

import { LinearGradient } from 'expo-linear-gradient';

const OwnerDashboard = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    todayRevenue: 0,
    totalOrders: 0,
    pendingOrders: 0,
    lowStock: 0
  });
  const [storeName, setStoreName] = useState('GroFo Store');
  const [storeInfo, setStoreInfo] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);

  const isRestaurant = storeInfo?.storeCategory === 'RESTAURANT';
  const theme = isRestaurant ? Colors.restaurant : {
    primary: Colors.primary,
    secondary: Colors.secondary,
    background: Colors.background,
    text: Colors.text,
  };

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Since stats are not implemented in the backend, mock them locally
      const statsRes = {
        data: {
          success: true,
          stats: {
            todayRevenue: 1250.00,
            totalOrders: 24,
            pendingOrders: 3,
            lowStock: 2
          }
        }
      };

      const [ordersRes, storeRes] = await Promise.all([
        apiClient.post('/api/common/orders/store/all?limit=5'),
        apiClient.post('/api/grocery/stores/me/store')
      ]);

      if (statsRes.data.success) setStats(statsRes.data.stats);
      if (ordersRes.data.success) setRecentOrders(ordersRes.data.orders);
      if (storeRes.data.success && storeRes.data.store) {
        setStoreName(storeRes.data.store.name);
        setStoreInfo(storeRes.data.store);
      }
    } catch (error) {
      console.error('Dashboard fetch error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const renderOrderItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.orderCard}
      onPress={() => navigation.navigate('Orders', { screen: 'OrderDetail', params: { orderId: item.id } })}
      activeOpacity={0.7}
    >
      <View style={[styles.orderIconBox, isRestaurant && { backgroundColor: theme.background }]}>
        <Ionicons name="receipt" size={20} color={isRestaurant ? theme.primary : Colors.primary} />
      </View>
      <View style={styles.orderInfo}>
        <Text style={styles.orderNumber}>{item.orderNumber}</Text>
        <Text style={styles.orderTime}>{new Date(item.createdAt).toLocaleDateString()}</Text>
      </View>
      <View style={styles.orderMeta}>
        <Text style={styles.orderAmount}>₹{item.totalAmount}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '15' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.textLighter} />
    </TouchableOpacity>
  );

  const getStatusColor = (status) => {
    switch (status) {
      case 'PLACED': return Colors.warning;
      case 'ACCEPTED': return Colors.info;
      case 'PREPARING': return '#8B5CF6';
      case 'READY': return Colors.success;
      case 'DELIVERED': return Colors.success;
      default: return Colors.textLighter;
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={isRestaurant ? theme.primary : Colors.primary} />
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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[isRestaurant ? theme.primary : Colors.primary]} tintColor={Colors.white} />}
      >
        <LinearGradient
          colors={isRestaurant ? [theme.primary, '#9F1239'] : [Colors.secondary, '#1F2937']}
          style={[styles.premiumHeader, { paddingTop: insets.top + 10 }]}
        >
          <View style={styles.headerTop}>
            <View style={styles.profileInfo}>
              <View style={[styles.avatarGlow, isRestaurant && { backgroundColor: theme.secondary + '40', borderColor: theme.secondary + '60' }]}>
                <Text style={styles.avatarText}>{user?.name?.charAt(0) || 'P'}</Text>
              </View>
              <View style={styles.greetingBox}>
                <Text style={styles.greetingText}>Welcome back,</Text>
                <Text style={styles.storeText} numberOfLines={1}>{storeName}</Text>
              </View>
            </View>
            <View style={styles.headerButtons}>
              <TouchableOpacity style={[styles.glassBtn, isRestaurant && { backgroundColor: 'rgba(0,0,0,0.1)' }]} onPress={() => navigation.navigate('StoreProfile')}>
                <Ionicons name="settings-outline" size={22} color={Colors.white} />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.glassBtn, { marginLeft: 12 }, isRestaurant && { backgroundColor: 'rgba(0,0,0,0.1)' }]} onPress={logout}>
                <Ionicons name="power-outline" size={22} color={isRestaurant ? '#FECACA' : Colors.error} />
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.mainContent}>
          <View style={styles.statsGrid}>
            <StatCard title={isRestaurant ? "Today's Earnings" : "Today's Sales"} value={stats.todayRevenue} icon="wallet-outline" color={isRestaurant ? theme.primary : "#F97316"} />
            <StatCard title="Orders" value={stats.totalOrders} icon="receipt-outline" color={isRestaurant ? theme.secondary : "#3B82F6"} />
            <StatCard title="Pending" value={stats.pendingOrders} icon="time-outline" color={isRestaurant ? theme.spice : "#8B5CF6"} />
            <StatCard title={isRestaurant ? "Menu Items" : "Low Stock"} value={isRestaurant ? products.length : stats.lowStock} icon={isRestaurant ? "restaurant-outline" : "cube-outline"} color={isRestaurant ? theme.chef : "#EC4899"} />
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{isRestaurant ? 'Latest Bookings' : 'Recent Orders'}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Orders')}>
                <Text style={[styles.viewAllText, isRestaurant && { color: theme.primary }]}>View All</Text>
              </TouchableOpacity>
            </View>
            
            <FrostedCard style={styles.orderListContainer}>
              {recentOrders.length > 0 ? (
                recentOrders.map((item, index) => (
                  <View key={item.id}>
                    {renderOrderItem({ item })}
                    {index < recentOrders.length - 1 && <View style={styles.divider} />}
                  </View>
                ))
              ) : (
                <View style={styles.emptyState}>
                  <Ionicons name="receipt-outline" size={48} color={Colors.textLighter} />
                  <Text style={styles.emptyStateText}>No orders yet</Text>
                </View>
              )}
            </FrostedCard>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Business Hub</Text>
            <View style={styles.quickActionsGrid}>
              <PremiumButton 
                title={isRestaurant ? "New Dish" : "Add Product"} 
                onPress={() => navigation.navigate('AddProduct')}
                style={[styles.actionBtn, isRestaurant && { backgroundColor: theme.primary }]}
                icon={<Ionicons name="add-circle-outline" size={20} color={Colors.white} />}
              />
              <PremiumButton 
                title={isRestaurant ? "Chef Profile" : "Promotions"} 
                variant="secondary"
                onPress={() => navigation.navigate('StoreProfile')}
                style={styles.actionBtn}
                icon={<Ionicons name={isRestaurant ? "person-outline" : "megaphone-outline"} size={20} color={isRestaurant ? theme.primary : Colors.text} />}
              />
            </View>
          </View>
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
  storeText: {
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
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
  },
  viewAllText: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.primary,
  },
  orderListContainer: {
    padding: 10,
    borderRadius: 30,
  },
  orderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  orderIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderInfo: {
    flex: 1,
    marginLeft: 16,
  },
  orderNumber: {
    fontSize: 16,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
  },
  orderTime: {
    fontSize: 13,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLighter,
    marginTop: 2,
  },
  orderMeta: {
    alignItems: 'flex-end',
    marginRight: 12,
  },
  orderAmount: {
    fontSize: 16,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 6,
  },
  statusText: {
    fontSize: 10,
    fontFamily: Typography.fontFamily.bold,
    textTransform: 'uppercase',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.03)',
    marginHorizontal: 12,
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 15,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLighter,
    marginTop: 12,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 40,
  },
  actionBtn: {
    width: '48%',
    borderRadius: 22,
  },
});

export default OwnerDashboard;
