import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  RefreshControl,
  Image,
  Modal,
  Dimensions,
  Platform,
  StatusBar
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography } from '../../theme/colors';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../api/apiClient';
import { getImageUrl } from '../../utils/imageUtils';
import FrostedCard from '../../components/FrostedCard';
import PremiumButton from '../../components/PremiumButton';
import { useAuth } from '../../context/AuthContext';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

import { LinearGradient } from 'expo-linear-gradient';

const OwnerProducts = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [storeInfo, setStoreInfo] = useState(null);
  
  // State for Modal (Fixed Property Error)
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const isRestaurant = storeInfo?.storeCategory === 'RESTAURANT';
  const theme = isRestaurant ? Colors.restaurant : {
    primary: Colors.primary,
    secondary: Colors.secondary,
    background: Colors.background,
    text: Colors.text,
  };

  const fetchStoreAndProducts = async () => {
    try {
      setLoading(true);
      const [storeRes, productsRes] = await Promise.all([
        apiClient.post('/api/grocery/stores/me/store'),
        apiClient.post('/api/grocery/products/owner/mine')
      ]);

      if (storeRes.data.success) {
        setStoreInfo(storeRes.data.store);
      }
      
      if (productsRes.data.success) {
        setProducts(productsRes.data.products);
      }
    } catch (error) {
      console.error('Error fetching inventory:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStoreAndProducts();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStoreAndProducts();
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderProductItem = ({ item }) => (
    <TouchableOpacity 
      style={[styles.productCard, isRestaurant && { backgroundColor: theme.background }]}
      activeOpacity={0.9}
      onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
    >
      <View style={styles.productImageContainer}>
        <Image 
          source={{ uri: getImageUrl(item.images?.[0]) || 'https://via.placeholder.com/150' }} 
          style={styles.productImage}
          resizeMode="cover"
        />
        <View style={[styles.priceBadge, isRestaurant && { backgroundColor: theme.primary }]}>
          <Text style={styles.priceText}>₹{item.price}</Text>
        </View>
      </View>
      
      <View style={styles.productInfo}>
        <View>
          <Text style={[styles.productName, isRestaurant && { color: theme.text }]} numberOfLines={1}>
            {item.name}
          </Text>
          <View style={styles.catRow}>
            <Ionicons name={isRestaurant ? "restaurant" : "pricetag"} size={12} color={isRestaurant ? theme.secondary : Colors.textLighter} />
            <Text style={[styles.categoryName, isRestaurant && { color: theme.secondary }]}>
              {item.category?.name || (isRestaurant ? 'Culinary' : 'General')}
            </Text>
          </View>
        </View>
        
        <View style={[styles.stockStatus, isRestaurant && { backgroundColor: 'rgba(225, 29, 72, 0.05)' }]}>
          <View style={styles.stockItem}>
            <Ionicons name="cube-outline" size={14} color={isRestaurant ? theme.primary : Colors.textLighter} />
            <Text style={[styles.stockText, isRestaurant && { color: theme.text }]}>{item.stock} {item.unit}</Text>
          </View>
          <View style={styles.stockDivider} />
          <View style={styles.stockItem}>
            <Ionicons name="layers-outline" size={14} color={isRestaurant ? theme.primary : Colors.textLighter} />
            <Text style={[styles.stockText, isRestaurant && { color: theme.text }]}>{item.variants?.length || 0} Variants</Text>
          </View>
        </View>
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity 
          style={styles.actionBtn}
          onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
        >
          <Ionicons name="eye-outline" size={18} color={isRestaurant ? theme.primary : Colors.text} />
          <Text style={[styles.actionBtnText, isRestaurant && { color: theme.primary }]}>Details</Text>
        </TouchableOpacity>
        <View style={styles.verticalDivider} />
        <TouchableOpacity 
          style={[styles.actionBtn, styles.primaryActionBtn]}
          onPress={() => navigation.navigate('AddProduct', { parentId: item.id, parentName: item.name })}
        >
          <Ionicons name="add-outline" size={18} color={isRestaurant ? theme.secondary : Colors.primary} />
          <Text style={[styles.actionBtnText, { color: isRestaurant ? theme.secondary : Colors.primary }]}>Variant</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <LinearGradient
        colors={isRestaurant ? [theme.primary, '#991B1B'] : [Colors.secondary, '#1F2937']}
        style={[styles.headerGradient, { paddingTop: insets.top + 10 }]}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.title}>{isRestaurant ? 'Menu Management' : 'Inventory'}</Text>
              <Text style={styles.subtitle}>{isRestaurant ? 'Manage your culinary offerings' : 'Manage your store catalog'}</Text>
            </View>
            <TouchableOpacity 
              style={[styles.addButton, isRestaurant && { backgroundColor: theme.secondary }]}
              onPress={() => navigation.navigate('AddProduct')}
            >
              <Ionicons name="add" size={24} color={isRestaurant ? theme.text : Colors.white} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color={isRestaurant ? 'rgba(255,255,255,0.7)' : Colors.textLighter} />
            <TextInput
              placeholder={isRestaurant ? "Search dishes..." : "Search catalog..."}
              placeholderTextColor={isRestaurant ? 'rgba(255,255,255,0.5)' : Colors.textLighter}
              style={[styles.searchInput, isRestaurant && { color: Colors.white }]}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>
      </LinearGradient>

      {loading && !refreshing ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item.id}
          renderItem={renderProductItem}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[isRestaurant ? theme.primary : Colors.primary]} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={[styles.emptyIconBox, isRestaurant && { backgroundColor: theme.background }]}>
                <Ionicons name={isRestaurant ? "restaurant-outline" : "cube-outline"} size={64} color={isRestaurant ? theme.primary : Colors.textLighter} />
              </View>
              <Text style={[styles.emptyTitle, isRestaurant && { color: theme.text }]}>
                {isRestaurant ? 'Menu is Empty' : 'Empty Catalog'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {isRestaurant ? 'Start adding dishes to delight your customers.' : 'Start adding products to build your inventory.'}
              </Text>
            </View>
          }
        />
      )}

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity 
            style={styles.modalBlur} 
            activeOpacity={1} 
            onPress={() => setModalVisible(false)} 
          />
          <View style={styles.modalSheet}>
            <View style={styles.sheetHeader}>
              <View style={styles.dragHandle} />
              <View style={styles.sheetTitleRow}>
                <View>
                  <Text style={styles.sheetTitle}>Variants List</Text>
                  <Text style={styles.sheetSubtitle}>{selectedProduct?.name}</Text>
                </View>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close-circle" size={32} color="rgba(0,0,0,0.05)" />
                </TouchableOpacity>
              </View>
            </View>

            <FlatList
              data={selectedProduct?.subProducts}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.sheetList}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={styles.variantItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    setModalVisible(false);
                    navigation.navigate('ProductDetail', { productId: item.id });
                  }}
                >
                  <Image 
                    source={{ uri: getImageUrl(item.images?.[0]) }} 
                    style={styles.variantImg} 
                  />
                  <View style={styles.variantInfo}>
                    <Text style={styles.variantName}>{item.name}</Text>
                    <View style={styles.variantPriceRow}>
                      <Text style={styles.variantPrice}>₹{item.price}</Text>
                      <View style={styles.variantDot} />
                      <Text style={styles.variantStock}>{item.stock} in stock</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Colors.textLighter} />
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <View style={styles.emptyVariants}>
                  <Text style={styles.emptyVariantsText}>No variants for this product</Text>
                  <PremiumButton 
                    title="Add First Variant"
                    onPress={() => {
                      setModalVisible(false);
                      navigation.navigate('AddProduct', { parentId: selectedProduct?.id, parentName: selectedProduct?.name });
                    }}
                    style={styles.addFirstBtn}
                  />
                </View>
              }
            />
          </View>
        </View>
      </Modal>

      <TouchableOpacity 
        style={[styles.fab, isRestaurant && { backgroundColor: theme.primary, shadowColor: theme.primary }]}
        onPress={() => navigation.navigate('AddProduct')}
        activeOpacity={0.9}
      >
        <Ionicons name="add" size={32} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
  searchSection: {
    marginTop: -25,
    paddingHorizontal: 24,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 20,
    paddingHorizontal: 20,
    height: 56,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 15,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.text,
  },
  listContainer: {
    padding: 24,
    paddingTop: 16,
    paddingBottom: 100,
  },
  card: {
    marginBottom: 20,
    padding: 16,
    borderRadius: 28,
  },
  cardHeader: {
    flexDirection: 'row',
  },
  imageContainer: {
    position: 'relative',
    width: 110,
    height: 110,
  },
  productImage: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    backgroundColor: Colors.background,
  },
  outOfStockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(239, 68, 68, 0.4)',
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outOfStockText: {
    color: Colors.white,
    fontSize: 10,
    fontFamily: Typography.fontFamily.bold,
    letterSpacing: 1,
  },
  priceTag: {
    position: 'absolute',
    bottom: -8,
    right: -8,
    backgroundColor: Colors.white,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  priceTagText: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.primary,
  },
  headerContent: {
    flex: 1,
    marginLeft: 20,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  productName: {
    fontSize: 18,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
  },
  categoryName: {
    fontSize: 12,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLighter,
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  mainStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: Colors.background,
    borderRadius: 14,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
    marginLeft: 6,
  },
  unitText: {
    fontSize: 12,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLighter,
  },
  statDivider: {
    width: 1,
    height: 12,
    backgroundColor: 'rgba(0,0,0,0.05)',
    marginHorizontal: 12,
  },
  cardActions: {
    flexDirection: 'row',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnLabel: {
    fontSize: 13,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
    marginLeft: 8,
  },
  vDivider: {
    width: 1,
    height: 18,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBlur: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  modalSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    maxHeight: SCREEN_HEIGHT * 0.8,
    paddingBottom: 40,
  },
  sheetHeader: {
    padding: 24,
    paddingBottom: 16,
  },
  dragHandle: {
    width: 40,
    height: 5,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 20,
  },
  sheetTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetTitle: {
    fontSize: 22,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
  },
  sheetSubtitle: {
    fontSize: 13,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLighter,
    marginTop: 4,
  },
  sheetList: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  variantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
  },
  variantImg: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: Colors.background,
  },
  variantInfo: {
    flex: 1,
    marginLeft: 16,
  },
  variantName: {
    fontSize: 15,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
  },
  variantPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  variantPrice: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.primary,
  },
  variantDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.textLighter,
    marginHorizontal: 8,
  },
  variantStock: {
    fontSize: 13,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLighter,
  },
  emptyState: {
    marginTop: 60,
    alignItems: 'center',
  },
  emptyIconBox: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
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
  emptyVariants: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyVariantsText: {
    fontSize: 15,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLighter,
    marginBottom: 20,
  },
  addFirstBtn: {
    width: '100%',
    borderRadius: 20,
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 24,
    backgroundColor: Colors.primary,
    width: 64,
    height: 64,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 10,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
  },
});

export default OwnerProducts;
