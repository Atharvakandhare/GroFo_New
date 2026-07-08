import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
    StyleSheet,
    Text,
    View,
    ScrollView,
    TouchableOpacity,
    TextInput,
    ActivityIndicator,
    Modal,
    LayoutAnimation,
    Platform,
    UIManager,
    FlatList
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { UserContext } from './UserContext';
import { COLORS, TYPOGRAPHY, SHADOWS, SPACING } from './Theme';
import { useFocusEffect } from '@react-navigation/native';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const CATEGORIES = [
    { label: 'Wrong Item Delivered', value: 'WRONG_ITEM', icon: 'cube' },
    { label: 'Missing Item in Order', value: 'MISSING_ITEM', icon: 'trash-bin' },
    { label: 'Damaged Product', value: 'DAMAGED_ITEM', icon: 'alert-circle' },
    { label: 'Late Delivery', value: 'LATE_DELIVERY', icon: 'time' },
    { label: 'Order Not Delivered', value: 'NOT_DELIVERED', icon: 'close-circle' },
    { label: 'Payment / Refund Issue', value: 'PAYMENT_ISSUE', icon: 'card' },
    { label: 'Rude Delivery Behavior', value: 'RUDE_BEHAVIOR', icon: 'people' },
    { label: 'Food / Product Quality', value: 'FOOD_QUALITY', icon: 'restaurant' },
    { label: 'Expired Product', value: 'EXPIRED_PRODUCT', icon: 'calendar' },
    { label: 'Quantity Mismatch', value: 'QUANTITY_MISMATCH', icon: 'calculator' },
    { label: 'Packaging Damaged', value: 'PACKAGING_ISSUE', icon: 'file-tray' },
    { label: 'Application Glitch', value: 'APP_ISSUE', icon: 'phone-portrait' },
    { label: 'Other Support Queries', value: 'OTHER', icon: 'help-circle' },
];

const FAQS = [
    {
        q: 'How do I return my order?',
        a: 'Go to "My Orders" under Profile, open the delivered order, and click "Return or Exchange Items". Choose the item and select a return reason to initiate it.'
    },
    {
        q: 'Can I request a product exchange?',
        a: 'Yes! From the Return/Exchange form, select "Exchange Product". Our driver will pickup the item and deliver the replacement variant shortly after approval.'
    },
    {
        q: 'How long does a refund take to reflect?',
        a: 'Refunds sent to Wallet reflect instantly. Original payment method refunds take 5-7 business days depending on your bank and payment gateway.'
    },
    {
        q: 'Can I cancel my support ticket?',
        a: 'If your complaint is resolved or no longer required, you can notify our support team directly within the ticket chat thread, and they will close it.'
    },
    {
        q: 'Are fresh organic foods exchangeable?',
        a: 'Fresh farm-direct foods are highly perishable, hence they are eligible for replacements if damaged or bad quality, but regular returns are blocked by policy.'
    }
];

export default function HelpSupportScreen({ navigation, route }) {
    const { token, user } = useContext(UserContext);
    const insets = useSafeAreaInsets();
    const routeParams = route.params || {};

    const [activeTab, setActiveTab] = useState('tickets'); // 'tickets' | 'returns' | 'faqs'
    
    // API State
    const [tickets, setTickets] = useState([]);
    const [returns, setReturns] = useState([]);
    const [loadingTickets, setLoadingTickets] = useState(false);
    const [loadingReturns, setLoadingReturns] = useState(false);

    // Form State
    const [showRaiseForm, setShowRaiseForm] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0].value);
    const [subject, setSubject] = useState('');
    const [description, setDescription] = useState('');
    const [orderId, setOrderId] = useState(routeParams.orderId || '');
    const [submitting, setSubmitting] = useState(false);

    // FAQ Accordion State
    const [expandedFaq, setExpandedFaq] = useState(null);

    // Selected Return Request detail modal state
    const [selectedReturn, setSelectedReturn] = useState(null);

    const toggleFaq = (index) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedFaq(expandedFaq === index ? null : index);
    };

    const fetchTickets = async () => {
        if (!token) return;
        setLoadingTickets(true);
        try {
            const res = await fetch('http://10.0.2.2:5000/api/support/complaints/my?limit=50', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setTickets(data.data || []);
            }
        } catch (err) {
            console.error('Error fetching support tickets:', err);
        } finally {
            setLoadingTickets(false);
        }
    };

    const fetchReturns = async () => {
        if (!token) return;
        setLoadingReturns(true);
        try {
            const res = await fetch('http://10.0.2.2:5000/api/support/returns/my?limit=50', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setReturns(data.data || []);
            }
        } catch (err) {
            console.error('Error fetching returns:', err);
        } finally {
            setLoadingReturns(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            fetchTickets();
            fetchReturns();
            if (routeParams.orderId) {
                setOrderId(routeParams.orderId);
                setShowRaiseForm(true);
            }
        }, [token, routeParams.orderId])
    );

    const handleRaiseTicket = async () => {
        if (!subject.trim()) {
            alert('Please enter a summary subject.');
            return;
        }
        if (!description.trim()) {
            alert('Please explain the issue details.');
            return;
        }

        setSubmitting(true);
        try {
            const body = {
                category: selectedCategory,
                subject,
                description,
            };
            if (orderId.trim()) {
                body.orderId = orderId.trim();
            }

            const res = await fetch('http://10.0.2.2:5000/api/support/complaints', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(body)
            });

            const data = await res.json();
            if (data.success) {
                alert('Support ticket raised successfully!');
                setSubject('');
                setDescription('');
                setOrderId('');
                setShowRaiseForm(false);
                fetchTickets();
            } else {
                alert(data.message || 'Failed to submit ticket.');
            }
        } catch (err) {
            alert('Network connection error.');
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'RESOLVED':
            case 'COMPLETED':
            case 'APPROVED':
                return COLORS.success;
            case 'REJECTED':
            case 'CLOSED':
                return COLORS.error;
            case 'OPEN':
            case 'REQUESTED':
                return '#2196F3';
            case 'ASSIGNED':
            case 'INSPECTED':
                return '#FF9800';
            default:
                return '#777777';
        }
    };

    const renderTicketItem = ({ item }) => {
        const catObj = CATEGORIES.find(c => c.value === item.category);
        return (
            <TouchableOpacity 
                style={[styles.card, SHADOWS.standard]}
                onPress={() => navigation.navigate('ComplaintDetail', { complaintId: item.id })}
                activeOpacity={0.9}
            >
                <View style={styles.cardHeader}>
                    <View style={styles.catLabelContainer}>
                        <Ionicons name={catObj?.icon || 'help-circle'} size={14} color={COLORS.primary} />
                        <Text style={styles.catLabelText}>{catObj?.label || item.category}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '15' }]}>
                        <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
                    </View>
                </View>
                <Text style={styles.ticketSubject} numberOfLines={1}>{item.subject}</Text>
                <Text style={styles.ticketDesc} numberOfLines={2}>{item.description}</Text>
                <View style={styles.cardFooter}>
                    <Text style={styles.ticketTime}>Raised on {new Date(item.createdAt).toLocaleDateString()}</Text>
                    <View style={styles.viewRow}>
                        <Text style={styles.viewChatLink}>Open Chat</Text>
                        <Ionicons name="chatbubbles" size={14} color={COLORS.primary} style={{ marginLeft: 4 }} />
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    const renderReturnItem = ({ item }) => {
        return (
            <TouchableOpacity 
                style={[styles.card, SHADOWS.standard]}
                onPress={() => setSelectedReturn(item)}
                activeOpacity={0.9}
            >
                <View style={styles.cardHeader}>
                    <Text style={styles.returnNumber}>REF-{item.returnNumber || item.id.substring(0, 8).toUpperCase()}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '15' }]}>
                        <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
                    </View>
                </View>
                <View style={styles.returnSubRow}>
                    <Text style={styles.returnSubLabel}>Reason: </Text>
                    <Text style={styles.returnSubVal}>{item.reason?.replace('_', ' ')}</Text>
                </View>
                {item.requestedRefundAmount > 0 && (
                    <View style={styles.returnSubRow}>
                        <Text style={styles.returnSubLabel}>Refund Method: </Text>
                        <Text style={styles.returnSubVal}>{item.refundMethod || 'N/A'}</Text>
                    </View>
                )}
                <View style={styles.cardFooter}>
                    <Text style={styles.ticketTime}>Initiated on {new Date(item.createdAt).toLocaleDateString()}</Text>
                    <Text style={styles.viewDetailsText}>View Details</Text>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            
            {/* Gradient Header */}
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
                    <Text style={styles.headerTitle}>Help & Support</Text>
                    <View style={{ width: 40 }} />
                </View>
            </LinearGradient>

            {/* Custom Tab Bar */}
            <View style={styles.tabBar}>
                <TouchableOpacity 
                    style={[styles.tabItem, activeTab === 'tickets' && styles.activeTabItem]}
                    onPress={() => setActiveTab('tickets')}
                >
                    <Ionicons name="chatbox-ellipses" size={18} color={activeTab === 'tickets' ? COLORS.primary : '#888'} />
                    <Text style={[styles.tabText, activeTab === 'tickets' && styles.activeTabText]}>Tickets</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    style={[styles.tabItem, activeTab === 'returns' && styles.activeTabItem]}
                    onPress={() => setActiveTab('returns')}
                >
                    <Ionicons name="reload" size={18} color={activeTab === 'returns' ? COLORS.primary : '#888'} />
                    <Text style={[styles.tabText, activeTab === 'returns' && styles.activeTabText]}>Returns</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    style={[styles.tabItem, activeTab === 'faqs' && styles.activeTabItem]}
                    onPress={() => setActiveTab('faqs')}
                >
                    <Ionicons name="help-circle" size={18} color={activeTab === 'faqs' ? COLORS.primary : '#888'} />
                    <Text style={[styles.tabText, activeTab === 'faqs' && styles.activeTabText]}>FAQs</Text>
                </TouchableOpacity>
            </View>

            {activeTab === 'tickets' && (
                <View style={styles.tabContent}>
                    {/* Raise Ticket Trigger Button */}
                    <TouchableOpacity 
                        style={[styles.raiseTriggerBtn, SHADOWS.standard]} 
                        onPress={() => setShowRaiseForm(true)}
                        activeOpacity={0.8}
                    >
                        <LinearGradient
                            colors={['#FFF8F5', '#FFF0EA']}
                            style={styles.raiseGradient}
                        >
                            <View style={styles.raiseLeft}>
                                <View style={styles.raiseIconBox}>
                                    <Ionicons name="add-circle" size={22} color={COLORS.primary} />
                                </View>
                                <View>
                                    <Text style={styles.raiseTitle}>Raise a New Complaint</Text>
                                    <Text style={styles.raiseSubtitle}>Got delivery, payment or order issues?</Text>
                                </View>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color={COLORS.primary} />
                        </LinearGradient>
                    </TouchableOpacity>

                    {loadingTickets ? (
                        <View style={styles.loader}>
                            <ActivityIndicator size="large" color={COLORS.primary} />
                        </View>
                    ) : tickets.length === 0 ? (
                        <ScrollView contentContainerStyle={styles.emptyContainer}>
                            <FontAwesome5 name="comment-slash" size={50} color="#DDD" />
                            <Text style={styles.emptyText}>No support tickets raised yet.</Text>
                        </ScrollView>
                    ) : (
                        <FlatList 
                            data={tickets}
                            renderItem={renderTicketItem}
                            keyExtractor={item => item.id}
                            contentContainerStyle={styles.listContent}
                            showsVerticalScrollIndicator={false}
                        />
                    )}
                </View>
            )}

            {activeTab === 'returns' && (
                <View style={styles.tabContent}>
                    {loadingReturns ? (
                        <View style={styles.loader}>
                            <ActivityIndicator size="large" color={COLORS.primary} />
                        </View>
                    ) : returns.length === 0 ? (
                        <ScrollView contentContainerStyle={styles.emptyContainer}>
                            <MaterialCommunityIcons name="swap-horizontal" size={60} color="#DDD" />
                            <Text style={styles.emptyText}>No return requests initiated yet.</Text>
                            <TouchableOpacity 
                                style={styles.shopOrdersBtn}
                                onPress={() => navigation.navigate('MyOrders')}
                            >
                                <Text style={styles.shopOrdersBtnText}>Go to Order History</Text>
                            </TouchableOpacity>
                        </ScrollView>
                    ) : (
                        <FlatList 
                            data={returns}
                            renderItem={renderReturnItem}
                            keyExtractor={item => item.id}
                            contentContainerStyle={styles.listContent}
                            showsVerticalScrollIndicator={false}
                        />
                    )}
                </View>
            )}

            {activeTab === 'faqs' && (
                <ScrollView contentContainerStyle={styles.faqContent} showsVerticalScrollIndicator={false}>
                    <Text style={styles.faqHeader}>Frequently Asked Questions</Text>
                    {FAQS.map((faq, index) => {
                        const isExpanded = expandedFaq === index;
                        return (
                            <View key={index} style={[styles.faqCard, SHADOWS.standard]}>
                                <TouchableOpacity 
                                    style={styles.faqQuestionRow} 
                                    onPress={() => toggleFaq(index)}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.faqQuestion}>{faq.q}</Text>
                                    <Ionicons 
                                        name={isExpanded ? "chevron-up" : "chevron-down"} 
                                        size={18} 
                                        color={COLORS.primary} 
                                    />
                                </TouchableOpacity>
                                {isExpanded && (
                                    <View style={styles.faqAnswerContainer}>
                                        <Text style={styles.faqAnswer}>{faq.a}</Text>
                                    </View>
                                )}
                            </View>
                        );
                    })}
                </ScrollView>
            )}

            {/* Raise Complaint Ticket Modal */}
            <Modal
                visible={showRaiseForm}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setShowRaiseForm(false)}
            >
                <View style={styles.modalBg}>
                    <View style={styles.modalSheet}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>New Support Ticket</Text>
                            <TouchableOpacity 
                                onPress={() => {
                                    setShowRaiseForm(false);
                                    setOrderId('');
                                }}
                            >
                                <Ionicons name="close" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
                            <Text style={styles.inputLabel}>Category</Text>
                            <View style={styles.pickerWrapper}>
                                <FlatList
                                    data={CATEGORIES}
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    keyExtractor={item => item.value}
                                    renderItem={({ item }) => (
                                        <TouchableOpacity 
                                            style={[
                                                styles.categoryPill, 
                                                selectedCategory === item.value && styles.activeCategoryPill
                                            ]}
                                            onPress={() => setSelectedCategory(item.value)}
                                        >
                                            <Ionicons 
                                                name={item.icon} 
                                                size={14} 
                                                color={selectedCategory === item.value ? '#FFF' : '#666'} 
                                                style={{ marginRight: 6 }} 
                                            />
                                            <Text style={[
                                                styles.categoryPillText,
                                                selectedCategory === item.value && styles.activeCategoryPillText
                                            ]}>
                                                {item.label}
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                    contentContainerStyle={{ paddingVertical: 5 }}
                                />
                            </View>

                            <Text style={styles.inputLabel}>Order ID (Optional)</Text>
                            <TextInput 
                                style={styles.textInput}
                                placeholder="Enter UUID Order ID (if applicable)"
                                placeholderTextColor="#AAA"
                                value={orderId}
                                onChangeText={setOrderId}
                            />

                            <Text style={styles.inputLabel}>Issue Summary (Subject)</Text>
                            <TextInput 
                                style={styles.textInput}
                                placeholder="Briefly describe the issue"
                                placeholderTextColor="#AAA"
                                value={subject}
                                onChangeText={setSubject}
                                maxLength={200}
                            />

                            <Text style={styles.inputLabel}>Detailed Description</Text>
                            <TextInput 
                                style={[styles.textInput, styles.descriptionInput]}
                                placeholder="Explain what happened. Providing detail helps our team resolve it faster."
                                placeholderTextColor="#AAA"
                                value={description}
                                onChangeText={setDescription}
                                multiline
                                numberOfLines={5}
                                textAlignVertical="top"
                            />

                            <TouchableOpacity 
                                style={[styles.submitBtn, submitting && { opacity: 0.8 }]}
                                onPress={handleRaiseTicket}
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <ActivityIndicator size="small" color="#FFF" />
                                ) : (
                                    <>
                                        <Text style={styles.submitBtnText}>Submit Complaint</Text>
                                        <Ionicons name="send" size={16} color="#FFF" style={{ marginLeft: 8 }} />
                                    </>
                                )}
                            </TouchableOpacity>
                            <View style={{ height: 40 }} />
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Return Request Details Modal */}
            <Modal
                visible={selectedReturn !== null}
                animationType="fade"
                transparent={true}
                onRequestClose={() => setSelectedReturn(null)}
            >
                <View style={styles.modalBg}>
                    <View style={[styles.modalSheet, styles.returnDetailSheet]}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Return Request Details</Text>
                            <TouchableOpacity onPress={() => setSelectedReturn(null)}>
                                <Ionicons name="close" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>
                        {selectedReturn && (
                            <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Reference Number:</Text>
                                    <Text style={styles.detailVal}>REF-{selectedReturn.returnNumber || selectedReturn.id.substring(0, 8).toUpperCase()}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Status:</Text>
                                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedReturn.status) + '15', alignSelf: 'flex-start' }]}>
                                        <Text style={[styles.statusText, { color: getStatusColor(selectedReturn.status) }]}>{selectedReturn.status}</Text>
                                    </View>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Reason:</Text>
                                    <Text style={styles.detailVal}>{selectedReturn.reason?.replace('_', ' ')}</Text>
                                </View>
                                {selectedReturn.reasonDetails && (
                                    <View style={styles.detailRowCol}>
                                        <Text style={styles.detailLabel}>Comments/Notes:</Text>
                                        <Text style={styles.detailNotes}>{selectedReturn.reasonDetails}</Text>
                                    </View>
                                )}
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Refund Method:</Text>
                                    <Text style={styles.detailVal}>{selectedReturn.refundMethod || 'N/A'}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Requested Amount:</Text>
                                    <Text style={[styles.detailVal, { color: COLORS.primary, fontWeight: 'bold' }]}>₹{selectedReturn.requestedRefundAmount || 0}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Final Refund Amount:</Text>
                                    <Text style={[styles.detailVal, { color: COLORS.success, fontWeight: 'bold' }]}>₹{selectedReturn.finalRefundAmount || 0}</Text>
                                </View>
                                {selectedReturn.adminNote && (
                                    <View style={styles.detailRowCol}>
                                        <Text style={styles.detailLabel}>Support Team Decision Note:</Text>
                                        <Text style={styles.detailNotes}>{selectedReturn.adminNote}</Text>
                                    </View>
                                )}

                                {/* Render Items */}
                                <Text style={styles.itemTitle}>Returned Items</Text>
                                {selectedReturn.items && selectedReturn.items.map((it, idx) => (
                                    <View key={idx} style={styles.detailItemRow}>
                                        <View style={styles.bulletPoint} />
                                        <Text style={styles.detailItemText}>Quantity: {it.quantity} (Item ID: {it.orderItemId?.substring(0, 8)})</Text>
                                    </View>
                                ))}

                                <TouchableOpacity 
                                    style={styles.closeBtn}
                                    onPress={() => setSelectedReturn(null)}
                                >
                                    <Text style={styles.closeBtnText}>Done</Text>
                                </TouchableOpacity>
                                <View style={{ height: 30 }} />
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    header: { paddingBottom: 20, paddingHorizontal: 20, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerBtn: { width: 40, height: 40, justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.white, textAlign: 'center', flex: 1 },
    
    // Tab Bar
    tabBar: { flexDirection: 'row', backgroundColor: '#FFF', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
    tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', paddingVertical: 5 },
    activeTabItem: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
    tabText: { fontSize: 13, fontWeight: 'bold', color: '#888', marginLeft: 6 },
    activeTabText: { color: COLORS.primary },

    tabContent: { flex: 1, padding: 15 },
    listContent: { paddingBottom: 30 },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    // Raise ticket trigger
    raiseTriggerBtn: { backgroundColor: '#FFF', borderRadius: 16, overflow: 'hidden', marginBottom: 15 },
    raiseGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
    raiseLeft: { flexDirection: 'row', alignItems: 'center' },
    raiseIconBox: { width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(255, 87, 34, 0.1)', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    raiseTitle: { fontSize: 15, fontWeight: '900', color: '#222' },
    raiseSubtitle: { fontSize: 11, color: '#666', marginTop: 2 },

    // Ticket Cards
    card: { backgroundColor: '#FFF', borderRadius: 16, padding: 18, marginBottom: 15 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    catLabelContainer: { flexDirection: 'row', alignItems: 'center' },
    catLabelText: { fontSize: 12, fontWeight: '900', color: COLORS.primary, marginLeft: 6, textTransform: 'uppercase' },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    statusText: { fontSize: 11, fontWeight: 'bold' },
    ticketSubject: { fontSize: 16, fontWeight: 'bold', color: '#111', marginBottom: 6 },
    ticketDesc: { fontSize: 13, color: '#555', lineHeight: 18, marginBottom: 12 },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F5F5F5', paddingTop: 12 },
    ticketTime: { fontSize: 11, color: '#888', fontWeight: '500' },
    viewRow: { flexDirection: 'row', alignItems: 'center' },
    viewChatLink: { fontSize: 12, fontWeight: 'bold', color: COLORS.primary },
    
    // Returns List specific
    returnNumber: { fontSize: 13, fontWeight: '900', color: '#111' },
    returnSubRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
    returnSubLabel: { fontSize: 12, color: '#666' },
    returnSubVal: { fontSize: 12, color: '#111', fontWeight: 'bold' },
    viewDetailsText: { fontSize: 12, fontWeight: 'bold', color: COLORS.primary },

    // Empty state
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100 },
    emptyText: { fontSize: 14, color: '#888', fontWeight: 'bold', marginTop: 15 },
    shopOrdersBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginTop: 20 },
    shopOrdersBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },

    // FAQs styling
    faqContent: { padding: 20 },
    faqHeader: { fontSize: 18, fontWeight: '900', color: '#1B3A20', marginBottom: 20 },
    faqCard: { backgroundColor: '#FFF', borderRadius: 16, marginBottom: 12, paddingHorizontal: 18, paddingVertical: 15 },
    faqQuestionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    faqQuestion: { fontSize: 14, fontWeight: 'bold', color: '#222', flex: 1, paddingRight: 10 },
    faqAnswerContainer: { marginTop: 12, borderTopWidth: 1, borderTopColor: '#F5F5F5', paddingTop: 12 },
    faqAnswer: { fontSize: 13, color: '#555', lineHeight: 20 },

    // Modals and form elements
    modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalSheet: { backgroundColor: '#FFF', borderTopLeftRadius: 30, borderTopRightRadius: 30, maxHeight: '85%', padding: 20 },
    returnDetailSheet: { maxHeight: '75%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F0F0F0', paddingBottom: 15, marginBottom: 15 },
    modalTitle: { fontSize: 18, fontWeight: '900', color: '#222' },
    modalForm: { flexGrow: 1 },
    inputLabel: { fontSize: 13, fontWeight: '900', color: '#555', marginBottom: 8, marginTop: 12, textTransform: 'uppercase' },
    pickerWrapper: { marginBottom: 5 },
    categoryPill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F0F0F0', marginRight: 10 },
    activeCategoryPill: { backgroundColor: COLORS.primary },
    categoryPillText: { fontSize: 12, fontWeight: 'bold', color: '#555' },
    activeCategoryPillText: { color: '#FFF' },
    textInput: { borderWidth: 1, borderColor: '#DDD', borderRadius: 12, paddingHorizontal: 15, paddingVertical: 12, fontSize: 15, color: '#222', backgroundColor: '#F9F9F9', marginBottom: 10 },
    descriptionInput: { height: 100 },
    submitBtn: { backgroundColor: COLORS.primary, borderRadius: 16, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 15 },
    submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },

    // Return request detail elements
    detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F9F9F9' },
    detailRowCol: { flexDirection: 'column', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F9F9F9' },
    detailLabel: { fontSize: 13, color: '#666', fontWeight: 'bold' },
    detailVal: { fontSize: 13, color: '#111', fontWeight: 'bold' },
    detailNotes: { fontSize: 13, color: '#555', marginTop: 4, lineHeight: 18 },
    itemTitle: { fontSize: 13, fontWeight: '900', color: '#333', marginTop: 15, marginBottom: 8, textTransform: 'uppercase' },
    detailItemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
    bulletPoint: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary, marginRight: 10 },
    detailItemText: { fontSize: 13, color: '#444' },
    closeBtn: { backgroundColor: '#F0F0F0', paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 25 },
    closeBtnText: { fontSize: 14, fontWeight: 'bold', color: '#333' }
});
