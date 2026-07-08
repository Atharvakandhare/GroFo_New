import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Platform,
  TextInput
} from 'react-native';
import { Colors, Typography } from '../../theme/colors';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../api/apiClient';
import { getImageUrl } from '../../utils/imageUtils';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const FarmerCrops = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [products, setProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchCrops = async () => {
    try {
      const response = await apiClient.post('/api/farmer/farmer/products/mine');
      if (response.data.success) {
        setProducts(response.data.products || []);
      }
    } catch (error) {
      console.error('Error fetching crops:', error);
      Alert.alert('Error', 'Failed to load your farm produce');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchCrops();
    });
    return unsubscribe;
  }, [navigation]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchCrops();
  }, []);

  const handleDelete = (id) => {
    Alert.alert(
      'Remove Crop',
      'Are you sure you want to remove this crop from your farm listing?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive', 
          onPress: async () => {
            try {
              const res = await apiClient.post(`/api/grocery/products/${id}/delete`);
              if (res.data.success) {
                fetchCrops();
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete crop');
            }
          } 
        }
      ]
    );
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const CropCard = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.imageContainer}>
        {item.images?.[0] ? (
          <Image source={{ uri: getImageUrl(item.images[0]) }} style={styles.cropImage} />
        ) : (
          <View style={styles.placeholderContainer}>
            <Ionicons name="leaf" size={40} color={Colors.farmer.secondary} />
          </View>
        )}
        <View style={[styles.statusBadge, { backgroundColor: item.isVerified ? Colors.farmer.primary : Colors.warning }]}>
          <Ionicons 
            name={item.isVerified ? "shield-checkmark" : "time"} 
            size={12} 
            color={Colors.white} 
            style={{ marginRight: 4 }} 
          />
          <Text style={styles.statusText}>{item.isVerified ? 'VERIFIED' : 'PENDING'}</Text>
        </View>
        
        {!item.isAvailable && (
          <View style={styles.offlineOverlay}>
            <Text style={styles.offlineText}>OFFLINE</Text>
          </View>
        )}
      </View>

      <View style={styles.infoContainer}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cropName}>{item.name}</Text>
            <View style={styles.categoryRow}>
              <Ionicons name="pricetag" size={12} color={Colors.farmer.leaf} style={{ marginRight: 4 }} />
              <Text style={styles.categoryName}>{item.category?.name || 'Farm Produce'}</Text>
            </View>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.price}>₹{item.price}</Text>
            <Text style={styles.unit}>per {item.unit}</Text>
          </View>
        </View>

        <View style={styles.stockRow}>
          <View style={styles.stockInfo}>
            <View style={styles.stockIcon}>
              <Ionicons name="cube" size={14} color={Colors.farmer.primary} />
            </View>
            <View>
              <Text style={styles.stockLabel}>Available Stock</Text>
              <Text style={styles.stockText}>{item.stock} {item.unit}</Text>
            </View>
          </View>
          <View style={styles.actions}>
            <TouchableOpacity 
              style={[styles.actionBtn, { backgroundColor: '#E8F5EE' }]} 
              activeOpacity={0.7}
              onPress={() => navigation.navigate('AddProduct', { product: item })}
            >
              <Ionicons name="create-outline" size={20} color={Colors.farmer.primary} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.actionBtn, { backgroundColor: '#FFF0F0' }]} 
              activeOpacity={0.7}
              onPress={() => handleDelete(item.id)}
            >
              <Ionicons name="trash-outline" size={20} color={Colors.error} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: Platform.OS === 'ios' ? 0 : insets.top }]}>
        <View style={styles.searchWrapper}>
          <Ionicons name="search" size={18} color={Colors.farmer.leaf} style={styles.searchIcon} />
          <TextInput 
            placeholder="Search your crops..." 
            placeholderTextColor={Colors.textLighter}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
        </View>
        <TouchableOpacity style={styles.addBtn} activeOpacity={0.8} onPress={() => navigation.navigate('AddProduct')}>
          <Ionicons name="add" size={28} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={Colors.farmer.primary} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <CropCard item={item} />}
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
                <Ionicons name="leaf" size={60} color={Colors.farmer.accent} />
              </View>
              <Text style={styles.emptyHeader}>Empty Harvest</Text>
              <Text style={styles.emptyText}>You haven't listed any crops yet. Start sharing your fresh harvest with the world!</Text>
              <TouchableOpacity style={styles.emptyAddBtn} onPress={() => navigation.navigate('AddProduct')}>
                <Ionicons name="add-circle" size={20} color={Colors.white} style={{ marginRight: 8 }} />
                <Text style={styles.emptyAddBtnText}>List New Crop</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.farmer.background },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 16, 
    backgroundColor: Colors.white,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 8,
    shadowColor: Colors.farmer.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    zIndex: 10
  },
  searchWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3FBF8',
    borderRadius: 20,
    marginRight: 12,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1.5,
    borderColor: '#E8F5EE'
  },
  searchIcon: { marginRight: 10 },
  searchInput: { 
    flex: 1, 
    height: '100%', 
    fontSize: 15, 
    fontFamily: Typography.fontFamily.medium,
    color: Colors.farmer.text,
    padding: 0 // Remove default paddings
  },
  addBtn: { 
    width: 52, 
    height: 52, 
    borderRadius: 20, 
    backgroundColor: Colors.farmer.primary, 
    justifyContent: 'center', 
    alignItems: 'center',
    elevation: 6,
    shadowColor: Colors.farmer.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  listContent: { padding: 16, paddingBottom: 100 },
  card: { 
    backgroundColor: Colors.white, 
    borderRadius: 25, 
    marginBottom: 20, 
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    borderWidth: 1,
    borderColor: '#F0F7F4'
  },
  imageContainer: { height: 200, position: 'relative' },
  cropImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  placeholderContainer: { 
    width: '100%', 
    height: '100%', 
    backgroundColor: '#F3FBF8', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  statusBadge: { 
    position: 'absolute', 
    top: 15, 
    right: 15, 
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 12,
    elevation: 4
  },
  statusText: { color: Colors.white, fontSize: 11, fontFamily: Typography.fontFamily.bold, letterSpacing: 0.5 },
  offlineOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  offlineText: { color: Colors.white, fontFamily: Typography.fontFamily.bold, fontSize: 24, letterSpacing: 2 },
  infoContainer: { padding: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cropName: { fontSize: 20, fontFamily: Typography.fontFamily.bold, color: Colors.farmer.text },
  categoryRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  categoryName: { fontSize: 12, color: Colors.farmer.leaf, fontFamily: Typography.fontFamily.bold, textTransform: 'uppercase' },
  price: { fontSize: 22, fontFamily: Typography.fontFamily.bold, color: Colors.farmer.primary },
  unit: { fontSize: 12, color: Colors.gray, fontFamily: Typography.fontFamily.medium, textAlign: 'right' },
  stockRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginTop: 20, 
    paddingTop: 15, 
    borderTopWidth: 1, 
    borderTopColor: '#F0F7F4' 
  },
  stockInfo: { flexDirection: 'row', alignItems: 'center' },
  stockIcon: { 
    width: 34, 
    height: 34, 
    borderRadius: 10, 
    backgroundColor: '#F3FBF8', 
    justifyContent: 'center', 
    alignItems: 'center',
    marginRight: 10
  },
  stockLabel: { fontSize: 10, color: Colors.gray, fontFamily: Typography.fontFamily.medium },
  stockText: { fontSize: 15, color: Colors.farmer.text, fontFamily: Typography.fontFamily.bold },
  actions: { flexDirection: 'row', gap: 12 },
  actionBtn: { 
    width: 48, 
    height: 48, 
    borderRadius: 14, 
    justifyContent: 'center', 
    alignItems: 'center',
    elevation: 0,
    borderWidth: 0,
  },
  emptyContainer: { alignItems: 'center', marginTop: 80, paddingHorizontal: 40 },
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
  emptyAddBtn: { 
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.farmer.primary, 
    paddingHorizontal: 25, 
    paddingVertical: 15, 
    borderRadius: 15, 
    marginTop: 30,
    elevation: 5
  },
  emptyAddBtnText: { color: Colors.white, fontFamily: Typography.fontFamily.bold, fontSize: 16 }
});

export default FarmerCrops;
