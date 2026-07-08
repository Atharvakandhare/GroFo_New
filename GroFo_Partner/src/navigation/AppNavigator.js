import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { Colors, Typography } from '../theme/colors';
import { Ionicons } from '@expo/vector-icons';

// Auth Screens
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import FarmOnboardingScreen from '../screens/auth/FarmOnboardingScreen';
import PartnerOnboardingScreen from '../screens/auth/PartnerOnboardingScreen';
import PendingScreen from '../screens/auth/PendingScreen';

// Owner Screens
import OwnerDashboard from '../screens/owner/OwnerDashboard';
import OwnerOrders from '../screens/owner/OwnerOrders';
import OwnerProducts from '../screens/owner/OwnerProducts';
import AddProductScreen from '../screens/owner/AddProductScreen';
import ProductDetailScreen from '../screens/owner/ProductDetailScreen';
import StoreProfileScreen from '../screens/owner/StoreProfileScreen';

// Farmer Screens
import FarmerDashboard from '../screens/farmer/FarmerDashboard';
import FarmerCrops from '../screens/farmer/FarmerCrops';
import FarmerOrders from '../screens/farmer/FarmerOrders';

// Admin Screens
import AdminDashboard from '../screens/admin/AdminDashboard';
import AdminApprovals from '../screens/admin/AdminApprovals';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
  </Stack.Navigator>
);

const OwnerTabs = () => {
  const insets = useSafeAreaInsets();
  
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size, focused }) => {
          let iconName;
          if (route.name === 'Dashboard') iconName = focused ? 'grid' : 'grid-outline';
          else if (route.name === 'Orders') iconName = focused ? 'receipt' : 'receipt-outline';
          else if (route.name === 'Products') iconName = focused ? 'cart' : 'cart-outline';
          
          return (
            <View style={[styles.tabIconContainer, focused && styles.activeTabIcon]}>
              <Ionicons name={iconName} size={focused ? size + 2 : size} color={color} />
            </View>
          );
        },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textLighter,
        tabBarStyle: { 
          backgroundColor: Colors.white,
          borderTopWidth: 0,
          height: Platform.OS === 'ios' ? 65 + insets.bottom : 75,
          paddingBottom: Platform.OS === 'ios' ? insets.bottom : 12,
          paddingTop: 10,
          elevation: 25,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -10 },
          shadowOpacity: 0.06,
          shadowRadius: 20,
        },
        tabBarLabelStyle: styles.tabLabel,
        headerShown: true,
        headerStyle: styles.header,
        headerTitleStyle: styles.headerTitle,
        headerTintColor: Colors.text,
        headerShadowVisible: false,
      })}
    >
      <Tab.Screen name="Dashboard" component={OwnerDashboard} options={{ headerShown: false }} />
      <Tab.Screen name="Orders" component={OwnerOrders} />
      <Tab.Screen name="Products" component={OwnerProducts} />
    </Tab.Navigator>
  );
};
const FarmerTabs = () => {
  const insets = useSafeAreaInsets();
  
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size, focused }) => {
          let iconName;
          if (route.name === 'Dashboard') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Crops') iconName = focused ? 'leaf' : 'leaf-outline';
          else if (route.name === 'Orders') iconName = focused ? 'receipt' : 'receipt-outline';
          
          return (
            <View style={[styles.tabIconContainer, focused && styles.activeTabIconSuccess]}>
              <Ionicons name={iconName} size={focused ? size + 2 : size} color={color} />
            </View>
          );
        },
        tabBarActiveTintColor: Colors.success,
        tabBarInactiveTintColor: Colors.textLighter,
        tabBarStyle: { 
          backgroundColor: Colors.white,
          borderTopWidth: 0,
          height: Platform.OS === 'ios' ? 65 + insets.bottom : 75,
          paddingBottom: Platform.OS === 'ios' ? insets.bottom : 12,
          paddingTop: 10,
          elevation: 25,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -10 },
          shadowOpacity: 0.06,
          shadowRadius: 20,
        },
        tabBarLabelStyle: styles.tabLabel,
      })}
    >
      <Tab.Screen name="Dashboard" component={FarmerDashboard} options={{ headerShown: false }} />
      <Tab.Screen name="Crops" component={FarmerCrops} options={{ title: 'My Crops' }} />
      <Tab.Screen name="Orders" component={FarmerOrders} />
    </Tab.Navigator>
  );
};

const AdminTabs = () => {
  const insets = useSafeAreaInsets();
  
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size, focused }) => {
          let iconName;
          if (route.name === 'Overview') iconName = focused ? 'analytics' : 'analytics-outline';
          else if (route.name === 'Approvals') iconName = focused ? 'shield-checkmark' : 'shield-checkmark-outline';
          
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textLighter,
        tabBarStyle: { 
          backgroundColor: Colors.white,
          borderTopWidth: 0,
          height: Platform.OS === 'ios' ? 65 + insets.bottom : 75,
          paddingBottom: Platform.OS === 'ios' ? insets.bottom : 12,
          paddingTop: 10,
          elevation: 25,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -10 },
          shadowOpacity: 0.06,
          shadowRadius: 20,
        },
        headerShown: true,
      })}
    >
      <Tab.Screen name="Overview" component={AdminDashboard} />
      <Tab.Screen name="Approvals" component={AdminApprovals} />
    </Tab.Navigator>
  );
};

const PartnerOnboardingStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="PartnerOnboarding" component={PartnerOnboardingScreen} />
    <Stack.Screen name="Pending" component={PendingScreen} />
  </Stack.Navigator>
);

const AppNavigator = () => {
  const { userToken, user } = useAuth();
  const isFarmer = user?.role === 'FARMER';
  const themeColor = isFarmer ? Colors.success : Colors.primary;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!userToken ? (
        <Stack.Screen name="Auth" component={AuthStack} />
      ) : (
        <>
          {user?.role === 'OWNER' && (
            <>
              {!user.store ? (
                <Stack.Screen name="PartnerOnboarding" component={PartnerOnboardingScreen} />
              ) : (
                <Stack.Screen name="OwnerMain" component={OwnerTabs} />
              )}
            </>
          )}
          {user?.role === 'FARMER' && (
            <>
              {!user.store ? (
                <Stack.Screen name="PartnerOnboarding" component={PartnerOnboardingScreen} />
              ) : (
                <>
                  {!user.isVerified ? (
                    <Stack.Screen name="Pending" component={PendingScreen} />
                  ) : (
                    <>
                      <Stack.Screen name="FarmerMain" component={FarmerTabs} />
                      <Stack.Screen 
                        name="FarmerOrders" 
                        component={FarmerOrders} 
                        options={{ 
                          headerShown: true, 
                          title: 'Past Orders',
                          headerTintColor: Colors.success,
                          headerTitleStyle: styles.headerTitle
                        }} 
                      />
                    </>
                  )}
                </>
              )}
            </>
          )}
          {user?.role === 'ADMIN' && (
            <Stack.Screen name="AdminMain" component={AdminTabs} />
          )}
          {/* Common Screens accessible to all logged-in roles (Verified Only for Farmers) */}
          {(!isFarmer || user.isVerified) && (
            <>
              <Stack.Screen 
                name="StoreProfile" 
                component={StoreProfileScreen} 
                options={{ 
                  headerShown: true, 
                  title: isFarmer ? 'Farm Profile' : 'Store Profile',
                  headerTintColor: themeColor,
                  headerTitleStyle: styles.headerTitle
                }} 
              />
              <Stack.Screen 
                name="AddProduct" 
                component={AddProductScreen} 
                options={{ 
                  headerShown: true, 
                  title: isFarmer ? 'New Crop Entry' : 'Add New Product',
                  headerTintColor: themeColor,
                  headerTitleStyle: styles.headerTitle
                }} 
              />
              <Stack.Screen 
                name="ProductDetail" 
                component={ProductDetailScreen} 
                options={{ 
                  headerShown: true, 
                  title: isFarmer ? 'Crop Details' : 'Product Details',
                  headerTintColor: themeColor,
                  headerTitleStyle: styles.headerTitle
                }} 
              />
            </>
          )}
        </>
      )}
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  tabLabel: {
    fontSize: 10,
    fontFamily: Typography.fontFamily.bold,
    marginTop: 4,
    letterSpacing: 0.2
  },
  tabIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeTabIcon: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 81, 1, 0.1)',
  },
  activeTabIconSuccess: {
    backgroundColor: Colors.successLight,
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.1)',
  },
  header: {
    backgroundColor: Colors.white,
    elevation: 0,
    shadowOpacity: 0,
    height: 64,
  },
  headerTitle: {
    fontFamily: Typography.fontFamily.bold,
    fontSize: 22,
    color: Colors.text,
  },
});

export default AppNavigator;
