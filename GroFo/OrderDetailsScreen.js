import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    Text,
    View,
    SafeAreaView,
    ScrollView,
    TouchableOpacity,
    Image,
    Platform,
    ActivityIndicator
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { UserContext } from './UserContext';
import { useContext } from 'react';
import { FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function OrderDetailsScreen({ navigation, route }) {
    const { orderId } = route.params;
    const { token, setUser } = useContext(UserContext);
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);

    // Helper to fix localhost URLs for Android Emulator
    const getSafeUri = (uri) => {
        if (!uri) return null;
        if (Platform.OS === 'android' && uri.includes('localhost')) {
            return uri.replace('localhost', '10.0.2.2');
        }
        return uri;
    };

    useEffect(() => {
        const fetchOrderDetails = async () => {
            if (!token) return;
            try {
                const response = await fetch(`http://10.0.2.2:5000/api/common/orders/${orderId}`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                const data = await response.json();
                if (data.success) {
                    setOrder(data.order);
                } else if (response.status === 401 || (data.message && data.message.toLowerCase().includes('token'))) {
                    // Token expired or invalid
                    setUser(null);
                    navigation.replace('Login');
                }
            } catch (error) {
                console.error("Error fetching order details:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchOrderDetails();
    }, [orderId, token]);

    if (loading || !order) {
        return (
            <View style={styles.loaderContainer}>
                <ActivityIndicator size="large" color="#FF5722" />
            </View>
        );
    }

    const BillRow = ({ label, value, isTotal = false }) => (
        <View style={[styles.billRow, isTotal && styles.totalRow]}>
            <Text style={[styles.billLabel, isTotal && styles.totalLabel]}>{label}</Text>
            <Text style={[styles.billValue, isTotal && styles.totalValue]}>₹{value}</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar style="dark" />
            
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitle}>Order Summary</Text>
                    <Text style={styles.headerSubtitle}>#{order.orderNumber}</Text>
                </View>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                
                {/* Restaurant Info */}
                <View style={styles.sectionCard}>
                    <View style={styles.restaurantInfo}>
                        <Image source={{ uri: getSafeUri(order.store?.logo) || 'https://via.placeholder.com/150' }} style={styles.restaurantImage} />
                        <View style={styles.restaurantTextInfo}>
                            <Text style={styles.restaurantName}>{order.store?.name}</Text>
                            <Text style={styles.orderTime}>
                                Ordered on {new Date(order.createdAt).toLocaleString('en-IN', { 
                                    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' 
                                })}
                            </Text>
                        </View>
                        <View style={[styles.statusBadge, { backgroundColor: (order.store?.storeCategory === 'FARM' ? '#E8F5E9' : getStatusColor(order.status) + '20') }]}>
                            <Text style={[styles.statusText, { color: (order.store?.storeCategory === 'FARM' ? '#2E7D32' : getStatusColor(order.status)) }]}>
                                {order.status === 'READY' ? (order.store?.storeCategory === 'FARM' ? 'PACKED & FRESH' : 'ORDER READY') : order.status}
                            </Text>
                        </View>
                    </View>
                    
                    {['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'PICKED_UP'].includes(order.status) && (
                        <TouchableOpacity 
                            style={[styles.trackOrderBtn, order.store?.storeCategory === 'FARM' && { backgroundColor: '#2E7D32' }]}
                            onPress={() => navigation.navigate('OrderTrackingScreen', { orderId: order.id })}
                        >
                            <MaterialCommunityIcons name="map-marker-path" size={20} color="#FFF" />
                            <Text style={styles.trackOrderText}>Track Live Order</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {/* Eco Impact (Conditional for Farm) */}
                {order.store?.storeCategory === 'FARM' && (
                    <View style={styles.ecoImpactCard}>
                        <LinearGradient colors={['#E8F5E9', '#F1F8E9']} style={styles.ecoGradient}>
                            <FontAwesome5 name="seedling" size={20} color="#2E7D32" />
                            <View style={styles.ecoInfo}>
                                <Text style={styles.ecoTitle}>Your Farm Impact</Text>
                                <Text style={styles.ecoDesc}>By ordering direct, you saved ~2kg of CO2 and supported a local farming family.</Text>
                            </View>
                        </LinearGradient>
                    </View>
                )}

                {/* Items List */}
                <View style={styles.sectionCard}>
                    <Text style={styles.sectionTitle}>Order Items</Text>
                    {order.items?.map((item, index) => (
                        <View key={index} style={styles.itemRow}>
                            <View style={styles.itemVegBadge}>
                                <View style={[styles.vegDot, { backgroundColor: '#4CAF50' }]} />
                            </View>
                            <Text style={styles.itemName}>{item.quantity} x {item.productName}</Text>
                            <Text style={styles.itemPrice}>₹{item.price * item.quantity}</Text>
                        </View>
                    ))}
                </View>

                {/* Bill Breakdown */}
                <View style={styles.sectionCard}>
                    <Text style={styles.sectionTitle}>Bill Details</Text>
                    <BillRow label="Item Total" value={order.subtotal} />
                    <BillRow label="Delivery Fee" value={order.deliveryFee} />
                    {order.discount > 0 && (
                        <View style={styles.billRow}>
                            <Text style={[styles.billLabel, { color: '#4CAF50' }]}>Discount Applied</Text>
                            <Text style={[styles.billValue, { color: '#4CAF50' }]}>-₹{order.discount}</Text>
                        </View>
                    )}
                    <View style={styles.divider} />
                    <BillRow label="Total Amount" value={order.totalAmount} isTotal />
                    <View style={styles.paymentBadge}>
                        <Ionicons name="card" size={14} color="#666" />
                        <Text style={styles.paymentText}>Paid via {order.paymentMethod}</Text>
                    </View>
                </View>

                {order.status === 'DELIVERED' && (
                    <TouchableOpacity 
                        style={styles.returnExchangeBtn}
                        onPress={() => navigation.navigate('ReturnExchange', { order })}
                    >
                        <MaterialCommunityIcons name="swap-horizontal" size={20} color="#FFF" />
                        <Text style={styles.returnExchangeText}>Return or Exchange Items</Text>
                    </TouchableOpacity>
                )}

                {/* Support Block */}
                <TouchableOpacity 
                    style={styles.supportBtn}
                    onPress={() => navigation.navigate('HelpSupport', { orderId: order.id })}
                >
                    <Ionicons name="help-buoy" size={20} color="#FF5722" />
                    <Text style={styles.supportText}>Need help with this order?</Text>
                </TouchableOpacity>

                <View style={{ height: 40 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const getStatusColor = (status) => {
    switch (status) {
        case 'DELIVERED': return '#4CAF50';
        case 'CANCELLED': return '#F44336';
        case 'PLACED': return '#2196F3';
        case 'READY': return '#FF9800';
        default: return '#FF9800';
    }
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8F9FA' },
    loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'android' ? 45 : 10,
        paddingBottom: 15,
        backgroundColor: '#FFF',
    },
    backButton: { width: 40, height: 40, justifyContent: 'center' },
    headerTitleContainer: { flex: 1, alignItems: 'center' },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#111' },
    headerSubtitle: { fontSize: 12, color: '#888', fontWeight: '900' },
    scrollContent: { padding: 15 },
    sectionCard: {
        backgroundColor: '#FFF',
        borderRadius: 20,
        padding: 20,
        marginBottom: 15,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
    },
    restaurantInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    restaurantImage: { width: 50, height: 50, borderRadius: 12 },
    restaurantTextInfo: { flex: 1, marginLeft: 15 },
    restaurantName: { fontSize: 18, fontWeight: '900', color: '#222' },
    orderTime: { fontSize: 12, color: '#888', marginTop: 2 },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, alignSelf: 'flex-start', marginTop: 5 },
    statusText: { fontSize: 11, fontWeight: 'bold' },
    trackOrderBtn: {
        backgroundColor: '#FF5722',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 12,
        marginTop: 5,
    },
    trackOrderText: { color: '#FFF', fontWeight: 'bold', marginLeft: 8 },
    sectionTitle: { fontSize: 14, fontWeight: '900', color: '#444', marginBottom: 15, textTransform: 'uppercase' },
    itemRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    itemVegBadge: { width: 14, height: 14, borderWidth: 1, borderColor: '#EEE', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
    vegDot: { width: 6, height: 6, borderRadius: 3 },
    itemName: { flex: 1, fontSize: 15, color: '#333', fontWeight: '500' },
    itemPrice: { fontSize: 15, color: '#333', fontWeight: 'bold' },
    billRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    billLabel: { fontSize: 14, color: '#666' },
    billValue: { fontSize: 14, color: '#333', fontWeight: '500' },
    divider: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 10 },
    totalRow: { marginTop: 5 },
    totalLabel: { fontSize: 16, fontWeight: '900', color: '#111' },
    totalValue: { fontSize: 16, fontWeight: '900', color: '#FF5722' },
    paymentBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F5F5F5',
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
        marginTop: 15,
    },
    paymentText: { fontSize: 11, color: '#666', marginLeft: 5, fontWeight: 'bold' },
    supportBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 15,
        backgroundColor: '#FFF',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#FFE0B2',
    },
    supportText: { color: '#FF5722', fontWeight: 'bold', marginLeft: 8 },
    returnExchangeBtn: {
        backgroundColor: '#FF5722',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 15,
        borderRadius: 16,
        marginTop: 10,
        marginBottom: 12,
    },
    returnExchangeText: { color: '#FFF', fontWeight: 'bold', marginLeft: 8 },
    ecoImpactCard: {
        marginBottom: 15,
        borderRadius: 20,
        overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
    },
    ecoGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
    },
    ecoInfo: {
        marginLeft: 15,
        flex: 1,
    },
    ecoTitle: {
        fontSize: 14,
        fontWeight: '900',
        color: '#1B5E20',
        marginBottom: 2,
    },
    ecoDesc: {
        fontSize: 11,
        color: '#2E7D32',
        lineHeight: 16,
    },
});
