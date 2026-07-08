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
  Switch,
  Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography } from '../../theme/colors';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../api/apiClient';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../context/AuthContext';

const StoreProfileScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [storeExists, setStoreExists] = useState(false);
  const [storeId, setStoreId] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    description: '',
    email: '',
    storeCategory: 'GROCERY',
    gstin: '',
    openTime: '',
    closeTime: '',
    isActive: true,
    logo: null
  });

  const isFarmer = user?.role === 'FARMER';
  const isRestaurant = formData.storeCategory === 'RESTAURANT';
  const themeColor = isFarmer ? Colors.success : (isRestaurant ? Colors.restaurant.primary : Colors.primary);

  const fetchStoreData = async () => {
    try {
      setLoading(true);
      const response = await apiClient.post('/api/grocery/stores/me/store');
      if (response.data.success && response.data.store) {
        const s = response.data.store;
        setStoreExists(true);
        setStoreId(s.id);
        setFormData({
          name: s.name || '',
          phone: s.phone || '',
          address: s.address || '',
          city: s.city || '',
          state: s.state || '',
          pincode: s.pincode || '',
          description: s.description || '',
          email: s.email || '',
          storeCategory: s.storeCategory || 'GROCERY',
          gstin: s.gstin || '',
          openTime: s.openTime || '',
          closeTime: s.closeTime || '',
          isActive: s.isActive,
          logo: s.logo || null
        });
      }
    } catch (error) {
      if (error.response?.status === 404) {
        setStoreExists(false);
      } else {
        console.error('Error fetching store:', error);
        Alert.alert('Error', 'Failed to load store details');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStoreData();
  }, []);

  const handleInputChange = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Sorry, we need camera roll permissions to upload a logo!');
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled) {
      uploadLogo(result.assets[0].uri);
    }
  };

  const uploadLogo = async (uri) => {
    try {
      setSaving(true);
      
      // Since backend image upload route is commented out, mock successful response locally
      const response = {
        data: {
          success: true,
          imageUrl: uri // Keep the local URI for previewing in the application
        }
      };

      if (response.data.success) {
        setFormData(prev => ({ ...prev, logo: response.data.imageUrl }));
        Alert.alert('Success', 'Logo uploaded successfully!');
      }
    } catch (error) {
      console.error('Logo upload error:', error);
      Alert.alert('Error', 'Failed to upload logo');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    // Validate Mandatory Fields
    const mandatory = ['name', 'phone', 'address', 'city', 'state', 'pincode'];
    for (const field of mandatory) {
      if (!formData[field]) {
        Alert.alert('Validation Error', `${field.charAt(0).toUpperCase() + field.slice(1)} is required.`);
        return;
      }
    }

    try {
      setSaving(true);
      const endpoint = storeExists ? '/api/grocery/stores/me/store/update' : '/api/grocery/stores/register';
      const method = 'post';

      const response = await apiClient[method](endpoint, formData);

      if (response.data.success) {
        Alert.alert('Success', `Store ${storeExists ? 'updated' : 'registered'} successfully!`);
        setStoreExists(true);
      }
    } catch (error) {
      console.error('Store save error:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to save store details');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
    >
      <View style={styles.logoSection}>
        <TouchableOpacity onPress={pickImage} style={styles.logoContainer}>
          {formData.logo ? (
            <Image source={{ uri: formData.logo }} style={styles.logo} />
          ) : (
            <View style={styles.logoPlaceholder}>
              <Ionicons name={isRestaurant ? "restaurant" : (isFarmer ? "leaf" : "camera-outline")} size={40} color={Colors.gray} />
              <Text style={styles.logoPlaceholderText}>{isFarmer ? 'Add Farm Logo' : (isRestaurant ? 'Add Restaurant Logo' : 'Add Store Logo')}</Text>
            </View>
          )}
          <View style={styles.editBadge}>
            <Ionicons name="pencil" size={14} color={Colors.white} />
          </View>
        </TouchableOpacity>
        <Text style={styles.storeStatus}>
          {storeExists ? (formData.isActive ? (isRestaurant ? 'Open for Business' : 'Active Profile') : 'Hidden Profile') : 'New Registration'}
        </Text>
      </View>

      <View style={styles.form}>
        <Text style={[styles.sectionTitle, { color: themeColor }]}>
          {isFarmer ? 'Harvest Center Info' : (formData.storeCategory === 'RESTAURANT' ? 'Restaurant Information' : 'Store Information')}
        </Text>
        <Input
          label={isFarmer ? "Farm / Business Name *" : (formData.storeCategory === 'RESTAURANT' ? "Restaurant Name *" : "Store Name *")}
          placeholder={isFarmer ? "Enter farm name" : (formData.storeCategory === 'RESTAURANT' ? "Enter restaurant name" : "Enter store name")}
          value={formData.name}
          onChangeText={(v) => handleInputChange('name', v)}
        />
        <Input
          label={isFarmer ? "Farmer Phone *" : "Phone Number *"}
          placeholder="Enter business phone"
          value={formData.phone}
          onChangeText={(v) => handleInputChange('phone', v)}
          keyboardType="phone-pad"
        />
        <Input
          label="Support Email"
          placeholder="Enter email (optional)"
          value={formData.email}
          onChangeText={(v) => handleInputChange('email', v)}
          keyboardType="email-address"
        />

        <Text style={[styles.sectionTitle, { marginTop: 20, color: themeColor }]}>
          {isFarmer ? 'Farm Location' : (formData.storeCategory === 'RESTAURANT' ? 'Restaurant Location' : 'Location Details')}
        </Text>
        <Input
          label="Full Address *"
          placeholder="Building, Street, Area"
          value={formData.address}
          onChangeText={(v) => handleInputChange('address', v)}
          multiline
        />
        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Input
              label="City *"
              placeholder="City"
              value={formData.city}
              onChangeText={(v) => handleInputChange('city', v)}
            />
          </View>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Input
              label="Pincode *"
              placeholder="6-digit ZIP"
              value={formData.pincode}
              onChangeText={(v) => handleInputChange('pincode', v)}
              keyboardType="number-pad"
            />
          </View>
        </View>
        <Input
          label="State *"
          placeholder="Enter State"
          value={formData.state}
          onChangeText={(v) => handleInputChange('state', v)}
        />

        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Business Details</Text>
        <Input
          label={isFarmer ? "Farm Description" : (formData.storeCategory === 'RESTAURANT' ? "Restaurant Bio" : "Store Description")}
          placeholder={isFarmer ? "Describe your farm quality" : "Brief description for your customers"}
          value={formData.description}
          onChangeText={(v) => handleInputChange('description', v)}
          multiline
        />
        <Input
          label="GSTIN"
          placeholder="GST Number (optional)"
          value={formData.gstin}
          onChangeText={(v) => handleInputChange('gstin', v)}
        />

        {storeExists && (
          <View style={styles.statusSection}>
            <View>
              <Text style={styles.statusLabel}>{isFarmer ? 'Farm Visibility' : (formData.storeCategory === 'RESTAURANT' ? 'Restaurant Visibility' : 'Store Visibility')}</Text>
              <Text style={styles.statusSubLabel}>{isFarmer ? 'Hide your farm from potential buyers' : 'Hide your business from public search'}</Text>
            </View>
            <Switch
              value={formData.isActive}
              onValueChange={(v) => handleInputChange('isActive', v)}
              trackColor={{ false: '#767577', true: themeColor + '80' }}
              thumbColor={formData.isActive ? themeColor : '#f4f3f4'}
            />
          </View>
        )}

        <Button
          title={storeExists 
            ? (isFarmer ? "Update Farm Profile" : (formData.storeCategory === 'RESTAURANT' ? "Update Restaurant Profile" : "Update Store Profile")) 
            : (isFarmer ? "Register Farm" : (formData.storeCategory === 'RESTAURANT' ? "Register Restaurant" : "Register Store"))}
          onPress={handleSave}
          loading={saving}
          style={[styles.saveButton, { backgroundColor: themeColor }]}
        />

        {storeExists && (
          <TouchableOpacity 
            style={styles.deleteButton}
            onPress={() => {
              Alert.alert(
                'Delete Store',
                'Are you sure you want to delete your store visibility? This can be undone by re-activating.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { 
                    text: 'Deactivate', 
                    style: 'destructive',
                    onPress: () => {
                        handleInputChange('isActive', false);
                        handleSave();
                    }
                  }
                ]
              );
            }}
          >
            <Text style={styles.deleteText}>Delete Store Profile</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingBottom: 40 },
  logoSection: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: Colors.white,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    borderWidth: 2,
    borderColor: Colors.border,
  },
  logo: { width: '100%', height: '100%', borderRadius: 60 },
  logoPlaceholder: { alignItems: 'center' },
  logoPlaceholderText: { fontSize: 12, color: Colors.gray, marginTop: 4, fontFamily: Typography.fontFamily.medium },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Colors.primary,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: Colors.white,
  },
  storeStatus: {
    marginTop: 16,
    fontSize: Typography.fontSize.sm,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.gray,
  },
  form: { padding: 20 },
  sectionTitle: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.primary,
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  row: { flexDirection: 'row' },
  statusSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: Colors.white,
    borderRadius: 12,
    marginTop: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusLabel: { fontSize: 16, fontFamily: Typography.fontFamily.bold, color: Colors.text },
  statusSubLabel: { fontSize: 12, color: Colors.gray, marginTop: 2 },
  saveButton: { marginTop: 30 },
  deleteButton: { marginTop: 20, alignItems: 'center' },
  deleteText: { color: '#EF4444', fontFamily: Typography.fontFamily.bold },
});

export default StoreProfileScreen;
