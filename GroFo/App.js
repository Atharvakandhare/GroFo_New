import React, { useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  Dimensions,
  SafeAreaView,
  Platform,
  Animated,
  TextInput,
} from 'react-native';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Dashboard from './Dashboard';
import RestaurantMenu from './RestaurantMenu';
import CartScreen from './CartScreen';
import ProfileScreen from './ProfileScreen';
import AddressScreen from './AddressScreen';
import MapPickerScreen from './MapPickerScreen';
import OrderTrackingScreen from './OrderTrackingScreen';
import SearchScreen from './SearchScreen';
import MyOrdersScreen from './MyOrdersScreen';
import OrderDetailsScreen from './OrderDetailsScreen';
import CategoryItemsScreen from './CategoryItemsScreen';
import StoreDetailsScreen from './StoreDetailsScreen';
import ProductDetailsScreen from './ProductDetailsScreen';
import TraceabilityScreen from './TraceabilityScreen';
import HelpSupportScreen from './HelpSupportScreen';
import ComplaintDetailScreen from './ComplaintDetailScreen';
import ReturnExchangeScreen from './ReturnExchangeScreen';
import { CartProvider } from './CartContext';
import { UserProvider, UserContext } from './UserContext';
import { useContext } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

const Stack = createNativeStackNavigator();

function LoginScreen({ navigation }) {
  const [isLoginActive, setIsLoginActive] = useState(false);
  const { setUser } = useContext(UserContext);

  // Auth State
  const [phoneNumber, setPhoneNumber] = useState('9307092776');
  const [isNewUser, setIsNewUser] = useState(false);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState('123456');
  const [showOtpInput, setShowOtpInput] = useState(false);

  // Animation values
  const contentTranslateY = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(1)).current;

  const burgerTranslateX = useRef(new Animated.Value(0)).current;
  const burgerTranslateY = useRef(new Animated.Value(0)).current;

  const pizzaTranslateX = useRef(new Animated.Value(0)).current;
  const pizzaTranslateY = useRef(new Animated.Value(0)).current;

  const loginFormOpacity = useRef(new Animated.Value(0)).current;
  const loginFormTranslateY = useRef(new Animated.Value(50)).current;

  const actionButtonsOpacity = useRef(new Animated.Value(1)).current;

  const handleLoginPress = () => {
    if (isLoginActive) {
      // Go back to main screen
      Animated.parallel([
        Animated.timing(contentTranslateY, { toValue: 0, duration: 400, useNativeDriver: true }),
        Animated.timing(contentOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(burgerTranslateX, { toValue: 0, duration: 400, useNativeDriver: true }),
        Animated.timing(burgerTranslateY, { toValue: 0, duration: 400, useNativeDriver: true }),
        Animated.timing(pizzaTranslateX, { toValue: 0, duration: 400, useNativeDriver: true }),
        Animated.timing(pizzaTranslateY, { toValue: 0, duration: 400, useNativeDriver: true }),
        Animated.timing(loginFormOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
        Animated.timing(loginFormTranslateY, { toValue: 50, duration: 400, useNativeDriver: true }),
        Animated.timing(actionButtonsOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]).start(() => setIsLoginActive(false));
    } else {
      // Activate login screen
      setIsLoginActive(true);
      Animated.parallel([
        Animated.timing(contentTranslateY, { toValue: -height * 0.15, duration: 400, useNativeDriver: true }),
        Animated.timing(contentOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
        Animated.timing(burgerTranslateX, { toValue: width * 0.8, duration: 500, useNativeDriver: true }),
        Animated.timing(burgerTranslateY, { toValue: -50, duration: 500, useNativeDriver: true }),
        Animated.timing(pizzaTranslateX, { toValue: 200, duration: 500, useNativeDriver: true }),
        Animated.timing(pizzaTranslateY, { toValue: 150, duration: 500, useNativeDriver: true }),
        Animated.timing(actionButtonsOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
        Animated.timing(loginFormOpacity, { toValue: 1, duration: 400, delay: 200, useNativeDriver: true }),
        Animated.timing(loginFormTranslateY, { toValue: 0, duration: 400, delay: 200, useNativeDriver: true }),
      ]).start();
    }
  };

  const handleContinue = async () => {
    console.log("handleContinue called. Phone:", phoneNumber, "OTP:", otp, "isNew:", isNewUser, "showOtpInput:", showOtpInput);
    // Stage 1: Registration (Only if isNewUser is true AND OTP is already verified)
    if (isNewUser) {
      if (name.trim().length === 0) {
        alert("Please tell us your name");
        return;
      }
      setLoading(true);
      try {
        const res = await fetch('http://10.0.2.2:5000/api/common/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: phoneNumber, name })
        });
        const data = await res.json();
        if (data.success) {
          setUser(data.user, data.token);
          navigation.navigate('Dashboard');
        } else {
          alert(data.error || "Registration failed");
        }
      } catch (error) {
        alert("Failed to connect to backend");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Stage 2: OTP Verification
    if (showOtpInput) {
      if (otp.length !== 6) {
        alert("Please enter a 6-digit OTP");
        return;
      }
      setLoading(true);
      try {
        const res = await fetch('http://10.0.2.2:5000/api/common/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: phoneNumber, otp })
        });
        const data = await res.json();

        if (data.success) {
          if (data.isNew) {
            setIsNewUser(true);
            setShowOtpInput(false);
          } else {
            setUser(data.user, data.token);
            navigation.navigate('Dashboard');
          }
        } else {
          alert(data.error || "Invalid OTP");
        }
      } catch (error) {
        alert("Failed to connect to backend");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Stage 3: Send OTP (Initial step)
    if (phoneNumber.length !== 10) {
      alert("Please enter a valid 10-digit phone number");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('http://10.0.2.2:5000/api/common/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneNumber })
      });
      const data = await res.json();

      if (data.success) {
        setShowOtpInput(true);
      } else {
        alert(data.error || "Failed to send OTP");
      }
    } catch (error) {
      alert("Failed to connect to backend");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* Background decorations positioned absolute */}
      <Image
        source={require('./assets/pngwing.com.png')}
        style={styles.topGroceries}
        resizeMode="contain"
      />

      <Animated.Image
        source={require('./assets/burger2.png')}
        style={[
          styles.burgerDecoration,
          { transform: [{ rotate: '19deg' }, { translateX: burgerTranslateX }, { translateY: burgerTranslateY }] }
        ]}
        resizeMode="contain"
      />

      <Animated.Image
        source={require('./assets/pizza.png')}
        style={[
          styles.pizzaDecoration,
          { transform: [{ rotate: '150deg' }, { translateX: pizzaTranslateX }, { translateY: pizzaTranslateY }] }
        ]}
        resizeMode="contain"
      />

      {/* Main Content Area (Animated out during login) */}
      <Animated.View style={[
        styles.content,
        {
          transform: [{ translateY: contentTranslateY }],
          opacity: contentOpacity
        }
      ]} pointerEvents={isLoginActive ? 'none' : 'auto'}>

        <View style={styles.logoAndTitle}>
          <View style={styles.logoContainer}>
            <FontAwesome5 name="shopping-basket" size={28} color="#FF3B00" />
          </View>
          <Text style={styles.appName}>GroFo</Text>
        </View>

        <View style={styles.sloganContainer}>
          <Text style={styles.sloganText}>Fresh</Text>
          <Text style={styles.sloganText}>Groceries &</Text>
          <Text style={styles.sloganText}>Hot Meals</Text>
        </View>

        <Text style={styles.subtext}>
          Delivered to your doorstep in{'\n'}minutes.
        </Text>

      </Animated.View>

      {/* Login Form (Animated in when Login clicked) */}
      {isLoginActive && (
        <Animated.View style={[
          styles.loginFormContainer,
          {
            opacity: loginFormOpacity,
            transform: [{ translateY: loginFormTranslateY }]
          }
        ]}>
          <TouchableOpacity style={styles.backButton} onPress={handleLoginPress}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.logoAndTitleLogin}>
            <View style={styles.logoContainerLogin}>
              <FontAwesome5 name="shopping-basket" size={24} color="#FF3B00" />
            </View>
            <Text style={styles.appNameLogin}>GroFo</Text>
          </View>

          {isNewUser ? (
            <>
              <Text style={styles.loginTitle}>Almost there!</Text>
              <Text style={styles.loginSubtext}>What should we call you?</Text>

              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.nameInput}
                  placeholder="Your Name"
                  placeholderTextColor="#ffffff80"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>
            </>
          ) : showOtpInput ? (
            <>
              <Text style={styles.loginTitle}>Verify OTP</Text>
              <Text style={styles.loginSubtext}>Enter the 6-digit code sent to +91 {phoneNumber}</Text>

              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.phoneInput}
                  placeholder="Enter 6-digit OTP"
                  placeholderTextColor="#ffffff80"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={otp}
                  onChangeText={setOtp}
                />
              </View>
              
              <TouchableOpacity onPress={() => setShowOtpInput(false)}>
                <Text style={{ color: '#000', marginTop: -15, marginBottom: 20, fontWeight: '600', opacity: 0.7 }}>
                  Change Phone Number
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.loginTitle}>Welcome Back!</Text>
              <Text style={styles.loginSubtext}>Enter your phone number to continue</Text>

              <View style={styles.inputContainer}>
                <View style={styles.countryCodeContainer}>
                  <Text style={styles.countryCodeText}>+91</Text>
                </View>
                <TextInput
                  style={styles.phoneInput}
                  placeholder="Phone Number"
                  placeholderTextColor="#ffffff80"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                />
              </View>
            </>
          )}

          <TouchableOpacity
            style={[styles.continueButton, loading && { opacity: 0.7 }]}
            activeOpacity={0.8}
            onPress={handleContinue}
            disabled={loading}
          >
            <Text style={styles.continueButtonText}>
              {loading ? "Please wait..." : "Continue"}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Bottom Actions Area (Animated out during login) */}
      <Animated.View style={[styles.bottomActions, { opacity: actionButtonsOpacity }]} pointerEvents={isLoginActive ? 'none' : 'auto'}>
        <TouchableOpacity style={styles.loginButton} activeOpacity={0.8} onPress={handleLoginPress}>
          <Text style={styles.loginButtonText}>Login</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.createAccountButton} 
          activeOpacity={0.8}
          onPress={handleLoginPress}
        >
          <Text style={styles.createAccountText}>Create New Account</Text>
        </TouchableOpacity>
      </Animated.View>

    </SafeAreaView>
  );
}

function AppContent() {
  const { user, loading } = useContext(UserContext);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#c6d65dff' }}>
        <Image 
          source={{ uri: 'https://cdn-icons-png.flaticon.com/512/3655/3655682.png' }} 
          style={{ width: 100, height: 100, marginBottom: 20 }} 
        />
        <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#ff5101ff' }}>GroFo</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator 
        screenOptions={{ headerShown: false }}
        initialRouteName={user ? "Dashboard" : "Login"}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Dashboard" component={Dashboard} />
        <Stack.Screen name="RestaurantMenu" component={RestaurantMenu} />
        <Stack.Screen name="CartScreen" component={CartScreen} />
        <Stack.Screen name="ProfileScreen" component={ProfileScreen} />
        <Stack.Screen name="AddressScreen" component={AddressScreen} />
        <Stack.Screen name="MapPickerScreen" component={MapPickerScreen} />
        <Stack.Screen name="OrderTrackingScreen" component={OrderTrackingScreen} />
        <Stack.Screen name="SearchScreen" component={SearchScreen} />
        <Stack.Screen name="MyOrders" component={MyOrdersScreen} />
        <Stack.Screen name="OrderDetailsScreen" component={OrderDetailsScreen} />
        <Stack.Screen name="CategoryItemsScreen" component={CategoryItemsScreen} />
        <Stack.Screen name="StoreDetailsScreen" component={StoreDetailsScreen} />
        <Stack.Screen name="ProductDetailsScreen" component={ProductDetailsScreen} />
        <Stack.Screen name="TraceabilityScreen" component={TraceabilityScreen} />
        <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />
        <Stack.Screen name="ComplaintDetail" component={ComplaintDetailScreen} />
        <Stack.Screen name="ReturnExchange" component={ReturnExchangeScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

import { SectionProvider } from './SectionContext';

export default function App() {
  return (
    <SafeAreaProvider>
      <UserProvider>
        <CartProvider>
          <SectionProvider>
            <AppContent />
          </SectionProvider>
        </CartProvider>
      </UserProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#c6d65dff',
    overflow: 'hidden',
  },
  topGroceries: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? -20 : 0,
    alignSelf: 'center',
    width: width,
    height: height * 0.30,
    transform: [{ rotate: '180deg' }],
    zIndex: 1,
  },
  burgerDecoration: {
    position: 'absolute',
    left: -40,
    top: height * 0.35,
    width: 170,
    height: 120,
    zIndex: 1,
  },
  pizzaDecoration: {
    position: 'absolute',
    right: -40,
    bottom: height * 0.12,
    width: 220,
    height: 220,
    zIndex: 1,
  },
  content: {
    position: 'absolute',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    top: height * 0.28,
    paddingHorizontal: 20,
    zIndex: 2,
  },
  logoAndTitle: {
    alignItems: 'center',
    marginBottom: 15,
  },
  logoContainer: {
    width: 72,
    height: 72,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 3,
  },
  appName: {
    fontSize: 28,
    color: '#ff5101ff',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  sloganContainer: {
    alignItems: 'center',
    marginBottom: 15,
  },
  sloganText: {
    fontSize: 44,
    color: '#281c1cff',
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 48,
  },
  subtext: {
    fontSize: 16,
    color: '#1c1a1aff',
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '500',
    opacity: 0.95,
  },
  bottomActions: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    paddingHorizontal: 30,
    paddingBottom: Platform.OS === 'ios' ? 40 : 30,
    zIndex: 3,
  },
  loginButton: {
    backgroundColor: '#FFFFFF',
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  loginButtonText: {
    color: '#181716ff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  createAccountButton: {
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  createAccountText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },

  // Login Form Styles
  loginFormContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    paddingHorizontal: 30,
    zIndex: 4,
    backgroundColor: 'transparent'
  },
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoAndTitleLogin: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  logoContainerLogin: {
    width: 45,
    height: 45,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  appNameLogin: {
    fontSize: 24,
    color: '#fa2b06ff',
    fontWeight: 'bold',
  },
  loginTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#111010ff',
    marginBottom: 8,
  },
  loginSubtext: {
    fontSize: 16,
    color: '#1b1919ff',
    opacity: 0.9,
    marginBottom: 40,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 15,
    paddingHorizontal: 15,
    height: 60,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  countryCodeContainer: {
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.4)',
    paddingRight: 10,
    marginRight: 10,
  },
  countryCodeText: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  phoneInput: {
    flex: 1,
    fontSize: 18,
    color: '#131010ff',
    fontWeight: '600',
  },
  nameInput: {
    flex: 1,
    fontSize: 18,
    color: '#131010ff',
    fontWeight: '600',
  },
  continueButton: {
    backgroundColor: '#FFFFFF',
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#FF3B00',
    fontSize: 18,
    fontWeight: 'bold',
  }
});
