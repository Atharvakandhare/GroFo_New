import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert
} from 'react-native';
import { Colors, Typography } from '../../theme/colors';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../api/apiClient';

const FarmerOrders = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [orders, setOrders] = useState([]);

  const fetchOrders = async () => {
    try {
      const response = await apiClient.post('/api/farmer/farmer/orders/mine');
      if (response.data.success) {
        setOrders(response.data.orders || []);
      }
    } catch (error) {
      console.error('Error fetching farmer orders:', error);
      Alert.alert('Error', 'Failed to load harvest orders');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrders();
  }, []);

  const getStatusConfig = (status) => {
    switch (status) {
      case 'PENDING': return { color: '#F59E0B', icon: 'time', label: 'Pending Harvest' };
      case 'CONFIRMED': return { color: '#3B82F6', icon: 'checkmark-circle', label: 'Confirmed' };
      case 'SHIPPED': return { color: '#8B5CF6', icon: 'bicycle', label: 'In Transit' };
      case 'DELIVERED': return { color: Colors.farmer.primary, icon: 'checkbox', label: 'Delivered' };
      case 'CANCELLED': return { color: '#EF4444', icon: 'close-circle', label: 'Cancelled' };
      default: return { color: Colors.gray, icon: 'help-circle', label: status };
    }
  };

  const OrderCard = ({ item }) => {
    const status = getStatusConfig(item.status);
    return (
      <TouchableOpacity style={styles.card} activeOpacity={0.7} onPress={() => {/* Navigate to Detail */}}>
        <View style={styles.orderHeader}>
          <View>
            <View style={styles.idRow}>
              <Ionicons name="receipt" size={14} color={Colors.farmer.leaf} style={{ marginRight: 6 }} />
              <Text style={styles.orderId}>Order #{item.id.slice(-6).toUpperCase()}</Text>
            </View>
            <Text style={styles.orderDate}>{new Date(item.createdAt).toLocaleDateString()} • {new Date(item.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: status.color + '15' }]}>
            <Ionicons name={status.icon} size={12} color={status.color} style={{ marginRight: 4 }} />
            <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
          </View>
        </View>

        <View style={styles.orderBody}>
          {item.items?.map((prod, idx) => (
            <View key={idx} style={styles.productRow}>
              <View style={styles.productInfo}>
                <View style={styles.dot} />
                <Text style={styles.productName}>{prod.Product?.name || 'Farm Product'}</Text>
              </View>
              <Text style={styles.productQty}>x{prod.quantity}</Text>
            </View>
          ))}
        </View>

        <View style={styles.orderFooter}>
          <View style={styles.customerInfo}>
            <View style={styles.customerAvatar}>
              <Ionicons name="person" size={12} color={Colors.farmer.primary} />
            </View>
            <View>
              <Text style={styles.customerLabel}>Purchased By</Text>
              <Text style={styles.customerText}>{item.User?.name || 'Customer'}</Text>
            </View>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.totalLabel}>Total Earnings</Text>
            <Text style={styles.totalAmount}>₹{item.totalAmount}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" color={Colors.farmer.primary} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <OrderCard item={item} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh} 
              colors={[Colors.farmer.primary]} 
              tintColor={Colors.farmer.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="cart-outline" size={60} color={Colors.farmer.accent} />
              </View>
              <Text style={styles.emptyHeader}>No Sales Yet</Text>
              <Text style={styles.emptyText}>Direct-to-customer orders will appear here once your crops are listed and purchased.</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.farmer.background },
  listContent: { padding: 16, paddingBottom: 100 },
  card: { 
    backgroundColor: Colors.white, 
    borderRadius: 25, 
    marginBottom: 16, 
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    borderWidth: 1,
    borderColor: '#F0F7F4'
  },
  orderHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F7F4',
    paddingBottom: 15
  },
  idRow: { flexDirection: 'row', alignItems: 'center' },
  orderId: { fontSize: 16, fontFamily: Typography.fontFamily.bold, color: Colors.farmer.text },
  orderDate: { fontSize: 12, color: Colors.gray, fontFamily: Typography.fontFamily.medium, marginTop: 4 },
  statusBadge: { 
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 12 
  },
  statusText: { fontSize: 11, fontFamily: Typography.fontFamily.bold, textTransform: 'uppercase', letterSpacing: 0.5 },
  orderBody: { paddingVertical: 15 },
  productRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  productInfo: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.farmer.leaf, marginRight: 10 },
  productName: { fontSize: 14, color: Colors.farmer.text, fontFamily: Typography.fontFamily.medium },
  productQty: { fontSize: 14, color: Colors.gray, fontFamily: Typography.fontFamily.bold },
  orderFooter: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#F0F7F4'
  },
  customerInfo: { flexDirection: 'row', alignItems: 'center' },
  customerAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F3FBF8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10
  },
  customerLabel: { fontSize: 9, color: Colors.gray, fontFamily: Typography.fontFamily.medium, textTransform: 'uppercase' },
  customerText: { fontSize: 13, color: Colors.farmer.text, fontFamily: Typography.fontFamily.bold },
  totalLabel: { fontSize: 9, color: Colors.gray, fontFamily: Typography.fontFamily.medium, textTransform: 'uppercase', textAlign: 'right' },
  totalAmount: { fontSize: 20, fontFamily: Typography.fontFamily.bold, color: Colors.farmer.primary },
  emptyContainer: { alignItems: 'center', marginTop: 100, paddingHorizontal: 40 },
  emptyIconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: Colors.farmer.primary,
    shadowOpacity: 0.1,
    marginBottom: 20
  },
  emptyHeader: { fontSize: 24, fontFamily: Typography.fontFamily.bold, color: Colors.farmer.text, marginTop: 10 },
  emptyText: { fontSize: 15, color: Colors.gray, textAlign: 'center', marginTop: 12, fontFamily: Typography.fontFamily.regular, lineHeight: 22 },
});

export default FarmerOrders;
