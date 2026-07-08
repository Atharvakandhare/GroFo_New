import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  TouchableOpacity,
  Alert,
  StatusBar
} from 'react-native';
import { Colors, Typography } from '../../theme/colors';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Store, Utensils, Leaf, ArrowLeft, ShieldCheck, Mail, Lock, User as UserIcon, Briefcase } from 'lucide-react-native';
import apiClient from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';
import FrostedCard from '../../components/FrostedCard';
import PremiumButton from '../../components/PremiumButton';

import { LinearGradient } from 'expo-linear-gradient';

const RegisterScreen = ({ navigation }) => {
  const [partnerType, setPartnerType] = useState('GROCERY'); // GROCERY, RESTAURANT, FARMER
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [storeName, setStoreName] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();

  const handleRegister = async () => {
    if (!name || !email || !password || !storeName) {
      Alert.alert('Incomplete Details', 'Please fill in all fields to establish your partner profile.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Security Note', 'Password must be at least 6 characters for partner security.');
      return;
    }

    setLoading(true);
    try {
      // Logic: GROCERY & RESTAURANT are OWNER role, FARMER is FARMER role
      const role = partnerType === 'FARMER' ? 'FARMER' : 'OWNER';
      
      const response = await register({
        name,
        email,
        password,
        role,
        // storeName is handled in the onboarding step but passed here for consistency
        storeName
      });

      if (response.success) {
        // Success handled by AuthContext state which triggers AppNavigator navigation
      } else {
        Alert.alert('Registration Failed', response.message);
      }
    } catch (error) {
      console.error('Registration error:', error);
      Alert.alert('Connection Error', 'Unable to reach GroFo servers. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getThemeColor = () => {
    if (partnerType === 'FARMER') return Colors.success;
    if (partnerType === 'RESTAURANT') return Colors.restaurant.primary;
    return Colors.primary;
  };

  const themeColor = getThemeColor();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      <LinearGradient
        colors={[Colors.secondary, '#0F172A']}
        style={styles.heroGradient}
      >
        <SafeAreaView style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <ArrowLeft size={22} color={Colors.white} />
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={styles.title}>Partner Onboarding</Text>
            <Text style={styles.subtitle}>Join the premium digital ecosystem for groceries and fresh produce.</Text>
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
          style={styles.scrollView}
        >
          <FrostedCard style={styles.formCard} intensity={0.95}>
            <Text style={styles.sectionTitle}>Select Partnership Type</Text>
            <View style={styles.roleGrid}>
              <TouchableOpacity 
                style={[styles.roleCard, partnerType === 'GROCERY' && styles.roleCardActive]} 
                onPress={() => setPartnerType('GROCERY')}
                activeOpacity={0.8}
              >
                <View style={[styles.roleIconBox, partnerType === 'GROCERY' && styles.roleIconBoxActive]}>
                  <Store size={22} color={partnerType === 'GROCERY' ? Colors.white : Colors.gray} />
                </View>
                <Text style={[styles.roleLabel, partnerType === 'GROCERY' && styles.roleLabelActive]}>Grocery</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.roleCard, partnerType === 'RESTAURANT' && styles.roleCardActiveRest]} 
                onPress={() => setPartnerType('RESTAURANT')}
                activeOpacity={0.8}
              >
                <View style={[styles.roleIconBox, partnerType === 'RESTAURANT' && styles.roleIconBoxActiveRest]}>
                  <Utensils size={22} color={partnerType === 'RESTAURANT' ? Colors.white : Colors.gray} />
                </View>
                <Text style={[styles.roleLabel, partnerType === 'RESTAURANT' && styles.roleLabelActiveRest]}>Restaurant</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.roleCard, partnerType === 'FARMER' && styles.roleCardActiveSuccess]} 
                onPress={() => setPartnerType('FARMER')}
                activeOpacity={0.8}
              >
                <View style={[styles.roleIconBox, partnerType === 'FARMER' && styles.roleIconBoxActiveSuccess]}>
                  <Leaf size={22} color={partnerType === 'FARMER' ? Colors.white : Colors.gray} />
                </View>
                <Text style={[styles.roleLabel, partnerType === 'FARMER' && styles.roleLabelActiveSuccess]}>Farmer</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Input
                label="Partner Legal Name"
                placeholder="Ex: Rajesh Kumar"
                icon="person-outline"
                value={name}
                onChangeText={setName}
              />

              <Input
                label="Registered Business Email"
                placeholder="rajesh@grofo.com"
                icon="mail-outline"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Input
                label={partnerType === 'FARMER' ? "Agricultural Segment Name" : "Business Nomenclature"}
                placeholder={`Ex: Green ${partnerType === 'FARMER' ? 'Valley' : (partnerType === 'RESTAURANT' ? 'Kitchen' : 'Market')}`}
                icon="business-outline"
                value={storeName}
                onChangeText={setStoreName}
              />

              <Input
                label="Secure Master Password"
                placeholder="Minimum 6 characters"
                icon="lock-closed-outline"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>

            <PremiumButton
              title={loading ? "Establishing Profile..." : "Create Partner Account"}
              onPress={handleRegister}
              style={[
                styles.registerBtn, 
                { backgroundColor: themeColor }
              ]}
            />

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already part of GroFo? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={[styles.loginLink, { color: themeColor }]}>Login Here</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.securitySeal}>
               <ShieldCheck size={14} color={Colors.success} />
               <Text style={styles.securityText}>AES-256 ENCRYPTED GATEWAY</Text>
            </View>
          </FrostedCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  heroGradient: {
    paddingTop: Platform.OS === 'ios' ? 0 : 20,
    paddingBottom: 60,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  header: {
    paddingHorizontal: 24,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerText: {
    marginTop: 10,
  },
  title: {
    fontSize: 32,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.white,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.medium,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 8,
    lineHeight: 20,
  },
  keyboardView: {
    flex: 1,
    marginTop: -40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  formCard: {
    backgroundColor: Colors.white,
    borderRadius: 32,
    padding: 24,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
    marginBottom: 16,
  },
  roleGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 12,
  },
  roleCard: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  roleCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight + '20',
  },
  roleCardActiveRest: {
    borderColor: Colors.restaurant.primary,
    backgroundColor: Colors.restaurantGlow,
  },
  roleCardActiveSuccess: {
    borderColor: Colors.success,
    backgroundColor: Colors.emeraldGlow,
  },
  roleIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  roleIconBoxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  roleIconBoxActiveRest: {
    backgroundColor: Colors.restaurant.primary,
    borderColor: Colors.restaurant.primary,
  },
  roleIconBoxActiveSuccess: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  roleLabel: {
    fontSize: 11,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.textLighter,
  },
  roleLabelActive: {
    color: Colors.primary,
  },
  roleLabelActiveRest: {
    color: Colors.restaurant.primary,
  },
  roleLabelActiveSuccess: {
    color: Colors.success,
  },
  inputGroup: {
    marginBottom: 20,
  },
  registerBtn: {
    borderRadius: 18,
    marginTop: 10,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 20,
  },
  footerText: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLighter,
  },
  loginLink: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.bold,
  },
  securitySeal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 24,
    opacity: 0.6,
  },
  securityText: {
    fontSize: 9,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.textLighter,
    letterSpacing: 1,
  },
});

export default RegisterScreen;
