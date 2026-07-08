import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { Colors, Typography } from '../../theme/colors';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';

const FarmOnboardingScreen = ({ navigation }) => {
  const { user, logout } = useAuth();
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    phone: user?.phone || '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    description: '',
    email: user?.email || '',
    storeCategory: 'FARM',
  });

  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const checkExistingStore = async () => {
      try {
        const response = await apiClient.post('/api/grocery/stores/me/store');
        if (response.data.success && response.data.store) {
          // If store exists but user is unverified (handled by AppNavigator), show Pending
          navigation.replace('Pending');
        }
      } catch (error) {
        // 404 is expected if no store
        console.log('No existing store found');
      } finally {
        setLoading(false);
      }
    };
    checkExistingStore();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={Colors.success} />
      </View>
    );
  }

  const handleInputChange = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    const mandatory = ['name', 'phone', 'address', 'city', 'state', 'pincode'];
    for (const field of mandatory) {
      if (!formData[field]) {
        Alert.alert('Validation Error', `${field.charAt(0).toUpperCase() + field.slice(1)} is required.`);
        return;
      }
    }

    try {
      setSaving(true);
      const response = await apiClient.post('/api/grocery/stores/register', formData);

      if (response.data.success) {
        Alert.alert('Success', 'Farm registered successfully! Pending admin approval.');
        navigation.replace('Pending');
      }
    } catch (error) {
      console.error('Store registration error:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to register farm');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={[Colors.success, '#065F46']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerContent}>
            <View style={styles.titleRow}>
              <Text style={styles.title}>Onboard Your Farm</Text>
              <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
                <Ionicons name="log-out-outline" size={24} color={Colors.white} />
              </TouchableOpacity>
            </View>
            <Text style={styles.subtitle}>Initialize your digital harvest presence on GroFo</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.formCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="leaf" size={20} color={Colors.success} />
            <Text style={styles.sectionTitle}>Farm Identity</Text>
          </View>

          <Input
            label="Farm / Business Name *"
            placeholder="Ex: Green Valley Farms"
            value={formData.name}
            onChangeText={(v) => handleInputChange('name', v)}
          />

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Input
                label="Farmer Phone *"
                placeholder="Support Number"
                value={formData.phone}
                onChangeText={(v) => handleInputChange('phone', v)}
                keyboardType="phone-pad"
              />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Input
                label="Support Email"
                placeholder="Optional"
                value={formData.email}
                onChangeText={(v) => handleInputChange('email', v)}
                keyboardType="email-address"
              />
            </View>
          </View>

          <View style={[styles.sectionHeader, { marginTop: 20 }]}>
            <Ionicons name="location" size={20} color={Colors.success} />
            <Text style={styles.sectionTitle}>Location Details</Text>
          </View>

          <Input
            label="Farm Address *"
            placeholder="Building, Area, Landmark"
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

          <View style={[styles.sectionHeader, { marginTop: 20 }]}>
            <Ionicons name="information-circle" size={20} color={Colors.success} />
            <Text style={styles.sectionTitle}>Additional Info</Text>
          </View>

          <Input
            label="Farm Description"
            placeholder="Describe your quality crops and farming practices..."
            value={formData.description}
            onChangeText={(v) => handleInputChange('description', v)}
            multiline
          />

          <Button
            title="Register Farm Profile"
            onPress={handleSave}
            loading={saving}
            style={styles.saveButton}
          />
          
          <Text style={styles.footerNote}>
            * You will be able to access the full dashboard once your account and farm details are verified by the Admin.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingBottom: 40,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.white,
  },
  logoutBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  subtitle: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.medium,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 8,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: -20,
    paddingBottom: 40,
  },
  formCard: {
    backgroundColor: Colors.white,
    borderRadius: 24,
    padding: 24,
    marginTop: -30,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
    marginLeft: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  row: { flexDirection: 'row' },
  saveButton: {
    marginTop: 20,
    backgroundColor: Colors.success,
  },
  footerNote: {
    marginTop: 20,
    fontSize: 11,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.gray,
    textAlign: 'center',
    lineHeight: 16,
  },
});

export default FarmOnboardingScreen;
