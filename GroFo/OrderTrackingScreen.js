import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Animated,
  Dimensions,
  Platform,
  Image
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { Audio } from 'expo-av';
import LottieView from 'lottie-react-native';
import { UserContext } from './UserContext';
import { useContext } from 'react';

const { width } = Dimensions.get('window');

// Status to Progress Mapping
const STATUS_STEPS = [
  { key: 'PLACED', label: 'Order Placed', icon: 'clipboard-list-outline' },
  { key: 'ACCEPTED', label: 'Accepted', icon: 'check-circle-outline' },
  { key: 'PREPARING', label: 'Preparing', icon: 'silverware-fork-knife' },
  { key: 'READY', label: 'Ready for Pickup', icon: 'moped' },
  { key: 'PICKED_UP', label: 'Out for Delivery', icon: 'map-marker-distance' },
  { key: 'DELIVERED', label: 'Delivered', icon: 'home-variant-outline' },
];

export default function OrderTrackingScreen({ navigation, route }) {
  const { orderId } = route.params;
  const { token } = useContext(UserContext);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Animation for the pulsing dot
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const [showSuccess, setShowSuccess] = useState(false);
  const soundRef = useRef(null);

  // 1. Fetch Order Status (Polling every 5 seconds)
  useEffect(() => {
    const fetchOrder = async () => {
      // If order is already delivered, stop polling
      if (order?.status === 'DELIVERED') return;

      try {
        const res = await fetch(`http://10.0.2.2:5000/api/common/orders/${orderId}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await res.json();
        if (data.success) {
          const fetchedOrder = data.order;
          // Detect transition to DELIVERED
          if (fetchedOrder.status === 'DELIVERED' && order?.status !== 'DELIVERED') {
            triggerSuccess();
          }
          setOrder(fetchedOrder);
        }
      } catch (error) {
        console.error("Tracking error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
    const interval = setInterval(fetchOrder, 5000);
    return () => {
        clearInterval(interval);
        if (soundRef.current) {
            soundRef.current.unloadAsync();
        }
    };
  }, [orderId, order?.status, token]);

  const triggerSuccess = async () => {
    setShowSuccess(true);
    
    // Fade in overlay
    Animated.timing(overlayOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true
    }).start();

    // Play Chime
    try {
        const { sound } = await Audio.Sound.createAsync(
            { uri: 'https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3' }
        );
        soundRef.current = sound;
        await sound.playAsync();
    } catch (error) {
        console.log("Audio Error:", error);
    }
  };

  // 2. Pulse Animation Logic
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.5, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  if (loading || !order) {
    return (
      <View style={styles.loaderContainer}>
        <Text style={styles.loaderText}>Fetching your order status...</Text>
      </View>
    );
  }

  const currentStepIndex = STATUS_STEPS.findIndex(s => s.key === order.status);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('Dashboard')} style={styles.backButton}>
          <Ionicons name="close" size={28} color="#333" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.orderNumberTitle}>Order {order.orderNumber}</Text>
          <Text style={styles.restaurantNameHeader}>{order.store?.name || 'Store'}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* TOP STATUS CARD */}
        <View style={styles.mainStatusCard}>
          <View style={styles.statusContent}>
            <Text style={styles.statusMainText}>
              {order.status === 'PLACED' ? 'Waiting for Confirmation' : 
               order.status === 'ACCEPTED' ? 'Order Confirmed!' :
               order.status === 'PREPARING' ? 'Chef is working magic ✨' :
               order.status === 'READY' ? 'Food is ready!' :
               order.status === 'PICKED_UP' ? 'On the way to you' : 'Enjoy your meal!'}
            </Text>
            <Text style={styles.statusSubText}>
              Estimated arrival in {order.preparation_time_mins || 25} mins
            </Text>
          </View>
          <Image 
            source={{ uri: 'https://cdn-icons-png.flaticon.com/512/3502/3502045.png' }} 
            style={styles.statusImage} 
          />
        </View>

        {/* PROGRESS TRACKER */}
        <View style={styles.trackerContainer}>
          {STATUS_STEPS.map((step, index) => {
            const isCompleted = index < currentStepIndex;
            const isCurrent = index === currentStepIndex;
            const isLast = index === STATUS_STEPS.length - 1;

            return (
              <View key={step.key} style={styles.stepWrapper}>
                {/* Vertical Line */}
                {!isLast && (
                  <View style={[
                    styles.verticalLine, 
                    { backgroundColor: (index < currentStepIndex || (index === 5 && order.status === 'DELIVERED')) ? '#4CAF50' : '#E0E0E0' }
                  ]} />
                )}

                {/* Step Indicator */}
                <View style={styles.stepIndicatorCol}>
                  <View style={[
                    styles.statusIconCircle,
                    isCompleted || (index === 5 && order.status === 'DELIVERED') ? styles.circleCompleted : isCurrent ? styles.circleCurrent : styles.circlePending
                  ]}>
                    <MaterialCommunityIcons 
                      name={step.icon} 
                      size={20} 
                      color={isCompleted || isCurrent || order.status === 'DELIVERED' ? '#FFF' : '#AAA'} 
                    />
                    {isCurrent && order.status !== 'DELIVERED' && (
                      <Animated.View style={[
                        styles.pulseCircle, 
                        { transform: [{ scale: pulseAnim }], opacity: 0.3 }
                      ]} />
                    )}
                  </View>
                </View>

                {/* Step Text */}
                <View style={styles.stepTextContainer}>
                  <Text style={[
                      styles.stepLabel, 
                      isCurrent && styles.stepLabelCurrent,
                      !isCompleted && !isCurrent && styles.stepLabelPending
                  ]}>
                    {step.label}
                  </Text>
                  {isCurrent && order.status !== 'DELIVERED' && (
                    <Text style={styles.currentStepSubtext}>
                      {index === 0 ? 'Notifying restaurant...' : 'This will take a few minutes'}
                    </Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>

        {/* ORDER SUMMARY PREVIEW */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Bill Details</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryText}>Total Amount</Text>
            <Text style={styles.summaryAmount}>₹{order.totalAmount}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryText}>Payment Mode</Text>
            <Text style={styles.summaryAmount}>{order.paymentMethod}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.supportButton}>
           <Feather name="headphones" size={20} color="#FF5722" />
           <Text style={styles.supportText}>Need help with your order?</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* SUCCESS OVERLAY (MOVED OUTSIDE SCROLLVIEW FOR FULLSCREEN) */}
      {showSuccess && (
          <Animated.View style={[styles.successOverlay, { opacity: overlayOpacity }]}>
              <LottieView
                  source={{ uri: 'https://assets3.lottiefiles.com/packages/lf20_awp8y7dh.json' }} // Success Check
                  autoPlay
                  loop={false}
                  style={styles.successLottie}
              />
              <View style={styles.successIconWrapper}>
                  <Ionicons name="checkmark-circle" size={120} color="#FFD700" />
              </View>
              <Text style={styles.successMainText}>Order Delivered!</Text>
              <Text style={styles.successSubText}>Your meal has arrived. Enjoy!</Text>
              
              <TouchableOpacity 
                  style={styles.homeButton}
                  onPress={() => navigation.navigate('Dashboard')}
              >
                  <Text style={styles.homeButtonText}>Back to Home</Text>
              </TouchableOpacity>
          </Animated.View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAFAFA' },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loaderText: { fontSize: 16, color: '#666', fontWeight: 'bold' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 50 : 10,
    paddingBottom: 20,
    backgroundColor: '#FFF',
  },
  headerTitleContainer: { flex: 1, alignItems: 'center' },
  orderNumberTitle: { fontSize: 18, fontWeight: '900', color: '#111' },
  restaurantNameHeader: { fontSize: 14, color: '#666' },
  backButton: { width: 40, height: 40, justifyContent: 'center' },
  scrollContent: { padding: 20 },
  mainStatusCard: {
    backgroundColor: '#FF5722',
    borderRadius: 24,
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    elevation: 10,
    shadowColor: '#FF5722',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  statusContent: { flex: 1 },
  statusMainText: { fontSize: 22, fontWeight: '900', color: '#FFF', marginBottom: 5 },
  statusSubText: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontWeight: '600' },
  statusImage: { width: 60, height: 60, marginLeft: 10 },
  trackerContainer: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    elevation: 2,
  },
  stepWrapper: { flexDirection: 'row', marginBottom: 25 },
  verticalLine: {
    position: 'absolute',
    left: 19,
    top: 35,
    bottom: -25,
    width: 2,
    zIndex: -1,
  },
  stepIndicatorCol: { width: 40, alignItems: 'center' },
  statusIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  circleCompleted: { backgroundColor: '#4CAF50' },
  circleCurrent: { backgroundColor: '#FF5722' },
  circlePending: { backgroundColor: '#F5F5F5', borderWidth: 2, borderColor: '#EEE' },
  pulseCircle: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF5722',
  },
  stepTextContainer: { flex: 1, marginLeft: 15, justifyContent: 'center' },
  stepLabel: { fontSize: 16, fontWeight: '700', color: '#111' },
  stepLabelCurrent: { color: '#FF5722' },
  stepLabelPending: { color: '#AAA' },
  currentStepSubtext: { fontSize: 12, color: '#666', marginTop: 2 },
  summaryCard: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
  },
  summaryTitle: { fontSize: 16, fontWeight: '900', color: '#111', marginBottom: 15 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryText: { fontSize: 14, color: '#666' },
  summaryAmount: { fontSize: 14, fontWeight: 'bold', color: '#333' },
  supportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF',
    paddingVertical: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FFCCBC',
    marginBottom: 40,
  },
  supportText: { color: '#FF5722', fontWeight: 'bold', marginLeft: 8 },
  successOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#4CAF50',
        zIndex: 1000,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 30,
    },
    successIconWrapper: {
        marginBottom: 20,
    },
    successLottie: {
        width: 250,
        height: 250,
        position: 'absolute',
    },
    successMainText: {
        color: '#FFF',
        fontSize: 32,
        fontWeight: '900',
        textAlign: 'center',
        marginBottom: 10,
    },
    successSubText: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 18,
        textAlign: 'center',
        marginBottom: 40,
        fontWeight: '500',
    },
    homeButton: {
        backgroundColor: '#FFF',
        paddingVertical: 18,
        paddingHorizontal: 40,
        borderRadius: 20,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
    },
    homeButtonText: {
        color: '#4CAF50',
        fontSize: 18,
        fontWeight: '900',
    },
});
