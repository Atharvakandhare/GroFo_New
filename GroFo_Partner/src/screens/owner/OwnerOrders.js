import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  Platform
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography } from '../../theme/colors';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';

import { LinearGradient } from 'expo-linear-gradient';

const OwnerOrders = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('ALL');
  const [storeInfo, setStoreInfo] = useState(null);

  const isRestaurant = storeInfo?.storeCategory === 'RESTAURANT' || user?.role === 'OWNER'; 
  const theme = isRestaurant ? Colors.restaurant : {
    primary: Colors.primary,
    secondary: Colors.secondary,
    background: Colors.background,
    text: Colors.text,
  };

  const fetchStoreAndOrders = async () => {
    try {
      setLoading(true);
      const [storeRes, ordersRes] = await Promise.all([
        apiClient.post('/api/grocery/stores/me/store'),
        apiClient.post('/api/common/orders/store/all')
      ]);

      if (storeRes.data.success) {
        setStoreInfo(storeRes.data.store);
      }
      
      if (ordersRes.data.success) {
        setOrders(ordersRes.data.orders);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStoreAndOrders();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStoreAndOrders();
  };

  const filteredOrders = filter === 'ALL' 
    ? orders 
    : orders.filter(o => o.status === filter);

  const getStatusColor = (status) => {
    switch (status) {
      case 'PLACED': return isRestaurant ? theme.secondary : Colors.warning;
      case 'ACCEPTED': return isRestaurant ? theme.spice : Colors.info;
      case 'DELIVERED': return Colors.success;
      case 'REJECTED': return Colors.error;
      default: return Colors.textLighter;
    }
  };

  const renderOrderItem = ({ item }) => (
    <TouchableOpacity 
      style={[styles.orderCard, isRestaurant && styles.restaurantCard]}
      activeOpacity={0.8}
      onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}
    >
      <View style={styles.cardHeader}>
        <View style={styles.orderIdGroup}>
          <Text style={[styles.orderLabel, isRestaurant && { color: theme.secondary }]}>
            {isRestaurant ? 'KOT NUMBER' : 'ORDER ID'}
          </Text>
          <Text style={[styles.orderId, isRestaurant && { color: theme.text }]}>{item.orderNumber}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '15' }]}>
          <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {isRestaurant && item.status === 'PLACED' ? 'NEW ORDER' : (isRestaurant && item.status === 'ACCEPTED' ? 'IN KITCHEN' : item.status)}
          </Text>
        </View>
      </View>
      
      <View style={[styles.cardContent, isRestaurant && { borderColor: theme.accent + '20' }]}>
        <View style={styles.customerSection}>
          <View style={[styles.userIconBox, isRestaurant && { backgroundColor: theme.background }]}>
            <Ionicons name={isRestaurant ? "restaurant-outline" : "person"} size={20} color={isRestaurant ? theme.primary : Colors.textLighter} />
          </View>
          <View style={styles.customerText}>
            <Text style={[styles.customerName, isRestaurant && { color: theme.text }]}>{item.customer?.name || 'Guest Customer'}</Text>
            <Text style={styles.orderTime}>
              {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(item.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
        
        <View style={styles.amountSection}>
          <Text style={styles.itemCount}>{item.items?.length || 0} ITEMS</Text>
          <Text style={[styles.totalPrice, isRestaurant && { color: theme.primary }]}>₹{item.totalAmount}</Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.footerAction}>
          <Text style={[styles.actionText, isRestaurant && { color: theme.primary }]}>
            {isRestaurant ? 'Manage Order' : 'View Details'}
          </Text>
          <Ionicons name="arrow-forward" size={16} color={isRestaurant ? theme.primary : Colors.primary} />
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <LinearGradient
        colors={isRestaurant ? [theme.primary, '#9F1239'] : [Colors.secondary, '#1F2937']}
        style={[styles.headerGradient, { paddingTop: insets.top + 10 }]}
      >
        <View style={styles.headerContent}>
          <Text style={styles.title}>{isRestaurant ? 'Chef\'s Order Queue' : 'Orders Center'}</Text>
          <Text style={styles.subtitle}>{isRestaurant ? 'Process incoming culinary orders' : 'Process and track your customer orders'}</Text>
          
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            style={styles.filterScroll}
            contentContainerStyle={styles.filterContent}
          >
            {['ALL', 'PLACED', 'ACCEPTED', 'DELIVERED', 'REJECTED'].map((f) => (
              <TouchableOpacity
                key={f}
                style={[
                    styles.filterTab, 
                    filter === f && (isRestaurant ? { backgroundColor: theme.secondary } : styles.filterTabActive)
                ]}
                onPress={() => setFilter(f)}
              >
                <Text style={[
                    styles.filterTabText, 
                    filter === f && (isRestaurant ? { color: theme.text } : styles.filterTabTextActive)
                ]}>
                  {f === 'PLACED' ? 'New' : f === 'ACCEPTED' ? 'Kitchen' : f.charAt(0) + f.slice(1).toLowerCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </LinearGradient>

      {loading && !refreshing ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          renderItem={renderOrderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[isRestaurant ? theme.primary : Colors.primary]} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={[styles.emptyIconBox, isRestaurant && { backgroundColor: theme.background, borderColor: theme.accent + '40', borderStyle: 'dashed', borderWidth: 2 }]}>
                <Ionicons name={isRestaurant ? "restaurant-outline" : "receipt-outline"} size={56} color={isRestaurant ? theme.primary : Colors.textLighter} />
              </View>
              <Text style={[styles.emptyTitle, isRestaurant && { color: theme.text }]}>
                {isRestaurant ? 'Kitchen is Quiet' : 'No Orders Yet'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {isRestaurant ? 'Your culinary masterpieces are waiting for their first fan!' : 'Try changing your filter to see more orders.'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loaderBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerGradient: {
    paddingBottom: 35,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  headerContent: {
    paddingHorizontal: 24,
    marginTop: 10,
  },
  title: {
    fontSize: 24,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.white,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.medium,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 4,
  },
  filterContainer: {
    marginTop: -25,
    paddingHorizontal: 12,
  },
  filterList: {
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  filterTab: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: Colors.white,
    marginRight: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  filterActive: {
    backgroundColor: Colors.primary,
  },
  filterLabel: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.textLight,
  },
  filterLabelActive: {
    color: Colors.white,
  },
  listContainer: {
    padding: 24,
    paddingTop: 16,
    paddingBottom: 80,
  },
  orderCard: {
    backgroundColor: Colors.white,
    borderRadius: 28,
    padding: 20,
    marginBottom: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.04,
    shadowRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  restaurantCard: {
    borderLeftWidth: 6,
    borderLeftColor: Colors.restaurant?.primary || '#E11D48',
    backgroundColor: '#FFF',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  orderIdGroup: {
    flex: 1,
  },
  orderLabel: {
    fontSize: 10,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.textLighter,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  orderId: {
    fontSize: 16,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
    marginTop: 2,
  },
  statusBadge: {
    paddingVertical: 6,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 11,
    fontFamily: Typography.fontFamily.bold,
    textTransform: 'uppercase',
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  customerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  customerText: {
    marginLeft: 12,
  },
  customerName: {
    fontSize: 15,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
  },
  orderTime: {
    fontSize: 12,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLighter,
    marginTop: 2,
  },
  amountSection: {
    alignItems: 'flex-end',
  },
  itemCount: {
    fontSize: 11,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.textLighter,
    textTransform: 'uppercase',
  },
  totalPrice: {
    fontSize: 18,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.primary,
    marginTop: 2,
  },
  cardFooter: {
    marginTop: 16,
    alignItems: 'center',
  },
  footerAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionText: {
    fontSize: 13,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.primary,
    marginRight: 6,
  },
  emptyState: {
    marginTop: 60,
    alignItems: 'center',
  },
  emptyIconBox: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 22,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLighter,
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 22,
  },
});

export default OwnerOrders;
