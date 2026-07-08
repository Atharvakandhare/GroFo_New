import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  TouchableOpacity,
  Image,
  Alert,
  StatusBar
} from 'react-native';
import { Colors, Typography } from '../../theme/colors';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { useAuth } from '../../context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import FrostedCard from '../../components/FrostedCard';
import PremiumButton from '../../components/PremiumButton';

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter email and password');
      return;
    }

    setLoading(true);
    const result = await login(email, password);
    setLoading(false);

    if (!result.success) {
      Alert.alert('Login Failed', result.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.logoBadge}>
              <Ionicons name="leaf" size={32} color={Colors.white} />
            </View>
            <Text style={styles.title}>GroFo <Text style={{ color: Colors.primary }}>Partner</Text></Text>
            <Text style={styles.subtitle}>Empowering the grocery ecosystem through digital excellence.</Text>
          </View>

          <FrostedCard style={styles.card} intensity={0.9}>
            <View style={styles.form}>
              <Input
                label="Registered Email"
                placeholder="merchant@grofo.com"
                icon="mail-outline"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Input
                label="Secure Password"
                placeholder="••••••••"
                icon="lock-closed-outline"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />

              <TouchableOpacity style={styles.forgotPassword}>
                <Text style={styles.forgotPasswordText}>Recover Password?</Text>
              </TouchableOpacity>

              <PremiumButton
                title={loading ? "Authenticating..." : "Access Dashboard"}
                onPress={handleLogin}
                style={styles.loginButton}
              />

              <View style={styles.footer}>
                <Text style={styles.footerText}>New to the ecosystem? </Text>
                <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                  <Text style={styles.registerLink}>Join as Partner</Text>
                </TouchableOpacity>
              </View>
            </View>
          </FrostedCard>

          <View style={styles.bottomBranding}>
             <View style={styles.securityBadge}>
                <Ionicons name="shield-checkmark" size={14} color={Colors.success} />
                <Text style={styles.securityText}>SECURE PARTNER GATEWAY</Text>
             </View>
             <Text style={styles.copyrightText}>© 2026 GroFo Technologies. Premium Partner Experience.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 60,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logoBadge: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    elevation: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  title: {
    fontSize: 28,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLighter,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 10,
  },
  card: {
    padding: 32,
    borderRadius: 32,
  },
  form: {
    width: '100%',
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 32,
    marginTop: 4,
  },
  forgotPasswordText: {
    fontSize: 13,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.textLighter,
  },
  loginButton: {
    borderRadius: 18,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  footerText: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLighter,
  },
  registerLink: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.primary,
  },
  bottomBranding: {
    marginTop: 48,
    alignItems: 'center',
    gap: 12,
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 100,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  securityText: {
    fontSize: 10,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.textLighter,
    letterSpacing: 1,
  },
  copyrightText: {
    fontSize: 11,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.textLighter,
    opacity: 0.8,
  },
});

export default LoginScreen;
