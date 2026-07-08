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

const ProductDetailScreen = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { productId } = route.params;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState([]);
  const [catModalVisible, setCatModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const { user } = apiClient; // Assuming user info is available or from context
  // Let's use useAuth if available
  const { user: authUser } = require('../../context/AuthContext').useAuth();
  const isFarmer = authUser?.role === 'FARMER';
  const themeColor = isFarmer ? Colors.success : Colors.primary;

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    categoryId: '',
    price: '',
    mrp: '',
    unit: '',
    unitQuantity: '',
    stock: '',
    lowStockThreshold: '',
    images: [],
    isAvailable: true,
    parentId: null,
    parentProduct: null,
    variantProducts: []
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        apiClient.post(`/api/grocery/products/${productId}`),
        apiClient.post('/api/grocery/categories')
      ]);

      if (catRes.data.success) {
        setCategories(catRes.data.categories || []);
      }

      if (prodRes.data.success) {
        const p = prodRes.data.product;
        setFormData({
          name: p.name || '',
          description: p.description || '',
          categoryId: p.categoryId || '',
          price: p.price?.toString() || '',
          mrp: p.mrp?.toString() || '',
          unit: p.unit || '',
          unitQuantity: p.unitQuantity?.toString() || '',
          stock: p.stock?.toString() || '0',
          lowStockThreshold: p.lowStockThreshold?.toString() || '5',
          images: p.images || [],
          isAvailable: p.isAvailable,
          parentId: p.parentId,
          parentProduct: p.parentProduct,
          variantProducts: p.variantProducts || []
        });
        
        const cat = (catRes.data.categories || []).find(c => c.id === p.categoryId);
        if (cat) setSelectedCategory(cat);
      }
    } catch (error) {
      console.error('Error fetching details:', error);
      Alert.alert('Error', 'Failed to load product details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleInputChange = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const pickImage = async () => {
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
      setSaving(true);
      
      // Since backend image upload route is commented out, mock successful response locally
      const response = {
        data: {
          success: true,
          imageUrl: uri // Keep local URI for preview
        }
      };

      if (response.data.success) {
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, response.data.imageUrl]
        }));
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to upload image');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!formData.name || !formData.price || !formData.categoryId) {
      Alert.alert('Error', 'Name, Price and Category are required');
      return;
    }

    try {
      setSaving(true);
      const response = await apiClient.post(`/api/grocery/products/${productId}/update`, formData);
      if (response.data.success) {
        Alert.alert('Success', 'Product updated successfully!');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update product');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Product',
      'Are you sure you want to remove this product from your inventory?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await apiClient.post(`/api/grocery/products/${productId}/delete`);
              if (response.data.success) {
                navigation.goBack();
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete product');
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={themeColor} />
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
    >
      {formData.parentProduct && (
        <TouchableOpacity 
          style={[styles.parentBanner, { backgroundColor: themeColor }]}
          onPress={() => navigation.push('ProductDetail', { productId: formData.parentId })}
        >
          <Ionicons name="link" size={16} color={Colors.white} />
          <Text style={styles.parentBannerText}>
             {isFarmer ? 'Variety of: ' : 'Variant of: '}<Text style={{ fontFamily: Typography.fontFamily.bold }}>{formData.parentProduct.name}</Text>
          </Text>
          <Ionicons name="chevron-forward" size={16} color={Colors.white} />
        </TouchableOpacity>
      )}

      <View style={styles.imageSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageScroll}>
          {formData.images.map((img, index) => (
            <View key={index} style={styles.imageWrapper}>
              <Image source={{ uri: getImageUrl(img) }} style={styles.productImage} />
              <TouchableOpacity style={styles.removeImage} onPress={() => removeImage(index)}>
                <Ionicons name="close-circle" size={24} color={Colors.error} />
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity style={styles.addImageButton} onPress={pickImage}>
            <Ionicons name="add" size={40} color={Colors.gray} />
          </TouchableOpacity>
        </ScrollView>
      </View>

      <View style={styles.form}>
        <Input
          label={isFarmer ? "Crop / Produce Name *" : "Product Name *"}
          value={formData.name}
          onChangeText={(v) => handleInputChange('name', v)}
          icon={isFarmer ? "leaf" : "cube"}
        />
        
        <TouchableOpacity style={styles.pickerButton} onPress={() => setCatModalVisible(true)}>
          <Text style={styles.pickerLabel}>Category *</Text>
          <View style={styles.pickerContent}>
            <Text style={styles.pickerText}>{selectedCategory ? selectedCategory.name : 'Select Category'}</Text>
            <Ionicons name="chevron-down" size={20} color={Colors.gray} />
          </View>
        </TouchableOpacity>

        <Input
          label="Description"
          value={formData.description}
          onChangeText={(v) => handleInputChange('description', v)}
          multiline
        />

        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Input
              label="MRP (₹)"
              value={formData.mrp}
              onChangeText={(v) => handleInputChange('mrp', v)}
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Input
              label="Price (₹) *"
              value={formData.price}
              onChangeText={(v) => handleInputChange('price', v)}
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Input
              label="Stock"
              value={formData.stock}
              onChangeText={(v) => handleInputChange('stock', v)}
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Input
              label="Unit"
              value={formData.unit}
              onChangeText={(v) => handleInputChange('unit', v)}
            />
          </View>
        </View>

        <Button
          title={isFarmer ? "Update Crop Info" : "Update Product"}
          onPress={handleUpdate}
          loading={saving}
          style={[styles.saveButton, { backgroundColor: themeColor }]}
        />

        <TouchableOpacity 
          style={styles.deleteButton}
          onPress={handleDelete}
        >
          <Text style={styles.deleteText}>Remove from inventory</Text>
        </TouchableOpacity>

        {formData.variantProducts.length > 0 && (
          <View style={styles.variantsSection}>
            <View style={styles.variantsHeader}>
                <Text style={[styles.variantsTitle, { color: themeColor }]}>
                  {isFarmer ? 'Produce Varieties' : 'Product Variants'} ({formData.variantProducts.length})
                </Text>
                <TouchableOpacity 
                  style={styles.addVariantInline}
                  onPress={() => navigation.navigate('AddProduct', { parentId: productId, parentName: formData.name })}
                >
                    <Ionicons name="add-circle" size={16} color={themeColor} />
                    <Text style={[styles.addVariantInlineText, { color: themeColor }]}>Add New</Text>
                </TouchableOpacity>
            </View>
            {formData.variantProducts.map(variant => (
                <TouchableOpacity 
                  key={variant.id} 
                  style={styles.variantItem}
                  onPress={() => navigation.push('ProductDetail', { productId: variant.id })}
                >
                    <Image 
                      source={{ uri: getImageUrl(variant.images?.[0]) }} 
                      style={styles.variantThumb} 
                    />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.variantName}>{variant.name}</Text>
                        <Text style={styles.variantInfo}>₹{variant.price} • {variant.stock} in stock</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={Colors.gray} />
                </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      <Modal visible={catModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalHeader}>Select Category</Text>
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
                  {selectedCategory?.id === item.id && <Ionicons name="checkmark" size={20} color={Colors.primary} />}
                </TouchableOpacity>
              )}
            />
            <Button title="Close" onPress={() => setCatModalVisible(false)} type="outline" style={{ marginTop: 10 }} />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingBottom: 40 },
  imageSection: { padding: 20, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border },
  imageScroll: { flexDirection: 'row' },
  imageWrapper: { marginRight: 15, position: 'relative' },
  productImage: { width: 120, height: 120, borderRadius: 12 },
  removeImage: { position: 'absolute', top: -10, right: -10 },
  addImageButton: { width: 120, height: 120, borderRadius: 12, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center', borderStyle: 'dashed', borderWidth: 1, borderColor: '#ccc' },
  form: { padding: 20 },
  row: { flexDirection: 'row' },
  pickerButton: { marginBottom: 20 },
  pickerLabel: { fontSize: 14, fontFamily: Typography.fontFamily.medium, color: Colors.text, marginBottom: 8 },
  pickerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: Colors.border, borderRadius: 12, paddingHorizontal: 16, height: 56 },
  pickerText: { fontSize: 16 },
  saveButton: { marginTop: 24 },
  deleteButton: { marginTop: 20, alignItems: 'center' },
  deleteText: { color: Colors.error, fontFamily: Typography.fontFamily.bold },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: Colors.white, borderRadius: 20, padding: 20, maxHeight: '80%' },
  modalHeader: { fontSize: 18, fontFamily: Typography.fontFamily.bold, marginBottom: 15 },
  catItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
  catItemText: { fontSize: 16 },
  parentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    padding: 12,
    margin: 10,
    borderRadius: 8,
  },
  parentBannerText: {
    flex: 1,
    color: Colors.white,
    marginLeft: 8,
    fontSize: 12,
  },
  variantsSection: {
    marginTop: 32,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  variantsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  variantsTitle: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.primary,
    textTransform: 'uppercase',
  },
  addVariantInline: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addVariantInlineText: {
    fontSize: 12,
    color: Colors.primary,
    fontFamily: Typography.fontFamily.bold,
    marginLeft: 4,
  },
  variantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  variantThumb: {
    width: 40,
    height: 40,
    borderRadius: 8,
  },
  variantName: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.text,
  },
  variantInfo: {
    fontSize: 11,
    color: Colors.gray,
    marginTop: 2,
  },
});

export default ProductDetailScreen;
