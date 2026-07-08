import React, { useState, useContext } from 'react';
import {
    StyleSheet,
    Text,
    View,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    TextInput,
    Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { UserContext } from './UserContext';
import { COLORS, SHADOWS, TYPOGRAPHY } from './Theme';

const RETURN_REASONS = [
    { label: 'Wrong Item Delivered', value: 'WRONG_ITEM' },
    { label: 'Damaged / Broken Product', value: 'DAMAGED' },
    { label: 'Expired Product', value: 'EXPIRED' },
    { label: 'Change of Mind', value: 'CHANGE_OF_MIND' },
    { label: 'Quantity Mismatch', value: 'QUANTITY_MISMATCH' },
    { label: 'Quality Issue / Rotten Food', value: 'QUALITY_ISSUE' },
    { label: 'Not as Described', value: 'NOT_AS_DESCRIBED' },
    { label: 'Missing Parts / Items', value: 'MISSING_PARTS' }
];

const EXCHANGE_REASONS = [
    { label: 'Wrong Size', value: 'WRONG_SIZE' },
    { label: 'Wrong Variant / Flavor', value: 'WRONG_VARIANT' },
    { label: 'Damaged Product', value: 'DAMAGED' },
    { label: 'Defective Product', value: 'DEFECTIVE' },
    { label: 'Not as Described', value: 'NOT_AS_DESCRIBED' }
];

const REFUND_METHODS = [
    { label: 'Original Payment Method', value: 'ORIGINAL_PAYMENT', desc: 'Back to your bank/card in 5-7 days' },
    { label: 'Wallet Credit', value: 'WALLET_CREDIT', desc: 'Instantly credited to GroFo Wallet' },
    { label: 'Bank Transfer', value: 'BANK_TRANSFER', desc: 'Direct NEFT transfer to your account' }
];

export default function ReturnExchangeScreen({ route, navigation }) {
    const { order } = route.params;
    const { token } = useContext(UserContext);
    const insets = useSafeAreaInsets();

    const [requestType, setRequestType] = useState('return'); // 'return' | 'exchange'
    
    // Return form states
    const [selectedItems, setSelectedItems] = useState({}); // { orderItemId: { selected: bool, qty: number } }
    const [returnReason, setReturnReason] = useState(RETURN_REASONS[0].value);
    const [refundMethod, setRefundMethod] = useState(REFUND_METHODS[1].value); // default wallet

    // Exchange form states
    const [exchangeItemId, setExchangeItemId] = useState(null); // single item selected
    const [exchangeQty, setExchangeQty] = useState(1);
    const [exchangeReason, setExchangeReason] = useState(EXCHANGE_REASONS[0].value);

    // Common states
    const [comments, setComments] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [successData, setSuccessData] = useState(null);

    const toggleItemSelection = (itemId, maxQty) => {
        setSelectedItems(prev => {
            const isSelected = !prev[itemId]?.selected;
            return {
                ...prev,
                [itemId]: {
                    selected: isSelected,
                    qty: isSelected ? 1 : 0
                }
            };
        });
    };

    const updateItemQty = (itemId, change, maxQty) => {
        setSelectedItems(prev => {
            const current = prev[itemId] || { selected: false, qty: 0 };
            let newQty = current.qty + change;
            if (newQty < 1) newQty = 1;
            if (newQty > maxQty) newQty = maxQty;
            return {
                ...prev,
                [itemId]: { ...current, qty: newQty }
            };
        });
    };

    const handleReturnSubmit = async () => {
        // Collect selected items
        const itemsToReturn = Object.keys(selectedItems)
            .filter(id => selectedItems[id].selected)
            .map(id => ({
                orderItemId: id,
                quantity: selectedItems[id].qty
            }));

        if (itemsToReturn.length === 0) {
            Alert.alert("Selection Required", "Please select at least one item to return.");
            return;
        }

        setSubmitting(true);
        try {
            const body = {
                orderId: order.id,
                reason: returnReason,
                items: itemsToReturn,
                refundMethod: refundMethod,
                reasonDetails: comments
            };

            const res = await fetch('http://10.0.2.2:5000/api/support/returns', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(body)
            });

            const data = await res.json();
            if (data.success) {
                setSuccessData(data.data);
                setSuccess(true);
            } else {
                Alert.alert("Failed", data.message || "Failed to submit return request.");
            }
        } catch (err) {
            Alert.alert("Error", "Network connection failed.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleExchangeSubmit = async () => {
        if (!exchangeItemId) {
            Alert.alert("Selection Required", "Please select one item to exchange.");
            return;
        }

        setSubmitting(true);
        try {
            const body = {
                orderId: order.id,
                orderItemId: exchangeItemId,
                reason: exchangeReason,
                replacementQuantity: exchangeQty,
                reasonDetails: comments
            };

            const res = await fetch('http://10.0.2.2:5000/api/support/exchanges', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(body)
            });

            const data = await res.json();
            if (data.success) {
                setSuccessData(data.data);
                setSuccess(true);
            } else {
                Alert.alert("Failed", data.message || "Failed to submit exchange request.");
            }
        } catch (err) {
            Alert.alert("Error", "Network connection failed.");
        } finally {
            setSubmitting(false);
        }
    };

    if (success) {
        return (
            <View style={styles.successContainer}>
                <StatusBar style="light" />
                <LinearGradient
                    colors={[COLORS.primary, COLORS.secondary]}
                    style={[styles.successGradient, { paddingTop: insets.top }]}
                >
                    <View style={styles.successContent}>
                        <View style={styles.successIconOuter}>
                            <Ionicons name="checkmark-done-circle" size={80} color="#FFF" />
                        </View>
                        <Text style={styles.successTitle}>Request Submitted!</Text>
                        <Text style={styles.successDesc}>
                            Your {requestType === 'return' ? 'return refund' : 'product exchange'} request was successfully filed.
                        </Text>
                        <View style={styles.successCard}>
                            <Text style={styles.successCardTitle}>Request Details</Text>
                            <View style={styles.successCardRow}>
                                <Text style={styles.successCardLabel}>Order Number:</Text>
                                <Text style={styles.successCardVal}>#{order.orderNumber}</Text>
                            </View>
                            <View style={styles.successCardRow}>
                                <Text style={styles.successCardLabel}>Request ID:</Text>
                                <Text style={styles.successCardVal}>{(successData?.returnNumber || successData?.exchangeNumber || successData?.id || '').substring(0, 15).toUpperCase()}</Text>
                            </View>
                            <View style={styles.successCardRow}>
                                <Text style={styles.successCardLabel}>Status:</Text>
                                <Text style={[styles.successCardVal, { color: COLORS.primary }]}>{successData?.status || 'REQUESTED'}</Text>
                            </View>
                        </View>

                        <TouchableOpacity 
                            style={styles.doneBtn}
                            onPress={() => navigation.navigate('HelpSupport')}
                        >
                            <Text style={styles.doneBtnText}>Go to Support Dashboard</Text>
                        </TouchableOpacity>
                    </View>
                </LinearGradient>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            
            {/* Header */}
            <LinearGradient
                colors={[COLORS.primary, COLORS.secondary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.header, { paddingTop: insets.top + 10 }]}
            >
                <View style={styles.headerRow}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
                        <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Return & Exchange</Text>
                    <View style={{ width: 40 }} />
                </View>
                <Text style={styles.headerSubtitle}>Order #{order.orderNumber}</Text>
            </LinearGradient>

            {/* Request Type Selector */}
            <View style={styles.typeSelector}>
                <TouchableOpacity 
                    style={[styles.typeTab, requestType === 'return' && styles.activeTypeTab]}
                    onPress={() => setRequestType('return')}
                >
                    <MaterialCommunityIcons name="keyboard-return" size={20} color={requestType === 'return' ? '#FFF' : COLORS.primary} />
                    <Text style={[styles.typeTabText, requestType === 'return' && styles.activeTypeTabText]}>Return Items</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    style={[styles.typeTab, requestType === 'exchange' && styles.activeTypeTab]}
                    onPress={() => setRequestType('exchange')}
                >
                    <MaterialCommunityIcons name="swap-horizontal" size={20} color={requestType === 'exchange' ? '#FFF' : COLORS.primary} />
                    <Text style={[styles.typeTabText, requestType === 'exchange' && styles.activeTypeTabText]}>Exchange Variant</Text>
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <Text style={styles.sectionTitle}>Select items from order</Text>
                
                {order.items?.map((item) => {
                    const isSelected = requestType === 'return' 
                        ? selectedItems[item.id]?.selected 
                        : exchangeItemId === item.id;
                    const qty = requestType === 'return'
                        ? selectedItems[item.id]?.qty || 1
                        : exchangeQty;

                    return (
                        <TouchableOpacity 
                            key={item.id}
                            style={[styles.itemCard, isSelected && styles.itemCardSelected, SHADOWS.standard]}
                            activeOpacity={0.9}
                            onPress={() => {
                                if (requestType === 'return') {
                                    toggleItemSelection(item.id, item.quantity);
                                } else {
                                    setExchangeItemId(item.id);
                                    if (qty > item.quantity) setExchangeQty(item.quantity);
                                }
                            }}
                        >
                            <View style={styles.itemHeader}>
                                <View style={styles.itemCheckRow}>
                                    <Ionicons 
                                        name={isSelected ? "checkbox" : "square-outline"} 
                                        size={22} 
                                        color={isSelected ? COLORS.primary : '#AAA'} 
                                    />
                                    <Text style={styles.itemName} numberOfLines={1}>{item.productName}</Text>
                                </View>
                                <Text style={styles.itemPrice}>₹{item.price * item.quantity}</Text>
                            </View>
                            <Text style={styles.itemSubtext}>Ordered Qty: {item.quantity} | Price: ₹{item.price}</Text>

                            {/* Qty and reason selector shown only when item is selected */}
                            {isSelected && (
                                <View style={styles.itemDetailsSection}>
                                    <View style={styles.qtyRow}>
                                        <Text style={styles.qtyLabel}>Quantity:</Text>
                                        <View style={styles.qtyControls}>
                                            <TouchableOpacity 
                                                style={styles.qtyBtn}
                                                onPress={() => {
                                                    if (requestType === 'return') {
                                                        updateItemQty(item.id, -1, item.quantity);
                                                    } else {
                                                        if (exchangeQty > 1) setExchangeQty(prev => prev - 1);
                                                    }
                                                }}
                                            >
                                                <Ionicons name="remove" size={16} color="#333" />
                                            </TouchableOpacity>
                                            <Text style={styles.qtyVal}>{qty}</Text>
                                            <TouchableOpacity 
                                                style={styles.qtyBtn}
                                                onPress={() => {
                                                    if (requestType === 'return') {
                                                        updateItemQty(item.id, 1, item.quantity);
                                                    } else {
                                                        if (exchangeQty < item.quantity) setExchangeQty(prev => prev + 1);
                                                    }
                                                }}
                                            >
                                                <Ionicons name="add" size={16} color="#333" />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </View>
                            )}
                        </TouchableOpacity>
                    );
                })}

                {requestType === 'return' ? (
                    <>
                        {/* Return details form */}
                        <Text style={styles.sectionTitle}>Select return reason</Text>
                        <View style={styles.reasonsContainer}>
                            {RETURN_REASONS.map((r) => (
                                <TouchableOpacity 
                                    key={r.value}
                                    style={[styles.reasonPill, returnReason === r.value && styles.activeReasonPill]}
                                    onPress={() => setReturnReason(r.value)}
                                >
                                    <Text style={[styles.reasonPillText, returnReason === r.value && styles.activeReasonPillText]}>
                                        {r.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <Text style={styles.sectionTitle}>Select refund method</Text>
                        {REFUND_METHODS.map((m) => (
                            <TouchableOpacity 
                                key={m.value}
                                style={[styles.refundCard, refundMethod === m.value && styles.activeRefundCard, SHADOWS.standard]}
                                onPress={() => setRefundMethod(m.value)}
                                activeOpacity={0.8}
                            >
                                <Ionicons 
                                    name={refundMethod === m.value ? "radio-button-on" : "radio-button-off"} 
                                    size={20} 
                                    color={refundMethod === m.value ? COLORS.primary : '#888'} 
                                    style={{ marginRight: 15 }}
                                />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.refundMethodName}>{m.label}</Text>
                                    <Text style={styles.refundMethodDesc}>{m.desc}</Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </>
                ) : (
                    <>
                        {/* Exchange details form */}
                        <Text style={styles.sectionTitle}>Select exchange reason</Text>
                        <View style={styles.reasonsContainer}>
                            {EXCHANGE_REASONS.map((r) => (
                                <TouchableOpacity 
                                    key={r.value}
                                    style={[styles.reasonPill, exchangeReason === r.value && styles.activeReasonPill]}
                                    onPress={() => setExchangeReason(r.value)}
                                >
                                    <Text style={[styles.reasonPillText, exchangeReason === r.value && styles.activeReasonPillText]}>
                                        {r.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </>
                )}

                <Text style={styles.sectionTitle}>Comments / Additional Details</Text>
                <TextInput 
                    style={styles.commentInput}
                    placeholder="Enter any additional detail to help our quality analysis team..."
                    placeholderTextColor="#AAA"
                    value={comments}
                    onChangeText={setComments}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                />

                <TouchableOpacity 
                    style={[styles.submitBtn, submitting && { opacity: 0.8 }]}
                    onPress={requestType === 'return' ? handleReturnSubmit : handleExchangeSubmit}
                    disabled={submitting}
                >
                    {submitting ? (
                        <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                        <>
                            <Text style={styles.submitBtnText}>
                                {requestType === 'return' ? 'Submit Return Request' : 'Submit Exchange Request'}
                            </Text>
                            <Ionicons name="arrow-forward" size={18} color="#FFF" style={{ marginLeft: 8 }} />
                        </>
                    )}
                </TouchableOpacity>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    header: { paddingBottom: 20, paddingHorizontal: 20 },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerBtn: { width: 40, height: 40, justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.white, textAlign: 'center', flex: 1 },
    headerSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.7)', textAlign: 'center', fontWeight: 'bold', marginTop: 4 },

    // Request Type Selector
    typeSelector: { flexDirection: 'row', padding: 8, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
    typeTab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: '#FFEBE0', marginHorizontal: 4 },
    activeTypeTab: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    typeTabText: { fontSize: 13, fontWeight: '900', color: COLORS.primary, marginLeft: 8 },
    activeTypeTabText: { color: '#FFF' },

    scrollContent: { padding: 15 },
    sectionTitle: { fontSize: 13, fontWeight: '900', color: '#555', textTransform: 'uppercase', marginTop: 20, marginBottom: 12, letterSpacing: 0.5 },

    // Item Card
    itemCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 15, marginBottom: 12, borderTextWidth: 1, borderColor: '#F0F0F0' },
    itemCardSelected: { borderColor: COLORS.primary, borderWidth: 1.5, padding: 13.5 },
    itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    itemCheckRow: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 10 },
    itemName: { fontSize: 15, fontWeight: 'bold', color: '#222', marginLeft: 10 },
    itemPrice: { fontSize: 15, fontWeight: 'bold', color: '#111' },
    itemSubtext: { fontSize: 12, color: '#888', marginTop: 4, marginLeft: 32, fontWeight: '500' },
    
    itemDetailsSection: { marginTop: 12, borderTopWidth: 1, borderTopColor: '#F5F5F5', paddingTop: 12, marginLeft: 32 },
    qtyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    qtyLabel: { fontSize: 13, color: '#555', fontWeight: 'bold' },
    qtyControls: { flexDirection: 'row', alignItems: 'center' },
    qtyBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center' },
    qtyVal: { fontSize: 14, fontWeight: 'bold', color: '#222', marginHorizontal: 15 },

    // Reasons pills
    reasonsContainer: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
    reasonPill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: '#ECEFF1', marginRight: 8, marginBottom: 8 },
    activeReasonPill: { backgroundColor: COLORS.primary },
    reasonPillText: { fontSize: 12, color: '#555', fontWeight: 'bold' },
    activeReasonPillText: { color: '#FFF' },

    // Refund Card
    refundCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 16, padding: 15, marginBottom: 10, borderWidth: 1, borderColor: '#F0F0F0' },
    activeRefundCard: { borderColor: COLORS.primary, borderWidth: 1.5, padding: 14 },
    refundMethodName: { fontSize: 14, fontWeight: 'bold', color: '#222' },
    refundMethodDesc: { fontSize: 11, color: '#777', marginTop: 2, fontWeight: '500' },

    commentInput: { borderWidth: 1, borderColor: '#DDD', borderRadius: 16, padding: 15, minHeight: 90, fontSize: 14, color: '#333', backgroundColor: '#FFF', marginBottom: 20 },
    submitBtn: { backgroundColor: COLORS.primary, borderRadius: 16, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },

    // Success Screen
    successContainer: { flex: 1 },
    successGradient: { flex: 1, padding: 25, justifyContent: 'center' },
    successContent: { alignItems: 'center' },
    successIconOuter: { width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginBottom: 25 },
    successTitle: { fontSize: 26, fontWeight: '900', color: '#FFF', marginBottom: 10 },
    successDesc: { fontSize: 15, color: 'rgba(255,255,255,0.9)', textAlign: 'center', lineHeight: 22, paddingHorizontal: 15, marginBottom: 30 },
    successCard: { backgroundColor: '#FFF', borderRadius: 20, padding: 20, width: '100%', marginBottom: 30 },
    successCardTitle: { fontSize: 14, fontWeight: '900', color: '#666', textTransform: 'uppercase', marginBottom: 15 },
    successCardRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
    successCardLabel: { fontSize: 13, color: '#888', fontWeight: '500' },
    successCardVal: { fontSize: 13, color: '#222', fontWeight: 'bold' },
    doneBtn: { backgroundColor: '#FFF', width: '100%', paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
    doneBtnText: { color: COLORS.primary, fontSize: 16, fontWeight: 'bold' }
});
