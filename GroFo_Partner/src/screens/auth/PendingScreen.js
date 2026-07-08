import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Typography } from '../../theme/colors';
import Button from '../../components/Button';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const PendingScreen = () => {
  const { user, logout } = useAuth();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <LinearGradient
              colors={[Colors.successLight, '#D1FAE5']}
              style={styles.iconBackground}
            >
              <Ionicons name="time" size={60} color={Colors.success} />
            </LinearGradient>
            <View style={styles.badge}>
              <Ionicons name="shield-checkmark" size={20} color={Colors.white} />
            </View>
          </View>

          <Text style={styles.title}>Corporate Review in Progress</Text>
          <Text style={styles.subtitle}>
            Hello <Text style={styles.bold}>{user?.name}</Text>, your agricultural segment profile has been submitted for official GroFo verification.
          </Text>

          <View style={styles.statusCard}>
            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: Colors.success }]} />
              <View style={styles.statusInfo}>
                <Text style={styles.statusTitle}>Nomenclature & Asset Review</Text>
                <Text style={styles.statusDesc}>Our specialists are verifying your farm's corporate narrative and location data.</Text>
              </View>
              <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
            </View>

            <View style={styles.divider} />

            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: '#D1D5DB' }]} />
              <View style={styles.statusInfo}>
                <Text style={styles.statusTitle}>Final Approval</Text>
                <Text style={styles.statusDesc}>You will get full access once verified. Check back soon!</Text>
              </View>
              <Ionicons name="ellipsis-horizontal-circle" size={24} color="#9CA3AF" />
            </View>
          </View>

          <View style={styles.infoBox}>
            <Ionicons name="information-circle-outline" size={20} color="#065F46" />
            <Text style={styles.infoText}>
              Typically takes 24-48 business hours. You'll be notified via email upon approval.
            </Text>
          </View>

          <View style={styles.footer}>
            <Button
              title="Sign Out"
              onPress={logout}
              variant="outline"
              style={styles.logoutBtn}
            />
            <TouchableOpacity style={styles.supportBtn}>
              <Text style={styles.supportText}>Need Help? Contact Support</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
  safeArea: { flex: 1 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  iconContainer: {
    marginBottom: 30,
    position: 'relative',
  },
  iconBackground: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: Colors.success,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: Colors.white,
  },
  title: {
    fontSize: 24,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    fontFamily: Typography.fontFamily.medium,
    color: Colors.gray,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  bold: { color: Colors.text, fontFamily: Typography.fontFamily.bold },
  statusCard: {
    width: '100%',
    backgroundColor: '#F9FAFB',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 30,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 15,
  },
  statusInfo: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 15,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.text,
  },
  statusDesc: {
    fontSize: 12,
    color: Colors.gray,
    marginTop: 2,
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 15,
    marginLeft: 23,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#ECFDF5',
    padding: 15,
    borderRadius: 16,
    alignItems: 'center',
    width: '100%',
    marginBottom: 40,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    fontFamily: Typography.fontFamily.medium,
    color: '#065F46',
    marginLeft: 10,
    lineHeight: 18,
  },
  footer: {
    width: '100%',
    alignItems: 'center',
  },
  logoutBtn: {
    width: '100%',
    borderColor: '#E5E7EB',
  },
  supportBtn: {
    marginTop: 20,
  },
  supportText: {
    fontSize: 14,
    fontFamily: Typography.fontFamily.bold,
    color: Colors.success,
  },
});

export default PendingScreen;
