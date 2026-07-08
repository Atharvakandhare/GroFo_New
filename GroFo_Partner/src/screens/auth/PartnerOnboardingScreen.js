import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Colors, Typography } from '../../theme/colors';
import Input from '../../components/Input';
import PremiumButton from '../../components/PremiumButton';
import { Store, Utensils, Leaf, MapPin, Phone, Info, CheckCircle2, BadgeCheck, Camera } from 'lucide-react-native';
import apiClient from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import FrostedCard from '../../components/FrostedCard';

const PartnerOnboardingScreen = () => {
  const { user, logout, refreshUser } = useAuth();
  const [saving, setSaving] = useState(false);
  
  // Logic to determine type if not explicitly passed (e.g. from a previous state)
  // For now we'll let them confirm it here as well for better UX
  const [storeCategory, setStoreCategory] = useState(user?.role === 'FARMER' ? 'FARM' : 'GROCERY');

  const [formData, setFormData] = useState({
    name: '',
    phone: user?.phone || '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    description: '',
    email: user?.email || '',
    storeCategory: storeCategory,
  });

  const handleInputChange = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    const mandatory = ['name', 'phone', 'address', 'city', 'state', 'pincode'];
    for (const field of mandatory) {
      if (!formData[field]) {
        Alert.alert('Required Field', `${field.charAt(0).toUpperCase() + field.slice(1)} is necessary for your business profile.`);
        return;
      }
    }

    try {
      setSaving(true);
      const payload = { ...formData, storeCategory };
      const response = await apiClient.post('/api/grocery/stores/register', payload);

      if (response.data.success) {
        Alert.alert('Success', 'Your business profile has been registered! Redirecting to dashboard...');
        await refreshUser(); // This will update the auth state and AppNavigator will switch to Main
      }
    } catch (error) {
      console.error('Store registration error:', error);
      Alert.alert('Registration Error', error.response?.data?.message || 'Failed to establish business presence.');
    } finally {
      setSaving(false);
    }
  };

  const getThemeColor = () => {
    if (storeCategory === 'FARM') return Colors.success;
    if (storeCategory === 'RESTAURANT') return Colors.restaurant.primary;
    return Colors.primary;
  };

  const themeColor = getThemeColor();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <LinearGradient colors={[themeColor, '#0F172A']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerContent}>
            <View style={styles.titleRow}>
              <View>
                <Text style={styles.title}>Business Setup</Text>
                <Text style={styles.subtitle}>Finalize your digital presence on GroFo.</Text>
              </View>
              <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
                <Text style={styles.logoutText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <FrostedCard style={styles.formCard} intensity={0.98}>
            
            {user?.role === 'OWNER' && (
              <View style={styles.categorySelector}>
                <Text style={styles.sectionLabel}>Select Business Category</Text>
                <View style={styles.categoryRow}>
                  <TouchableOpacity 
                    style={[styles.catBtn, storeCategory === 'GROCERY' && styles.catBtnActive]} 
                    onPress={() => setStoreCategory('GROCERY')}
                  >
                    <Store size={18} color={storeCategory === 'GROCERY' ? Colors.white : Colors.textLighter} />
                    <Text style={[styles.catText, storeCategory === 'GROCERY' && styles.catTextActive]}>Grocery</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[styles.catBtn, storeCategory === 'RESTAURANT' && styles.catBtnActiveRest]} 
                    onPress={() => setStoreCategory('RESTAURANT')}
                  >
                    <Utensils size={18} color={storeCategory === 'RESTAURANT' ? Colors.white : Colors.textLighter} />
                    <Text style={[styles.catText, storeCategory === 'RESTAURANT' && styles.catTextActiveRest]}>Restaurant</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View style={styles.sectionHeader}>
               <BadgeCheck size={14} color={themeColor} />
               <Text style={[styles.sectionTitle, { color: themeColor }]}>Identity & Branding</Text>
            </View>

            <TouchableOpacity style={styles.brandingBox} activeOpacity={0.7}>
              <View style={styles.imagePlaceholder}>
                <Camera size={20} color={Colors.textLighter} />
              </View>
              <Text style={styles.imageLabel}>{storeCategory === 'FARM' ? 'Farm Profile Image' : 'Store Profile Image'}</Text>
            </TouchableOpacity>

            <Input
              label={storeCategory === 'FARM' ? "Agricultural Segment Name *" : "Business Nomenclature *"}
              placeholder="Ex: Green Valley Premium"
              icon="business-outline"
              value={formData.name}
              onChangeText={(v) => handleInputChange('name', v)}
            />

            <View style={styles.row}>
              <View style={styles.flex1}>
                <Input
                  label="Support Primary Line *"
                  placeholder="+91 XXXXX"
                  icon="call-outline"
                  value={formData.phone}
                  onChangeText={(v) => handleInputChange('phone', v)}
                  keyboardType="phone-pad"
                />
              </View>
              <View style={[styles.flex1, { marginLeft: 12 }]}>
                <Input
                  label="Official Email"
                  placeholder="Optional"
                  icon="mail-outline"
                  value={formData.email}
                  onChangeText={(v) => handleInputChange('email', v)}
                  keyboardType="email-address"
                />
              </View>
            </View>

            <Input
              label="Corporate Narrative"
              placeholder={storeCategory === 'FARM' 
                ? "Describe your harvesting practices..." 
                : "Brief summary of your store's offerings..."
              }
              icon="information-circle-outline"
              value={formData.description}
              onChangeText={(v) => handleInputChange('description', v)}
              multiline
            />

            <View style={[styles.sectionHeader, { marginTop: 24 }]}>
               <MapPin size={14} color={themeColor} />
               <Text style={[styles.sectionTitle, { color: themeColor }]}>Geographic Hub</Text>
            </View>

            <Input
              label="Stationary Address *"
              placeholder="Unit No, Building, Landmark..."
              icon="location-outline"
              value={formData.address}
              onChangeText={(v) => handleInputChange('address', v)}
              multiline
            />

            <View style={styles.row}>
              <View style={styles.flex1}>
                <Input
                  label="Operational City *"
                  placeholder="Bangalore"
                  value={formData.city}
                  onChangeText={(v) => handleInputChange('city', v)}
                />
              </View>
              <View style={[styles.flex1, { marginLeft: 12 }]}>
                <Input
                  label="Zip Code *"
                  placeholder="560XXX"
                  value={formData.pincode}
                  onChangeText={(v) => handleInputChange('pincode', v)}
                  keyboardType="number-pad"
                />
              </View>
            </View>

            <Input
              label="Operational State *"
              placeholder="Karnataka"
              value={formData.state}
              onChangeText={(v) => handleInputChange('state', v)}
            />

            <PremiumButton
              title={storeCategory === 'FARM' ? "Establish Farm Presence" : "Establish Business Presence"}
              onPress={handleSave}
              loading={saving}
              style={[styles.saveButton, { backgroundColor: themeColor }]}
            />
            
            <View style={styles.securityNote}>
              <CheckCircle2 size={12} color={Colors.success} />
              <Text style={styles.footerNote}>
                Enterprise-grade security. Verified profile enables priority listing.
              </Text>
            </View>
          </FrostedCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingBottom: 60,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 26,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.white,
    letterSpacing: -0.5,
  },
  logoutBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  logoutText: {
    color: Colors.white,
    fontSize: 12,
    fontFamily: Typography.fontFamily.bold,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: Typography.fontFamily.medium,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
  },
  keyboardView: {
    flex: 1,
    marginTop: -40,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  formCard: {
    padding: 24,
    borderRadius: 32,
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: Typography.fontFamily.bold,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  sectionLabel: {
    fontSize: 13,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
    marginBottom: 12,
  },
  categorySelector: {
    marginBottom: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  catBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    gap: 8,
  },
  catBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  catBtnActiveRest: {
    backgroundColor: Colors.restaurant.primary,
    borderColor: Colors.restaurant.primary,
  },
  catText: {
    fontSize: 13,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.textLighter,
  },
  catTextActive: {
    color: Colors.white,
  },
  catTextActiveRest: {
    color: Colors.white,
  },
  brandingBox: {
    alignItems: 'center',
    marginBottom: 24,
    padding: 12,
    backgroundColor: Colors.background,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
  },
  imagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  imageLabel: {
    fontSize: 9,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.textLighter,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  row: { 
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  flex1: {
    flex: 1,
  },
  saveButton: {
    marginTop: 24,
    borderRadius: 18,
    height: 56,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    gap: 6,
    opacity: 0.8,
  },
  footerNote: {
    fontSize: 10,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.gray,
    textAlign: 'center',
  },
});

export default PartnerOnboardingScreen;
