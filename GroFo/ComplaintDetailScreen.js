import React, { useState, useEffect, useRef, useContext } from 'react';
import {
    StyleSheet,
    Text,
    View,
    FlatList,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { UserContext } from './UserContext';
import { COLORS, SHADOWS, TYPOGRAPHY } from './Theme';

export default function ComplaintDetailScreen({ route, navigation }) {
    const { complaintId } = route.params;
    const { token, user } = useContext(UserContext);
    const insets = useSafeAreaInsets();
    const flatListRef = useRef(null);

    const [complaint, setComplaint] = useState(null);
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [replyText, setReplyText] = useState('');
    const [sending, setSending] = useState(false);

    // Rating State
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [submittingRating, setSubmittingRating] = useState(false);
    const [ratingSubmitted, setRatingSubmitted] = useState(false);

    const fetchComplaintDetails = async () => {
        if (!token) return;
        try {
            const res = await fetch(`http://10.0.2.2:5000/api/support/complaints/${complaintId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.status === 404) {
                Alert.alert("Error", "Ticket not found.");
                navigation.goBack();
                return;
            }
            if (data.success && data.data) {
                setComplaint(data.data);
                setMessages(data.data.messages || []);
                if (data.data.rating) {
                    setRatingSubmitted(true);
                }
            }
        } catch (err) {
            console.error('Error fetching ticket details:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchComplaintDetails();
        
        // Poll for new messages every 15 seconds
        const interval = setInterval(fetchComplaintDetails, 15000);
        return () => clearInterval(interval);
    }, [complaintId, token]);

    const handleSendMessage = async () => {
        if (!replyText.trim() || sending) return;
        setSending(true);
        try {
            const res = await fetch(`http://10.0.2.2:5000/api/support/complaints/${complaintId}/messages`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ message: replyText })
            });
            const data = await res.json();
            if (data.success) {
                setReplyText('');
                // Append new message locally
                setMessages(prev => [...prev, data.data]);
                // Scroll to bottom
                setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
            } else {
                Alert.alert("Error", data.message || "Failed to send message.");
            }
        } catch (err) {
            Alert.alert("Error", "Network connection failed.");
        } finally {
            setSending(false);
        }
    };

    const handleSubmitRating = async () => {
        if (rating === 0) {
            Alert.alert("Rating Required", "Please select at least 1 star.");
            return;
        }
        setSubmittingRating(true);
        try {
            const res = await fetch(`http://10.0.2.2:5000/api/support/complaints/${complaintId}/rate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ rating, comment })
            });
            const data = await res.json();
            if (data.success) {
                setRatingSubmitted(true);
                Alert.alert("Thank you", "Your feedback was submitted successfully!");
                fetchComplaintDetails();
            } else {
                Alert.alert("Error", data.message || "Failed to submit rating.");
            }
        } catch (err) {
            Alert.alert("Error", "Network error. Try again.");
        } finally {
            setSubmittingRating(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'RESOLVED':
            case 'CLOSED':
                return COLORS.success;
            case 'OPEN':
                return '#2196F3';
            case 'ASSIGNED':
                return '#FF9800';
            default:
                return '#777777';
        }
    };

    const renderMessageItem = ({ item }) => {
        const isMe = item.senderRole === 'CUSTOMER';
        const isBot = item.senderRole === 'BOT';

        if (isBot) {
            return (
                <View style={styles.botMessageContainer}>
                    <View style={styles.botMessageBubble}>
                        <FontAwesome5 name="robot" size={12} color="#666" style={{ marginRight: 6 }} />
                        <Text style={styles.botMessageText}>{item.message}</Text>
                    </View>
                </View>
            );
        }

        return (
            <View style={[styles.msgRow, isMe ? styles.msgRowRight : styles.msgRowLeft]}>
                {!isMe && (
                    <View style={styles.avatarMini}>
                        <FontAwesome5 name="headset" size={12} color="#FFF" />
                    </View>
                )}
                <View style={[styles.msgBubble, isMe ? styles.msgBubbleRight : styles.msgBubbleLeft]}>
                    <Text style={[styles.msgText, isMe ? styles.msgTextRight : styles.msgTextLeft]}>
                        {item.message}
                    </Text>
                    <Text style={[styles.msgTime, isMe ? styles.msgTimeRight : styles.msgTimeLeft]}>
                        {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                </View>
            </View>
        );
    };

    if (loading || !complaint) {
        return (
            <View style={styles.loader}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    const isClosed = complaint.status === 'RESOLVED' || complaint.status === 'CLOSED';

    return (
        <KeyboardAvoidingView
            style={{ flex: 1, backgroundColor: COLORS.background }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        >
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
                    <View style={styles.headerTitleCol}>
                        <Text style={styles.headerTitle} numberOfLines={1}>{complaint.subject}</Text>
                        <Text style={styles.headerSub}>Category: {complaint.category?.replace('_', ' ')}</Text>
                    </View>
                    <View style={[styles.headerStatusBadge, { backgroundColor: getStatusColor(complaint.status) + '30' }]}>
                        <Text style={[styles.headerStatusText, { color: getStatusColor(complaint.status) }]}>{complaint.status}</Text>
                    </View>
                </View>
            </LinearGradient>

            {/* Main Chat/Info Section */}
            <FlatList
                ref={flatListRef}
                data={messages}
                renderItem={renderMessageItem}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.chatList}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
                ListHeaderComponent={() => (
                    <View style={styles.ticketDetailBox}>
                        <Text style={styles.descTitle}>Initial Complaint details:</Text>
                        <Text style={styles.descText}>{complaint.description}</Text>
                        {complaint.orderId && (
                            <Text style={styles.orderRefText}>Related Order: #{complaint.orderId.substring(0, 8).toUpperCase()}</Text>
                        )}
                        <Text style={styles.createdAtText}>Raised on {new Date(complaint.createdAt).toLocaleString()}</Text>
                    </View>
                )}
                ListFooterComponent={() => {
                    if (isClosed) {
                        return (
                            <View style={styles.closedBanner}>
                                <Ionicons name="lock-closed" size={20} color="#666" />
                                <Text style={styles.closedText}>This ticket has been resolved and closed.</Text>
                                
                                {/* Resolution Feedback Form */}
                                {!ratingSubmitted ? (
                                    <View style={[styles.feedbackBox, SHADOWS.standard]}>
                                        <Text style={styles.feedbackTitle}>Rate Your Resolution</Text>
                                        <Text style={styles.feedbackSubtitle}>How satisfied are you with our support?</Text>
                                        
                                        <View style={styles.starsRow}>
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <TouchableOpacity key={star} onPress={() => setRating(star)}>
                                                    <Ionicons 
                                                        name={star <= rating ? "star" : "star-outline"} 
                                                        size={32} 
                                                        color="#FFB300" 
                                                        style={{ marginHorizontal: 6 }} 
                                                    />
                                                </TouchableOpacity>
                                            ))}
                                        </View>

                                        <TextInput 
                                            style={styles.feedbackInput}
                                            placeholder="Write your review comments here (Optional)"
                                            placeholderTextColor="#999"
                                            value={comment}
                                            onChangeText={setComment}
                                            multiline
                                        />

                                        <TouchableOpacity 
                                            style={[styles.feedbackBtn, submittingRating && { opacity: 0.8 }]}
                                            onPress={handleSubmitRating}
                                            disabled={submittingRating}
                                        >
                                            {submittingRating ? (
                                                <ActivityIndicator size="small" color="#FFF" />
                                            ) : (
                                                <Text style={styles.feedbackBtnText}>Submit Feedback</Text>
                                            )}
                                        </TouchableOpacity>
                                    </View>
                                ) : (
                                    <View style={styles.thanksBox}>
                                        <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
                                        <Text style={styles.thanksText}>Feedback Submitted (Rating: {complaint.rating || rating}★)</Text>
                                        {complaint.comment && <Text style={styles.thanksSub}>"{complaint.comment}"</Text>}
                                    </View>
                                )}
                            </View>
                        );
                    }
                    return null;
                }}
            />

            {/* Input message footer */}
            {!isClosed && (
                <View style={[styles.inputFooter, { paddingBottom: Math.max(insets.bottom, 10) }]}>
                    <TextInput
                        style={styles.textInput}
                        placeholder="Type your message..."
                        placeholderTextColor="#AAA"
                        value={replyText}
                        onChangeText={setReplyText}
                        multiline
                    />
                    <TouchableOpacity 
                        style={[styles.sendBtn, !replyText.trim() && { opacity: 0.5 }]}
                        onPress={handleSendMessage}
                        disabled={!replyText.trim() || sending}
                    >
                        {sending ? (
                            <ActivityIndicator size="small" color="#FFF" />
                        ) : (
                            <Ionicons name="send" size={18} color="#FFF" />
                        )}
                    </TouchableOpacity>
                </View>
            )}
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
    header: { paddingBottom: 15, paddingHorizontal: 15 },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerBtn: { width: 40, height: 40, justifyContent: 'center' },
    headerTitleCol: { flex: 1, marginLeft: 5 },
    headerTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.white },
    headerSub: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 2, fontWeight: 'bold' },
    headerStatusBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
    headerStatusText: { fontSize: 11, fontWeight: 'bold' },

    ticketDetailBox: { backgroundColor: '#FFF', borderRadius: 16, padding: 15, marginHorizontal: 15, marginTop: 15, borderWidth: 1, borderColor: '#F0F0F0' },
    descTitle: { fontSize: 12, fontWeight: '900', color: '#888', textTransform: 'uppercase', marginBottom: 6 },
    descText: { fontSize: 14, color: '#333', lineHeight: 20 },
    orderRefText: { fontSize: 12, color: COLORS.primary, fontWeight: 'bold', marginTop: 10 },
    createdAtText: { fontSize: 11, color: '#AAA', marginTop: 6 },

    chatList: { paddingBottom: 30 },
    msgRow: { flexDirection: 'row', marginVertical: 8, paddingHorizontal: 15, width: '100%' },
    msgRowLeft: { justifyContent: 'flex-start', alignItems: 'flex-end' },
    msgRowRight: { justifyContent: 'flex-end', alignItems: 'flex-end' },
    
    avatarMini: { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
    msgBubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, maxWidth: '75%' },
    msgBubbleLeft: { backgroundColor: '#FFF', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#ECEFF1' },
    msgBubbleRight: { backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
    
    msgText: { fontSize: 14, lineHeight: 20 },
    msgTextLeft: { color: '#333' },
    msgTextRight: { color: '#FFF' },
    
    msgTime: { fontSize: 9, marginTop: 4, alignSelf: 'flex-end' },
    msgTimeLeft: { color: '#AAA' },
    msgTimeRight: { color: 'rgba(255,255,255,0.7)' },

    botMessageContainer: { alignItems: 'center', marginVertical: 8 },
    botMessageBubble: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ECEFF1', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 },
    botMessageText: { fontSize: 11, color: '#555', fontWeight: 'bold' },

    // Input Box styles
    inputFooter: { flexDirection: 'row', backgroundColor: '#FFF', paddingHorizontal: 15, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#ECEFF1', alignItems: 'center' },
    textInput: { flex: 1, backgroundColor: '#F5F5F5', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 8, fontSize: 14, color: '#333', maxHeight: 80, minHeight: 40 },
    sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', marginLeft: 10 },

    // Closed Banner
    closedBanner: { alignItems: 'center', marginTop: 25, paddingHorizontal: 20 },
    closedText: { fontSize: 13, color: '#666', fontWeight: 'bold', marginTop: 8 },
    
    // Rating Feedback
    feedbackBox: { backgroundColor: '#FFF', width: '100%', borderRadius: 20, padding: 20, marginTop: 20, alignItems: 'center' },
    feedbackTitle: { fontSize: 16, fontWeight: '900', color: '#222' },
    feedbackSubtitle: { fontSize: 12, color: '#666', marginTop: 4, marginBottom: 15 },
    starsRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 15 },
    feedbackInput: { borderTextWidth: 1, borderColor: '#DDD', borderWidth: 1, borderRadius: 12, width: '100%', padding: 12, minHeight: 60, fontSize: 14, color: '#333', backgroundColor: '#F9F9F9', marginBottom: 15, textAlignVertical: 'top' },
    feedbackBtn: { backgroundColor: COLORS.primary, width: '100%', paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
    feedbackBtnText: { color: '#FFF', fontSize: 14, fontWeight: 'bold' },

    thanksBox: { backgroundColor: '#E8F5E9', borderRadius: 16, padding: 15, width: '100%', alignItems: 'center', marginTop: 20, borderWidth: 1, borderColor: '#C8E6C9' },
    thanksText: { fontSize: 14, fontWeight: 'bold', color: '#2E7D32', marginTop: 4 },
    thanksSub: { fontSize: 12, color: '#555', fontStyle: 'italic', marginTop: 6 }
});
