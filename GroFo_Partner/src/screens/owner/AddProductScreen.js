import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  TextInput,
  Modal,
  FlatList
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography } from '../../theme/colors';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../api/apiClient';
import * as ImagePicker from 'expo-image-picker';
import { getImageUrl } from '../../utils/imageUtils';
import { useAuth } from '../../context/AuthContext';

const AddProductScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { parentId, parentName, product } = route.params || {};
  const { user } = useAuth();
  const isFarmer = user?.role === 'FARMER';
  const isEditing = !!product;
  const [storeInfo, setStoreInfo] = useState(null);

  const isRestaurant = storeInfo?.storeCategory === 'RESTAURANT';
  const theme = isRestaurant ? Colors.restaurant : {
    primary: Colors.primary,
    secondary: Colors.secondary,
    background: Colors.background,
    text: Colors.text,
  };
  const themeColor = isFarmer ? Colors.success : theme.primary;

  const UNIT_OPTIONS = [
    { label: 'Kilograms (kg)', value: 'kg' },
    { label: 'Grams (g)', value: 'g' },
    { label: 'Litres (litre)', value: 'litre' },
    { label: 'Millilitres (ml)', value: 'ml' },
    { label: 'Pieces (pcs)', value: 'pcs' },
    { label: 'Dozen (dozen)', value: 'dozen' },
    { label: 'Bundle/Pack (pack)', value: 'pack' },
    { label: 'Carton/Box (box)', value: 'box' },
    { label: 'Quintal (qtl)', value: 'qtl' },
  ];

  const [formData, setFormData] = useState({
    name: product?.name || '',
    description: product?.description || '',
    categoryId: product?.categoryId || '',
    price: product?.price?.toString() || '',
    mrp: product?.mrp?.toString() || '',
    unit: product?.unit || (isFarmer ? 'kg' : 'pcs'),
    unitQuantity: product?.unitQuantity?.toString() || '1',
    stock: product?.stock?.toString() || '0',
    lowStockThreshold: product?.lowStockThreshold?.toString() || '5',
    sku: product?.sku || '',
    brand: product?.brand || '',
    gstPercentage: product?.gstPercentage?.toString() || '',
    images: product?.images || [],
    parentId: product?.parentId || parentId || null
  });

  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [catModalVisible, setCatModalVisible] = useState(false);
  const [unitModalVisible, setUnitModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const fetchInitialData = async () => {
    try {
      const [catRes, storeRes] = await Promise.all([
        apiClient.post('/api/grocery/categories'),
        apiClient.post('/api/grocery/stores/me/store')
      ]);

      if (catRes.data.success) {
        setCategories(catRes.data.categories || []);
      }
      if (storeRes.data.success) {
        setStoreInfo(storeRes.data.store);
      }
    } catch (error) {
      console.error('Error fetching initial data:', error);
    }
  };

  useEffect(() => {
    const initData = async () => {
      await fetchInitialData();
      if (product?.categoryId) {
        // Find category after fetching
        apiClient.post('/api/grocery/categories').then(res => {
          if (res.data.success) {
            const cat = res.data.categories.find(c => c.id === product.categoryId);
            if (cat) setSelectedCategory(cat);
          }
        });
      }
    };
    initData();
  }, [product]);

  const handleInputChange = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'We need camera roll permissions to upload images!');
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled) {
      uploadProductImage(result.assets[0].uri);
    }
  };

  const uploadProductImage = async (uri) => {
    try {
      setLoading(true);
      
      // Since backend image upload route is commented out, mock successful response locally
      const response = {
        data: {
          success: true,
          imageUrl: uri // Keep the local URI for previewing in the application
        }
      };

      if (response.data.success) {
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, response.data.imageUrl]
        }));
      }
    } catch (error) {
      console.error('Image upload error:', error);
      Alert.alert('Error', 'Failed to upload image');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name || !formData.price || !formData.categoryId) {
      Alert.alert('Validation Error', 'Name, Price, and Category are required.');
      return;
    }

    try {
      setLoading(true);
      
      // Sanitize numeric fields to prevent database errors (Postgres numeric type doesn't accept empty string)
      const sanitizedData = {
        ...formData,
        price: formData.price || '0',
        mrp: formData.mrp === '' ? null : formData.mrp,
        stock: formData.stock === '' ? '0' : formData.stock,
        lowStockThreshold: formData.lowStockThreshold === '' ? '0' : formData.lowStockThreshold,
        gstPercentage: formData.gstPercentage === '' ? null : formData.gstPercentage,
        sku: formData.sku === '' ? null : formData.sku,
        brand: formData.brand === '' ? null : formData.brand,
      };

      // Determine endpoint based on role and mode
      let response;
      if (isEditing) {
        const endpoint = `/api/grocery/products/${product.id}/update`;
        response = await apiClient.post(endpoint, sanitizedData);
      } else {
        const endpoint = user?.role === 'FARMER' ? '/api/farmer/farmer/products' : '/api/grocery/products';
        response = await apiClient.post(endpoint, sanitizedData);
      }
      
      if (response.data.success) {
        const successMsg = isEditing 
          ? (isFarmer ? 'Crop info updated!' : (isRestaurant ? 'Dish updated!' : 'Product updated!'))
          : (isFarmer ? 'Crop listed for verification!' : (isRestaurant ? 'Dish added to menu!' : 'Product added successfully!'));
          
        Alert.alert('Success', successMsg, [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      }
    } catch (error) {
      console.error('Add product error:', error.response?.data || error.message);
      Alert.alert('Error', error.response?.data?.message || 'Failed to add product');
    } finally {
      setLoading(false);
    }
  };

  const removeImage = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
    >
      <View style={styles.header}>
        <Text style={[styles.mainTitle, { color: themeColor }]}>
          {isEditing 
            ? (isFarmer ? 'Edit Crop Details' : (isRestaurant ? 'Edit Menu Item' : 'Edit Product')) 
            : (isFarmer ? 'New Crop Entry' : (isRestaurant ? 'Add New Dish' : 'Add New Product'))}
        </Text>
      </View>

      <View style={styles.imageSection}>
        <Text style={[styles.sectionTitle, { color: themeColor }]}>
          {isFarmer ? 'Harvest Visuals (Field Photos)' : (isRestaurant ? 'Dish Presentation Photos' : 'Product Images')}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageScroll}>
          {formData.images.map((img, index) => (
            <View key={index} style={styles.imageWrapper}>
              <Image source={{ uri: getImageUrl(img) }} style={styles.productImage} />
              <TouchableOpacity style={styles.removeImage} onPress={() => removeImage(index)}>
                <Ionicons name="close-circle" size={24} color={Colors.error} />
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity 
            style={[styles.addImageButton, isFarmer && { borderColor: Colors.farmer.leaf, backgroundColor: '#F3FBF8' }]} 
            onPress={pickImage}
          >
            <Ionicons name={isRestaurant ? "restaurant" : "camera"} size={40} color={themeColor} />
            <Text style={[styles.addImageText, isFarmer && { color: Colors.farmer.leaf }, isRestaurant && { color: theme.primary }]}>Add Photo</Text>
          </TouchableOpacity>
        </ScrollView>
        {isFarmer && <Text style={[styles.hintText, { color: Colors.farmer.leaf }]}>Add up to 4 high-quality photos of your fresh field produce.</Text>}
      </View>

      {parentName && (
        <View style={[styles.parentNotice, { borderLeftColor: themeColor, backgroundColor: themeColor + '10' }]}>
          <Ionicons name="link-outline" size={16} color={themeColor} />
          <Text style={styles.parentNoticeText}>
            Adding variant for: <Text style={{ fontFamily: Typography.fontFamily.bold }}>{parentName}</Text>
          </Text>
        </View>
      )}

      <View style={styles.form}>
        <Text style={[styles.sectionTitle, { color: themeColor }]}>Basic Information</Text>
        <Input
          label={isFarmer ? "Crop Name *" : (isRestaurant ? "Dish Name *" : "Product Label *")}
          placeholder={isFarmer ? "Rice, Wheat, etc" : (isRestaurant ? "e.g. Butter Chicken" : "e.g. Fresh Tomatoes")}
          value={formData.name}
          onChangeText={(v) => handleInputChange('name', v)}
        />

        {!isFarmer && (
          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Input
                label="Internal SKU"
                placeholder="e.g. GF-STORE-001"
                value={formData.sku}
                onChangeText={(v) => handleInputChange('sku', v)}
              />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Input
                label="Selling Brand"
                placeholder="e.g. Nestle"
                value={formData.brand}
                onChangeText={(v) => handleInputChange('brand', v)}
              />
            </View>
          </View>
        )}
        
        <TouchableOpacity style={styles.pickerButton} onPress={() => setCatModalVisible(true)}>
          <Text style={styles.pickerLabel}>Category *</Text>
          <View style={styles.pickerContent}>
            <Text style={[styles.pickerText, !selectedCategory && { color: Colors.gray }]}>
              {selectedCategory ? selectedCategory.name : 'Select Category'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={Colors.gray} />
          </View>
        </TouchableOpacity>

        <Input
          label={isRestaurant ? "Culinary Notes / Description" : "Description"}
          placeholder={isFarmer ? "Describe your crop quality, field location, etc..." : (isRestaurant ? "Describe the taste, ingredients, and preparation..." : "Brief description of the product")}
          value={formData.description}
          onChangeText={(v) => handleInputChange('description', v)}
          multiline
        />

        <Text style={[styles.sectionTitle, { marginTop: 20, color: themeColor }]}>
          {isFarmer ? 'Pricing & Listing' : 'Pricing & Inventory'}
        </Text>
        <View style={styles.row}>
          {!isFarmer && (
            <View style={{ flex: 1, marginRight: 8 }}>
              <Input
                label="MRP (₹)"
                placeholder="0.00"
                value={formData.mrp}
                onChangeText={(v) => handleInputChange('mrp', v)}
                keyboardType="numeric"
              />
            </View>
          )}
          <View style={{ flex: 1, marginLeft: !isFarmer ? 8 : 0 }}>
            <Input
              label={isFarmer ? "Selling Price (₹) *" : "Sale Price (₹) *"}
              placeholder="0"
              value={formData.price}
              onChangeText={(v) => handleInputChange('price', v)}
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <TouchableOpacity style={styles.pickerButton} onPress={() => setUnitModalVisible(true)}>
              <Text style={styles.pickerLabel}>Unit *</Text>
              <View style={styles.pickerContent}>
                <Text style={styles.pickerText}>
                  {formData.unit}
                </Text>
                <Ionicons name="chevron-down" size={20} color={Colors.gray} />
              </View>
            </TouchableOpacity>
          </View>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Input
              label={isFarmer ? "Current Stock *" : (isRestaurant ? "Availability Count *" : "Stock Qty *")}
              placeholder="0"
              value={formData.stock}
              onChangeText={(v) => handleInputChange('stock', v)}
              keyboardType="numeric"
            />
          </View>
        </View>

        {!isFarmer && (
          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Input
                label="Stock Alert Pivot"
                value={formData.lowStockThreshold}
                onChangeText={(v) => handleInputChange('lowStockThreshold', v)}
                keyboardType="numeric"
              />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Input
                label="GST Application (%)"
                placeholder="0.00"
                value={formData.gstPercentage}
                onChangeText={(v) => handleInputChange('gstPercentage', v)}
                keyboardType="numeric"
              />
            </View>
          </View>
        )}

        <Button
          title={isEditing 
            ? (isFarmer ? 'Save Harvest Changes' : (isRestaurant ? 'Update Menu Item' : 'Update Product')) 
            : (isFarmer ? 'Submit for Official Verification' : (isRestaurant ? 'Add to Menu' : 'Add Product'))}
          onPress={handleSave}
          loading={loading}
          style={[styles.saveButton, { backgroundColor: themeColor }]}
        />
      </View>

      {/* Category Modal */}
      <Modal visible={catModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Category</Text>
              <TouchableOpacity onPress={() => setCatModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={categories}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={styles.catItem}
                  onPress={() => {
                    setSelectedCategory(item);
                    handleInputChange('categoryId', item.id);
                    setCatModalVisible(false);
                  }}
                >
                  <Text style={styles.catItemText}>{item.name}</Text>
                  {selectedCategory?.id === item.id && (
                    <Ionicons name="checkmark-circle" size={20} color={themeColor} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Unit Modal */}
      <Modal visible={unitModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Unit</Text>
              <TouchableOpacity onPress={() => setUnitModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={UNIT_OPTIONS}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={styles.catItem}
                  onPress={() => {
                    handleInputChange('unit', item.value);
                    setUnitModalVisible(false);
                  }}
                >
                  <Text style={styles.catItemText}>{item.label}</Text>
                  {formData.unit === item.value && (
                    <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingBottom: 40 },
  header: { padding: 20, paddingBottom: 10, borderBottomLeftRadius: 25, borderBottomRightRadius: 25 },
  mainTitle: { fontSize: 26, fontFamily: Typography.fontFamily.bold, marginBottom: 4 },
  imageSection: { padding: 20, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  sectionTitle: { fontSize: 13, fontFamily: Typography.fontFamily.bold, marginBottom: 15, textTransform: 'uppercase', letterSpacing: 1 },
  imageScroll: { flexDirection: 'row' },
  imageWrapper: { position: 'relative', marginRight: 15 },
  productImage: { width: 110, height: 110, borderRadius: 20, borderWidth: 1, borderColor: '#F0F7F4' },
  removeImage: { position: 'absolute', top: -10, right: -10, zIndex: 1, backgroundColor: Colors.white, borderRadius: 12 },
  addImageButton: { width: 110, height: 110, borderRadius: 20, backgroundColor: '#F9FAFB', justifyContent: 'center', alignItems: 'center', borderStyle: 'dashed', borderWidth: 2, borderColor: Colors.border },
  addImageText: { fontSize: 11, color: Colors.gray, marginTop: 6, fontFamily: Typography.fontFamily.bold },
  hintText: { fontSize: 11, color: Colors.gray, marginTop: 12, fontStyle: 'italic', fontFamily: Typography.fontFamily.medium },
  form: { padding: 20 },
  row: { flexDirection: 'row', gap: 15 },
  pickerButton: { marginBottom: 20 },
  pickerLabel: { fontSize: 14, fontFamily: Typography.fontFamily.bold, color: Colors.text, marginBottom: 10 },
  pickerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F9FAFB', borderWidth: 1.5, borderColor: '#F0F7F4', borderRadius: 15, paddingHorizontal: 16, height: 56 },
  pickerText: { fontSize: 16, fontFamily: Typography.fontFamily.medium, color: Colors.secondary },
  saveButton: { marginTop: 30, height: 60, borderRadius: 18, elevation: 5 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: 35, borderTopRightRadius: 35, padding: 25, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  modalTitle: { fontSize: 22, fontFamily: Typography.fontFamily.bold, color: Colors.secondary },
  catItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: '#F0F7F4' },
  catItemText: { fontSize: 16, fontFamily: Typography.fontFamily.medium, color: Colors.secondary },
  parentNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    margin: 20,
    marginBottom: 0,
    borderRadius: 15,
    borderLeftWidth: 5,
  },
  parentNoticeText: {
    fontSize: 13,
    color: Colors.text,
    marginLeft: 10,
    fontFamily: Typography.fontFamily.medium,
  },
});

export default AddProductScreen;
