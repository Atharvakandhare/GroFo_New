import React, { useState, useRef, useEffect } from 'react';
import {
    StyleSheet,
    Text,
    View,
    TouchableOpacity,
    ScrollView,
    TextInput,
    Animated,
    Dimensions,
    Platform,
    Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import LottieView from 'lottie-react-native';
import { CartContext } from './CartContext';
import { UserContext } from './UserContext';

const { width } = Dimensions.get('window');

export default function CartScreen({ navigation, route }) {
    const {
        cartItems,
        restaurantId: resId,
        restaurantName,
        addToCart,
        removeFromCart,
        clearCart,
        getCartTotal,
        appliedCoupon,
        setAppliedCoupon,
        discount: discountPercentage,
        setDiscount: setDiscountPercentage,
        checkFirstOrder
    } = React.useContext(CartContext);

    // 2. USER DATA
    const { user, token, activeAddress } = React.useContext(UserContext);

    // 3. COUPON & UI LOGIC
    const [couponCode, setCouponCode] = useState(appliedCoupon || '');
    const [showConfetti, setShowConfetti] = useState(false);
    const [isPlacingOrder, setIsPlacingOrder] = useState(false);

    const animationRef = useRef(null);
    const successOpacity = useRef(new Animated.Value(appliedCoupon ? 1 : 0)).current;

    const applyCoupon = async () => {
        const code = couponCode.toUpperCase();
        let discountPct = 0;

        if (code === 'GROFO10') {
            discountPct = 0.10;
        } else if (code === 'GROFO25') {
            discountPct = 0.25;
        } else if (code === 'GROFONEW50') {
            const isFirst = await checkFirstOrder();
            if (isFirst) {
                discountPct = 0.50;
            } else {
                Alert.alert("Coupon Invalid", "GROFONEW50 is only available for your first order.");
                return;
            }
        } else {
            Alert.alert("Invalid Coupon", "Try GROFO10, GROFO25, or GROFONEW50 (for first order)");
            return;
        }

        setAppliedCoupon(code);
        setDiscountPercentage(discountPct);
        setShowConfetti(true);

        setTimeout(() => {
            animationRef.current?.play();
        }, 100);

        Animated.timing(successOpacity, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true
        }).start();

        setTimeout(() => {
            setShowConfetti(false);
        }, 2500);
    };

    const removeCoupon = () => {
        setAppliedCoupon(null);
        setDiscountPercentage(0);
        setCouponCode('');
        successOpacity.setValue(0);
    };

    // 4. CART MATH
    const itemTotal = getCartTotal();
    const discountAmount = Math.round(itemTotal * discountPercentage);
    const deliveryFee = itemTotal >= 500 ? 0 : (itemTotal > 0 ? 40 : 0);
    const taxes = 0;
    const grandTotal = itemTotal > 0 ? (itemTotal + deliveryFee - discountAmount) : 0;

    const handlePlaceOrder = async () => {
        if (cartItems.length === 0) return;
        
        if (!user) {
            Alert.alert("Login Required", "Please log in to place an order.");
            navigation.navigate('Login');
            return;
        }

        if (!activeAddress) {
            Alert.alert("Missing Address", "Please select a delivery address.");
            navigation.navigate('AddressScreen');
            return;
        }

        setIsPlacingOrder(true);
        try {
            const payload = {
                addressId: activeAddress.id,
                paymentMethod: "COD", // Matching backend enum: COD, ONLINE, WALLET
                notes: "Please deliver at the gate."
            };

            const res = await fetch('http://10.0.2.2:5000/api/common/orders', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            const data = await res.json();

            if (res.ok && data.success) {
                clearCart();
                // Navigate to Order Tracking with the minted Order ID
                navigation.replace('OrderTrackingScreen', { orderId: data.order.id });
            } else {
                Alert.alert("Checkout Failed", data.message || "Something went wrong saving the order");
            }
        } catch (error) {
            console.error("Order Checkout err:", error);
            Alert.alert("Network Error", "Could not reach the server.");
        } finally {
            setIsPlacingOrder(false);
        }
    };

    const renderVegIcon = (isVeg) => {
        const vegColor = (isVeg === undefined || isVeg === true) ? '#4CAF50' : '#F44336';
        return (
            <View style={[styles.vegIconBox, { borderColor: vegColor }]}>
                <View style={[styles.vegIconDot, { backgroundColor: vegColor }]} />
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar style="dark" />

            {/* HEADER */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Your Cart</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                {/* ITEMS LIST */}
                <View style={styles.sectionBlock}>
                    <Text style={styles.sectionTitle}>Items Added</Text>
                    {cartItems.map((item, index) => (
                        <View key={item.id} style={[styles.cartItemRow, index !== cartItems.length - 1 && styles.borderBottom]}>
                            <View style={styles.itemInfo}>
                                {renderVegIcon(item.isVeg ?? item.is_veg)}
                                <Text style={styles.itemName}>{item.name}</Text>
                                <Text style={styles.itemPrice}>₹{item.price}</Text>
                            </View>

                            {/* Quantity Controls */}
                            <View style={styles.quantityBox}>
                                <TouchableOpacity
                                    style={styles.qtyBtn}
                                    onPress={() => removeFromCart(item.id)}
                                >
                                    <Feather name="minus" size={14} color="#FF5722" />
                                </TouchableOpacity>
                                <Text style={styles.qtyText}>{item.quantity}</Text>
                                <TouchableOpacity
                                    style={styles.qtyBtn}
                                    onPress={() => addToCart(item, { id: restaurantName })} // Re-adding the same item
                                >
                                    <Feather name="plus" size={14} color="#FF5722" />
                                </TouchableOpacity>
                            </View>

                            <Text style={styles.itemTotal}>₹{item.price * item.quantity}</Text>
                        </View>
                    ))}

                    <TouchableOpacity style={styles.addMoreBtn}>
                        <Ionicons name="add-circle-outline" size={18} color="#FF5722" />
                        <Text style={styles.addMoreText}>Add more items</Text>
                    </TouchableOpacity>
                </View>

                {/* COUPON SECTION */}
                <View style={styles.sectionBlock}>
                    <View style={styles.couponRow}>
                        <Ionicons name="pricetag" size={20} color="#FF5722" />
                        <TextInput
                            style={styles.couponInput}
                            placeholder="Enter Coupon (GROFO10, GROFO25, GROFONEW50)"
                            value={couponCode}
                            onChangeText={setCouponCode}
                            autoCapitalize="characters"
                            editable={!appliedCoupon}
                        />
                        {appliedCoupon ? (
                            <TouchableOpacity style={styles.removeCouponBtn} onPress={removeCoupon}>
                                <Text style={styles.removeCouponText}>REMOVE</Text>
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity style={styles.applyBtn} onPress={applyCoupon}>
                                <Text style={styles.applyBtnText}>APPLY</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    <Animated.Text style={[styles.successText, { opacity: successOpacity }]}>
                        🎉 '{appliedCoupon}' applied! You saved ₹{discountAmount}.
                    </Animated.Text>
                </View>

                {/* DELIVERY ADDRESS SECTION */}
                <View style={styles.sectionBlock}>
                    <View style={styles.addressHeaderRow}>
                        <Text style={styles.sectionTitle}>Delivery Address</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('AddressScreen')}>
                            <Text style={styles.changeText}>CHANGE</Text>
                        </TouchableOpacity>
                    </View>
                    
                    {activeAddress ? (
                        <View style={styles.selectedAddressBox}>
                            <View style={styles.addressIconCircle}>
                                <Ionicons 
                                    name={activeAddress.label === 'HOME' ? 'home' : (activeAddress.label === 'WORK' ? 'briefcase' : 'location')} 
                                    size={18} 
                                    color="#FF5722" 
                                />
                            </View>
                            <View style={styles.addressTextContent}>
                                <Text style={styles.addressLabelText}>{activeAddress.label || 'LOCATION'}</Text>
                                <Text style={styles.addressValueText} numberOfLines={2}>
                                    {activeAddress.addressText}
                                </Text>
                            </View>
                        </View>
                    ) : (
                        <TouchableOpacity 
                            style={styles.noAddressBtn}
                            onPress={() => navigation.navigate('AddressScreen')}
                        >
                            <Ionicons name="add-circle-outline" size={20} color="#FF5722" />
                            <Text style={styles.noAddressText}>Add Delivery Address</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {/* BILL DETAILS */}
                <View style={styles.sectionBlock}>
                    <Text style={styles.sectionTitle}>Bill Details</Text>

                    <View style={styles.billRow}>
                        <Text style={styles.billLabel}>Item Total</Text>
                        <Text style={styles.billValue}>₹{itemTotal}</Text>
                    </View>

                    <View style={styles.billRow}>
                        <Text style={styles.billLabel}>Delivery Fee</Text>
                        <Text style={styles.billValue}>₹{deliveryFee}</Text>
                    </View>

                    <View style={styles.billRow}>
                        <Text style={styles.billLabel}>Taxes & Charges</Text>
                        <Text style={styles.billValue}>₹{taxes}</Text>
                    </View>

                    {discountAmount > 0 && (
                        <View style={styles.billRow}>
                            <Text style={[styles.billLabel, { color: '#4CAF50', fontWeight: 'bold' }]}>Coupon Discount ({Math.round(discountPercentage * 100)}%)</Text>
                            <Text style={[styles.billValue, { color: '#4CAF50', fontWeight: 'bold' }]}>- ₹{discountAmount}</Text>
                        </View>
                    )}

                    <View style={[styles.billRow, styles.grandTotalRow]}>
                        <Text style={styles.grandTotalLabel}>To Pay</Text>
                        <Text style={styles.grandTotalValue}>₹{grandTotal}</Text>
                    </View>
                </View>

            </ScrollView>

            {/* BOTTOM CHECKOUT STRIP */}
            <View style={styles.checkoutStrip}>
                <View style={styles.checkoutTotalCol}>
                    <Text style={styles.checkoutTotalValue}>₹{grandTotal}</Text>
                    <Text style={styles.checkoutTotalLabel}>TOTAL</Text>
                </View>

                <TouchableOpacity
                    style={[styles.payButton, (isPlacingOrder || cartItems.length === 0) && { opacity: 0.7 }]}
                    activeOpacity={0.8}
                    onPress={handlePlaceOrder}
                    disabled={isPlacingOrder || cartItems.length === 0}
                >
                    <Text style={styles.payButtonText}>
                        {isPlacingOrder ? "Placing..." : "Place Order"}
                    </Text>
                    {!isPlacingOrder && <Ionicons name="chevron-forward" size={18} color="#FFF" style={{ marginLeft: 5 }} />}
                </TouchableOpacity>
            </View>

            {/* CONFETTI ANIMATION OVERLAY */}
            {showConfetti && (
                <View style={styles.confettiOverlay} pointerEvents="none">
                    <LottieView
                        ref={animationRef}
                        source={{ uri: 'https://assets2.lottiefiles.com/packages/lf20_u4yrau.json' }} // Public Lottie JSON for Celebration
                        autoPlay={false}
                        loop={false}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                    />
                </View>
            )}

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F5F5',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingTop: 10,
        paddingBottom: 15,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#EEEEEE',
    },
    backButton: {
        padding: 5,
        marginRight: 10,
    },
    headerTitle: {
        flex: 1,
        fontSize: 18,
        fontWeight: '900',
        color: '#222',
        textAlign: 'center',
    },
    scrollContent: {
        padding: 15,
        paddingBottom: 100, // Space for checkout strip
    },
    sectionBlock: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 15,
        marginBottom: 15,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '900',
        color: '#333',
        marginBottom: 15,
    },
    cartItemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
    },
    borderBottom: {
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    vegIconBox: {
        width: 12,
        height: 12,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
        borderRadius: 2,
    },
    vegIconDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    itemInfo: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    itemName: {
        fontSize: 14,
        fontWeight: '600',
        color: '#444',
        flex: 1,
    },
    itemPrice: {
        fontSize: 14,
        color: '#888',
        marginLeft: 10,
    },
    quantityBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF3E0',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#FFCCBC',
        marginHorizontal: 15,
    },
    qtyBtn: {
        paddingHorizontal: 8,
        paddingVertical: 6,
    },
    qtyText: {
        fontWeight: 'bold',
        fontSize: 14,
        color: '#FF5722',
        paddingHorizontal: 4,
    },
    itemTotal: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#222',
        width: 50,
        textAlign: 'right',
    },
    addMoreBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 15,
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: '#F0F0F0',
    },
    addMoreText: {
        color: '#FF5722',
        fontWeight: 'bold',
        marginLeft: 5,
        fontSize: 14,
    },
    addressHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    changeText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#FF5722',
    },
    selectedAddressBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF9F7',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#FFECE6',
    },
    addressIconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#FFEBE6',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    addressTextContent: {
        flex: 1,
    },
    addressLabelText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 2,
    },
    addressValueText: {
        fontSize: 13,
        color: '#666',
        lineHeight: 18,
    },
    noAddressBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderWidth: 1,
        borderColor: '#FF5722',
        borderStyle: 'dashed',
        borderRadius: 12,
    },
    noAddressText: {
        marginLeft: 8,
        fontSize: 14,
        fontWeight: '600',
        color: '#FF5722',
    },
    couponRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FAFAFA',
        borderWidth: 1,
        borderColor: '#EEEEEE',
        borderRadius: 10,
        paddingHorizontal: 12,
        height: 50,
    },
    couponInput: {
        flex: 1,
        marginLeft: 10,
        fontSize: 14,
        fontWeight: 'bold',
        color: '#333',
    },
    applyBtn: {
        paddingHorizontal: 10,
    },
    applyBtnText: {
        fontWeight: '900',
        color: '#FF5722',
    },
    removeCouponBtn: {
        paddingHorizontal: 10,
    },
    removeCouponText: {
        fontWeight: '900',
        color: '#F44336',
    },
    successText: {
        color: '#4CAF50',
        fontWeight: 'bold',
        fontSize: 12,
        marginTop: 10,
    },
    billRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    billLabel: {
        fontSize: 13,
        color: '#666',
    },
    billValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#444',
    },
    grandTotalRow: {
        borderTopWidth: 1,
        borderTopColor: '#EEEEEE',
        paddingTop: 15,
        marginTop: 5,
        marginBottom: 0,
    },
    grandTotalLabel: {
        fontSize: 16,
        fontWeight: '900',
        color: '#222',
    },
    grandTotalValue: {
        fontSize: 18,
        fontWeight: '900',
        color: '#222',
    },
    checkoutStrip: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingTop: 15,
        paddingBottom: Platform.OS === 'ios' ? 30 : 20,
        borderTopWidth: 1,
        borderTopColor: '#EEEEEE',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 10,
    },
    checkoutTotalCol: {
        flex: 1,
        justifyContent: 'center',
    },
    checkoutTotalValue: {
        fontSize: 20,
        fontWeight: '900',
        color: '#222',
    },
    checkoutTotalLabel: {
        fontSize: 10,
        color: '#4CAF50',
        fontWeight: 'bold',
        marginTop: 2,
    },
    payButton: {
        backgroundColor: '#4CAF50', // Green for success/payment
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 30,
        paddingVertical: 14,
    },
    payButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    confettiOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 999,
        justifyContent: 'center',
        alignItems: 'center',
    }
});
