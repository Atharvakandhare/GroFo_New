import React, { useState, useEffect, useContext } from 'react';
import {
    StyleSheet,
    Text,
    View,
    TouchableOpacity,
    FlatList,
    Platform,
    ActivityIndicator,
    Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { UserContext } from './UserContext';
import { COLORS, TYPOGRAPHY, SHADOWS, SPACING } from './Theme';

export default function AddressScreen({ navigation }) {
    const { user, token, setUser, activeAddress, setActiveAddress } = useContext(UserContext);
    const [addresses, setAddresses] = useState([]);
    const [loading, setLoading] = useState(true);
    const isFocused = useIsFocused(); // Re-fetch when coming back from MapPicker

    useEffect(() => {
        if (isFocused && user?.id) {
            fetchAddresses();
        } else if (isFocused && !user) {
            setLoading(false);
            setAddresses([]);
        }
    }, [isFocused, user, token]);

    const fetchAddresses = async () => {
        if (!user || !token) return;
        try {
            setLoading(true);
            const res = await fetch(`http://10.0.2.2:5000/api/common/addresses`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (res.ok) {
                const data = await res.json();
                setAddresses(data.addresses || []);
            } else {
                const data = await res.json();
                if (res.status === 401 || (data.message && data.message.toLowerCase().includes('token'))) {
                    setUser(null);
                    navigation.replace('Login');
                } else {
                    console.error("Fetch addresses failed:", data.message);
                }
            }
        } catch (error) {
            console.error("Fetch addresses error:", error);
            Alert.alert("Error", "Could not load addresses. Check backend connection.");
        } finally {
            setLoading(false);
        }
    };

    const handleSelectAddress = (item) => {
        // Set as active address globally
        setActiveAddress({
            id: item.id,
            label: item.label || 'Saved Location',
            addressText: `${item.line2 ? item.line2 + ', ' : ''}${item.line1}`, 
            latitude: parseFloat(item.lat || 0), 
            longitude: parseFloat(item.lng || 0), 
        });
        // Go back to previous screen
        navigation.goBack();
    };

    const handleDelete = async (id) => {
        Alert.alert("Delete Address", "Are you sure you want to remove this location?", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete", style: "destructive", onPress: async () => {
                    try {
                        const res = await fetch(`http://10.0.2.2:5000/api/common/addresses/${id}/delete`, {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${token}`
                            }
                        });
                        if (res.ok) {
                            setAddresses(addresses.filter(a => a.id !== id));
                            // If they delete their active address, clear active address
                            if (activeAddress?.id === id) {
                                setActiveAddress(null);
                            }
                        }
                    } catch (err) {
                        console.error(err);
                        Alert.alert("Error", "Failed to delete address");
                    }
                }
            }
        ]);
    };

    const getIconForType = (type) => {
        const iconSize = 18;
        switch ((type || '').toUpperCase()) {
            case 'HOME': return <MaterialCommunityIcons name="home-variant" size={iconSize} color={COLORS.primary} />;
            case 'WORK': return <MaterialCommunityIcons name="briefcase-variant" size={iconSize} color={COLORS.primary} />;
            default: return <MaterialCommunityIcons name="map-marker-radius" size={iconSize} color={COLORS.primary} />;
        }
    };

    const renderAddress = ({ item }) => {
        const isActive = activeAddress?.id === item.id;

        return (
            <View style={[styles.addressCard, SHADOWS.standard, isActive && styles.activeCard]}>
                <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => handleSelectAddress(item)}
                    style={styles.cardMainAction}
                >
                    <View style={styles.cardHeader}>
                        <View style={styles.typeBadge}>
                            <View style={styles.badgeIconBox}>
                                {getIconForType(item.label)}
                            </View>
                            <Text style={styles.typeText}>
                                {item.label || 'LOCATION'}
                            </Text>
                        </View>
                        {isActive && (
                            <View style={styles.activeBadge}>
                                <Ionicons name="checkmark-circle" size={14} color={COLORS.success} />
                                <Text style={styles.activeBadgeText}>SELECTED</Text>
                            </View>
                        )}
                    </View>

                    <View style={styles.addressBody}>
                        <Text style={[styles.streetText, TYPOGRAPHY.body]}>
                            {item.line1 || 'No address details'}
                        </Text>
                        <Text style={styles.subAddressText}>
                            {[item.line2, item.city, item.state].filter(Boolean).join(', ')} - {item.pincode}
                        </Text>
                        
                        {item.landmark ? (
                            <View style={styles.landmarkChip}>
                                <Feather name="flag" size={12} color={COLORS.text.medium} />
                                <Text style={styles.landmarkText}>{item.landmark}</Text>
                            </View>
                        ) : null}
                    </View>
                </TouchableOpacity>

                <View style={styles.cardFooter}>
                    <TouchableOpacity style={styles.footerActionBtn}>
                        <Feather name="edit-2" size={14} color={COLORS.primary} />
                        <Text style={styles.footerActionText}>Edit</Text>
                    </TouchableOpacity>
                    <View style={styles.vSeparator} />
                    <TouchableOpacity style={styles.footerActionBtn} onPress={() => handleDelete(item.id)}>
                        <Feather name="trash-2" size={14} color={COLORS.error} />
                        <Text style={[styles.footerActionText, { color: COLORS.error }]}>Remove</Text>
                    </TouchableOpacity>
                </View>
            </View>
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
                    <Text style={[styles.headerTitle, TYPOGRAPHY.title]}>Saved Addresses</Text>
                    <View style={{ width: 40 }} />
                </View>
            </SafeAreaView>

            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                    <Text style={styles.statusText}>Searching saved spots...</Text>
                </View>
            ) : !user ? (
                <View style={styles.centerContainer}>
                    <MaterialCommunityIcons name="account-lock-outline" size={64} color={COLORS.divider} />
                    <Text style={styles.emptyTitle}>Access Private</Text>
                    <Text style={styles.emptySubtitle}>Log in to manage your addresses.</Text>
                </View>
            ) : (
                <FlatList
                    data={addresses}
                    keyExtractor={(item) => item.id}
                    renderItem={renderAddress}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={() => (
                        <View style={styles.centerContainer}>
                            <MaterialCommunityIcons name="map-marker-plus-outline" size={80} color={COLORS.divider} />
                            <Text style={styles.emptyTitle}>Where should we deliver?</Text>
                            <Text style={styles.emptySubtitle}>You haven't saved any addresses yet. Add one to start ordering!</Text>
                        </View>
                    )}
                />
            )}

            <View style={styles.bottomBar}>
                <TouchableOpacity
                    activeOpacity={0.9}
                    style={styles.addButton}
                    onPress={() => navigation.navigate('MapPickerScreen')}
                >
                    <LinearGradient
                        colors={[COLORS.primary, COLORS.primaryLight]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.btnGradient}
                    >
                        <Ionicons name="add-circle-outline" size={24} color={COLORS.white} />
                        <Text style={styles.addButtonText}>Add New Address</Text>
                    </LinearGradient>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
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
        paddingHorizontal: 15,
        paddingVertical: 15,
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    headerTitle: {
        flex: 1,
        color: COLORS.text.dark,
        textAlign: 'center',
        letterSpacing: 0.5,
    },
    listContent: {
        padding: 20,
        paddingBottom: 120, 
    },
    addressCard: {
        backgroundColor: COLORS.white,
        borderRadius: SPACING.borderRadius.card,
        marginBottom: 16,
        overflow: 'hidden',
        borderWidth: 1.5,
        borderColor: COLORS.white,
    },
    activeCard: {
        borderColor: COLORS.primary + '30',
        backgroundColor: COLORS.primary + '05',
    },
    cardMainAction: {
        padding: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    typeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.primary + '10',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
    },
    badgeIconBox: {
        marginRight: 6,
    },
    typeText: {
        fontSize: 12,
        fontWeight: '900',
        color: COLORS.primary,
        letterSpacing: 1,
    },
    activeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.success + '15',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: COLORS.success + '20',
    },
    activeBadgeText: {
        color: COLORS.success,
        fontSize: 10,
        fontWeight: '900',
        marginLeft: 4,
        letterSpacing: 0.5,
    },
    addressBody: {
        marginBottom: 4,
    },
    streetText: {
        color: COLORS.text.dark,
        marginBottom: 4,
        lineHeight: 22,
    },
    subAddressText: {
        fontSize: 13,
        color: COLORS.text.medium,
        marginBottom: 10,
        fontWeight: '500',
    },
    landmarkChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.divider,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
        alignSelf: 'flex-start',
    },
    landmarkText: {
        fontSize: 11,
        color: COLORS.text.medium,
        marginLeft: 5,
        fontWeight: '600',
    },
    cardFooter: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderTopColor: COLORS.divider,
        backgroundColor: COLORS.white,
    },
    footerActionBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
    },
    footerActionText: {
        fontSize: 13,
        fontWeight: '700',
        color: COLORS.primary,
        marginLeft: 6,
    },
    vSeparator: {
        width: 1,
        backgroundColor: COLORS.divider,
        marginVertical: 12,
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        paddingBottom: Platform.OS === 'ios' ? 35 : 20,
        backgroundColor: COLORS.white,
        borderTopWidth: 1,
        borderTopColor: COLORS.divider,
        ...SHADOWS.heavy,
    },
    addButton: {
        borderRadius: 16,
        overflow: 'hidden',
        ...SHADOWS.standard,
    },
    btnGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
    },
    addButtonText: {
        color: COLORS.white,
        fontSize: 16,
        fontWeight: '800',
        marginLeft: 10,
        letterSpacing: 0.5,
    },
    centerContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
        marginTop: -40,
    },
    statusText: {
        fontSize: 15,
        color: COLORS.text.light,
        marginTop: 15,
        fontWeight: '600',
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: '900',
        color: COLORS.text.dark,
        marginTop: 20,
        textAlign: 'center',
    },
    emptySubtitle: {
        fontSize: 14,
        color: COLORS.text.light,
        textAlign: 'center',
        marginTop: 10,
        lineHeight: 20,
        fontWeight: '500',
    }
});
