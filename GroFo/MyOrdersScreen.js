import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
    StyleSheet,
    Text,
    View,
    ScrollView,
    TouchableOpacity,
    Image,
    Platform,
    ActivityIndicator,
    RefreshControl
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { UserContext } from './UserContext';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, TYPOGRAPHY, SHADOWS, SPACING } from './Theme';

export default function MyOrdersScreen({ navigation }) {
    const { user, token, setUser } = useContext(UserContext);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [activeTab, setActiveTab] = useState('food'); // 'food' or 'grocery'

    // Helper to fix localhost URLs for Android Emulator
    const getSafeUri = (uri) => {
        if (!uri) return null;
        if (Platform.OS === 'android' && uri.includes('localhost')) {
            return uri.replace('localhost', '10.0.2.2');
        }
        return uri;
    };

    const fetchOrders = async () => {
        if (!user || !token) return;
        try {
            const response = await fetch(`http://10.0.2.2:5000/api/common/orders/my?type=${activeTab}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await response.json();
            if (data.success) {
                setOrders(data.orders);
            } else if (response.status === 401 || (data.message && data.message.toLowerCase().includes('token'))) {
                // Token has expired or is invalid - clear user and force re-login
                setUser(null); 
                navigation.replace('Login');
            } else {
                console.error("Fetch failed:", data.message);
            }
        } catch (error) {
            console.error("Error fetching orders:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            fetchOrders();
        }, [user?.id, token, activeTab])
    );

    const onRefresh = () => {
        setRefreshing(true);
        fetchOrders();
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'DELIVERED': return '#4CAF50';
            case 'CANCELLED': return '#F44336';
            case 'PLACED': return '#2196F3';
            case 'READY': return '#FF9800';
            default: return '#FF9800'; // Preparing, Picked Up
        }
    };

    const OrderCard = ({ order }) => {
        const statusColor = getStatusColor(order.status);
        
        return (
            <TouchableOpacity 
                style={[styles.orderCard, SHADOWS.standard]} 
                activeOpacity={0.95}
                onPress={() => navigation.navigate('OrderDetailsScreen', { orderId: order.id })}
            >
                <View style={styles.orderHeader}>
                    <View style={styles.storeLogoBox}>
                        <Image 
                            source={{ uri: getSafeUri(order.store?.logo) || 'https://via.placeholder.com/150' }} 
                            style={styles.restaurantThumb} 
                        />
                    </View>
                    <View style={styles.headerInfo}>
                        <Text style={[styles.restaurantName, TYPOGRAPHY.title]} numberOfLines={1}>
                            {order.store?.name || 'Store'}
                        </Text>
                        <View style={styles.dateRow}>
                            <Feather name="calendar" size={12} color={COLORS.text.light} />
                            <Text style={styles.orderDate}>
                                {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </Text>
                        </View>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: statusColor + '15' }]}>
                        <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                        <Text style={[styles.statusText, { color: statusColor }]}>
                            {order.status === 'READY' ? 'READY' : order.status}
                        </Text>
                    </View>
                </View>

                <View style={styles.orderBody}>
                    <View style={styles.itemsRow}>
                        <MaterialCommunityIcons name="shopping-outline" size={16} color={COLORS.text.medium} />
                        <Text style={styles.orderItems} numberOfLines={2}>
                            {order.items?.map(item => `${item.quantity}× ${item.productName}`).join(', ')}
                        </Text>
                    </View>
                    <View style={styles.priceContainer}>
                        <Text style={styles.totalLabel}>Grand Total</Text>
                        <Text style={styles.totalAmount}>₹{order.totalAmount}</Text>
                    </View>
                </View>

                <View style={styles.footerActions}>
                    <TouchableOpacity 
                        style={styles.viewDetailsBtn}
                        onPress={() => navigation.navigate('OrderDetailsScreen', { orderId: order.id })}
                    >
                        <Text style={styles.viewDetailsText}>Details</Text>
                        <Ionicons name="arrow-forward-circle-outline" size={18} color={COLORS.text.medium} />
                    </TouchableOpacity>
                    
                    {['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'PICKED_UP'].includes(order.status) && (
                        <TouchableOpacity 
                            style={styles.trackBtnWrapper}
                            onPress={() => navigation.navigate('OrderTrackingScreen', { orderId: order.id })}
                        >
                            <LinearGradient
                                colors={[COLORS.primary, COLORS.primaryLight]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.trackBtn}
                            >
                                <MaterialIcons name="delivery-dining" size={20} color={COLORS.white} />
                                <Text style={styles.trackBtnText}>Track</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    )}
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar style="dark" />
            
            <SafeAreaView edges={['top']} style={styles.topBar}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color={COLORS.text.dark} />
                    </TouchableOpacity>
                    <Text style={[styles.headerTitle, TYPOGRAPHY.title]}>My Orders</Text>
                    <TouchableOpacity style={styles.searchBtn}>
                        <Ionicons name="search-outline" size={22} color={COLORS.text.dark} />
                    </TouchableOpacity>
                </View>

                {/* Modern Pill Tabs */}
                <View style={styles.tabContainer}>
                    <View style={styles.tabPill}>
                        <TouchableOpacity 
                            style={[styles.tab, activeTab === 'food' && styles.activeTab]} 
                            onPress={() => setActiveTab('food')}
                        >
                            <Text style={[styles.tabText, activeTab === 'food' && styles.activeTabText]}>Meals</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={[styles.tab, activeTab === 'grocery' && styles.activeTab]} 
                            onPress={() => setActiveTab('grocery')}
                        >
                            <Text style={[styles.tabText, activeTab === 'grocery' && styles.activeTabText]}>Essentials</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </SafeAreaView>

            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                    <Text style={styles.loadingText}>Fetching your orders...</Text>
                </View>
            ) : orders.length === 0 ? (
                <View style={styles.centerContainer}>
                    <Image 
                        source={{ uri: 'https://cdn-icons-png.flaticon.com/512/4076/4076432.png' }} 
                        style={styles.emptyImage} 
                    />
                    <Text style={styles.emptyTitle}>No {activeTab === 'food' ? 'Meals' : 'Essentials'} yet</Text>
                    <Text style={styles.emptySubtitle}>
                        Your order history will appear here once you place a request.
                    </Text>
                    <TouchableOpacity 
                        style={styles.orderNowBtn}
                        onPress={() => navigation.navigate('Dashboard')}
                    >
                        <LinearGradient
                            colors={[COLORS.primary, COLORS.primaryLight]}
                            style={styles.orderNowGradient}
                        >
                            <Text style={styles.orderNowText}>Order Now</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            ) : (
                <ScrollView 
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
                    }
                >
                    {orders.map(order => (
                        <OrderCard key={order.id} order={order} />
                    ))}
                    <View style={{ height: 40 }} />
                </ScrollView>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        backgroundColor: COLORS.background 
    },
    topBar: {
        backgroundColor: COLORS.white,
        ...SHADOWS.standard,
        elevation: 4,
        zIndex: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'android' ? 10 : 10,
        paddingBottom: 10,
    },
    backButton: { 
        width: 40, 
        height: 40, 
        justifyContent: 'center',
        alignItems: 'flex-start'
    },
    headerTitle: { 
        color: COLORS.text.dark,
        letterSpacing: 0.5,
    },
    searchBtn: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'flex-end'
    },
    tabContainer: {
        paddingHorizontal: 20,
        paddingBottom: 15,
        paddingTop: 5,
    },
    tabPill: {
        flexDirection: 'row',
        backgroundColor: COLORS.divider,
        borderRadius: 14,
        padding: 4,
    },
    tab: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 10,
    },
    activeTab: {
        backgroundColor: COLORS.white,
        ...SHADOWS.standard,
        elevation: 2,
    },
    tabText: {
        fontSize: 13,
        fontWeight: '700',
        color: COLORS.text.medium,
    },
    activeTabText: {
        color: COLORS.primary,
    },
    scrollContent: { 
        padding: 20,
        paddingTop: 10,
    },
    orderCard: {
        backgroundColor: COLORS.white,
        borderRadius: SPACING.borderRadius.card,
        marginBottom: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: COLORS.divider,
    },
    orderHeader: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        marginBottom: 16 
    },
    storeLogoBox: {
        padding: 2,
        borderRadius: 14,
        backgroundColor: COLORS.white,
        ...SHADOWS.standard,
        elevation: 2,
    },
    restaurantThumb: { 
        width: 46, 
        height: 46, 
        borderRadius: 12, 
        backgroundColor: COLORS.background 
    },
    headerInfo: { 
        flex: 1, 
        marginLeft: 12 
    },
    restaurantName: { 
        color: COLORS.text.dark,
        letterSpacing: -0.2,
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
    },
    orderDate: { 
        fontSize: 11, 
        color: COLORS.text.light,
        marginLeft: 4,
        fontWeight: '600',
    },
    statusBadge: { 
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10, 
        paddingVertical: 6, 
        borderRadius: 10 
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginRight: 6,
    },
    statusText: { 
        fontSize: 10, 
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    orderBody: { 
        paddingVertical: 16, 
        borderTopWidth: 1, 
        borderBottomWidth: 1, 
        borderColor: COLORS.divider,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    itemsRow: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginRight: 10,
    },
    orderItems: { 
        fontSize: 13, 
        color: COLORS.text.medium,
        marginLeft: 8,
        lineHeight: 18,
        fontWeight: '500',
    },
    priceContainer: {
        alignItems: 'flex-end',
    },
    totalLabel: { 
        fontSize: 10, 
        color: COLORS.text.light, 
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    totalAmount: { 
        fontSize: 18, 
        fontWeight: '900', 
        color: COLORS.text.dark,
        marginTop: 2,
    },
    footerActions: { 
        flexDirection: 'row', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginTop: 16 
    },
    viewDetailsBtn: { 
        flexDirection: 'row', 
        alignItems: 'center',
        backgroundColor: COLORS.divider + '50',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
    },
    viewDetailsText: { 
        fontSize: 13, 
        color: COLORS.text.medium, 
        fontWeight: '700', 
        marginRight: 6 
    },
    trackBtnWrapper: {
        borderRadius: 12,
        overflow: 'hidden',
        ...SHADOWS.standard,
    },
    trackBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    trackBtnText: { 
        color: COLORS.white, 
        fontSize: 14, 
        fontWeight: '800', 
        marginLeft: 6 
    },
    centerContainer: { 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        padding: 40,
        marginTop: -60,
    },
    loadingText: {
        marginTop: 15,
        fontSize: 15,
        color: COLORS.text.light,
        fontWeight: '600',
    },
    emptyImage: { 
        width: 140, 
        height: 140, 
        marginBottom: 25, 
        opacity: 0.9 
    },
    emptyTitle: { 
        fontSize: 22, 
        fontWeight: '900', 
        color: COLORS.text.dark, 
        marginBottom: 10 
    },
    emptySubtitle: { 
        fontSize: 14, 
        color: COLORS.text.light, 
        textAlign: 'center', 
        marginBottom: 30,
        lineHeight: 20,
        fontWeight: '500',
    },
    orderNowBtn: { 
        borderRadius: 16, 
        overflow: 'hidden',
        ...SHADOWS.standard,
        elevation: 4,
    },
    orderNowGradient: {
        paddingHorizontal: 35, 
        paddingVertical: 14, 
    },
    orderNowText: { 
        color: COLORS.white, 
        fontSize: 16, 
        fontWeight: '800',
        letterSpacing: 0.5,
    },
});
