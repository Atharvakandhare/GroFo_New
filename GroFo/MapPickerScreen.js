import React, { useState, useEffect, useContext } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    ActivityIndicator,
    Platform,
    Alert,
    TextInput,
    ScrollView,
    KeyboardAvoidingView
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons, MaterialIcons, Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { UserContext } from './UserContext';
import { LinearGradient } from 'expo-linear-gradient';

export default function MapPickerScreen({ navigation, route }) {
    const insets = useSafeAreaInsets();
    
    // Coordinates (Background only)
    const [markerCoord, setMarkerCoord] = useState({
        latitude: 20.5937,
        longitude: 78.9629,
    });
    
    // Form State
    const [addressText, setAddressText] = useState(""); // This is the main street/area
    const [houseNo, setHouseNo] = useState("");
    const [landmark, setLandmark] = useState("");
    const [label, setLabel] = useState("HOME");
    
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const { user, token, setActiveAddress } = useContext(UserContext);

    useEffect(() => {
        fetchCurrentLocation();
    }, []);

    const fetchCurrentLocation = async () => {
        setLoading(true);
        try {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setAddressText('Permission to access location was denied');
                setLoading(false);
                return;
            }

            let location = await Location.getLastKnownPositionAsync({});
            if (!location) {
                location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            }

            if (location) {
                const currentCoord = {
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                };
                setMarkerCoord(currentCoord);
                await reverseGeocode(currentCoord);
            } else {
                setAddressText("Please enter address manually");
            }
        } catch (err) {
            console.error(err);
            setAddressText("");
        } finally {
            setLoading(false);
        }
    };

    const reverseGeocode = async (coords) => {
        try {
            let response = await Location.reverseGeocodeAsync(coords);
            if (response.length > 0) {
                const addr = response[0];
                // Combine street, area, city
                const mainAddr = `${addr.street ? addr.street + ', ' : ''}${addr.subregion ? addr.subregion + ', ' : ''}${addr.city || ''}`;
                setAddressText(mainAddr.trim().replace(/,$/, ''));
            }
        } catch (error) {
            console.error("Reverse geocode error:", error);
        }
    };

    const handleConfirm = async () => {
        if (!user || !token) {
            Alert.alert("Error", "Please login first to save addresses");
            return;
        }

        if (!addressText || !houseNo) {
            Alert.alert("Error", "Please fill in all mandatory fields (*)");
            return;
        }

        setSaving(true);
        try {
            // Rough city extraction
            const parts = addressText.split(', ');
            const pseudoCity = parts.length > 1 ? parts[parts.length - 1] : "City";

            const res = await fetch('http://10.0.2.2:5000/api/common/addresses/add', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    label: label, 
                    line1: addressText, 
                    line2: houseNo,
                    landmark: landmark,
                    city: pseudoCity,
                    state: "State",
                    pincode: "000000",
                    lat: parseFloat(markerCoord.latitude),
                    lng: parseFloat(markerCoord.longitude),
                    isDefault: true
                })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to save to database");

            const savedAddress = data.address;
            setActiveAddress({
                id: savedAddress.id,
                label: savedAddress.label,
                addressText: `${savedAddress.line2 ? savedAddress.line2 + ', ' : ''}${savedAddress.line1}`,
                latitude: parseFloat(savedAddress.lat),
                longitude: parseFloat(savedAddress.lng),
            });

            navigation.goBack();
        } catch (error) {
            console.error(error);
            Alert.alert("Error", error.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <StatusBar style="light" />

            <LinearGradient colors={['#FF5722', '#FF9800']} style={styles.header}>
                <View style={styles.headerContent}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#FFF" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Add New Address</Text>
                    <View style={{ width: 40 }} />
                </View>
                
                <View style={styles.locationHeader}>
                    <View style={styles.pinCircle}>
                        <Ionicons name="location" size={32} color="#FF5722" />
                    </View>
                    <View style={styles.locationHeaderTextContainer}>
                        <Text style={styles.locationTitle}>Set Delivery Location</Text>
                        <Text style={styles.locationSubtitle}>Confirm your address details below</Text>
                    </View>
                </View>
            </LinearGradient>

            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : null}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} bounces={false}>
                    <View style={styles.formContainer}>
                        
                        <View style={styles.sectionHeader}>
                            <MaterialIcons name="home" size={20} color="#FF5722" />
                            <Text style={styles.sectionTitle}>Address Information</Text>
                        </View>

                        {/* House/Flat No */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>House / Flat / Floor / Building No. *</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="E.g. Flat 102, Shanti Heights"
                                value={houseNo}
                                onChangeText={setHouseNo}
                                placeholderTextColor="#999"
                            />
                        </View>

                        {/* Area/Street (Auto-filled but editable) */}
                        <View style={styles.inputGroup}>
                            <View style={styles.labelRow}>
                                <Text style={styles.inputLabel}>Area / Sector / Locality *</Text>
                                <TouchableOpacity onPress={fetchCurrentLocation} style={styles.refreshLink}>
                                    <Feather name="refresh-cw" size={12} color="#FF5722" />
                                    <Text style={styles.refreshText}>Detect</Text>
                                </TouchableOpacity>
                            </View>
                            <TextInput
                                style={[styles.textInput, { height: 80, textAlignVertical: 'top' }]}
                                placeholder="E.g. Baner Road, near Main Market"
                                value={addressText}
                                onChangeText={setAddressText}
                                multiline
                                placeholderTextColor="#999"
                            />
                            {loading && (
                                <ActivityIndicator 
                                    size="small" 
                                    color="#FF5722" 
                                    style={{ position: 'absolute', right: 15, bottom: 30 }} 
                                />
                            )}
                        </View>

                        {/* Landmark */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Nearby Landmark (Optional)</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="E.g. Opposite ICICI Bank"
                                value={landmark}
                                onChangeText={setLandmark}
                                placeholderTextColor="#999"
                            />
                        </View>

                        {/* Label Selector */}
                        <Text style={styles.inputLabel}>Save As</Text>
                        <View style={styles.labelSelector}>
                            {['HOME', 'WORK', 'OTHER'].map((type) => (
                                <TouchableOpacity 
                                    key={type}
                                    style={[styles.labelChip, label === type && styles.labelChipActive]}
                                    onPress={() => setLabel(type)}
                                >
                                    <Ionicons 
                                        name={type === 'HOME' ? 'home' : (type === 'WORK' ? 'briefcase' : 'location')} 
                                        size={18} 
                                        color={label === type ? '#FFF' : '#666'} 
                                    />
                                    <Text style={[styles.labelChipText, label === type && styles.labelChipTextActive]}>{type}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <TouchableOpacity
                            style={[styles.saveButton, (saving || !houseNo || !addressText) && styles.saveButtonDisabled]}
                            onPress={handleConfirm}
                            disabled={saving || !houseNo || !addressText}
                        >
                            {saving ? (
                                <ActivityIndicator color="#FFF" />
                            ) : (
                                <Text style={styles.saveButtonText}>CONFIRM & SAVE ADDRESS</Text>
                            )}
                        </TouchableOpacity>
                        
                        <Text style={styles.footerHint}>
                            We'll use your GPS location to help our delivery partners find you accurately.
                        </Text>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FB',
    },
    header: {
        paddingTop: 10,
        paddingBottom: 30,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        elevation: 10,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        marginBottom: 20,
    },
    backButton: {
        padding: 8,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    headerTitle: {
        flex: 1,
        fontSize: 18,
        fontWeight: 'bold',
        color: '#FFF',
        textAlign: 'center',
    },
    locationHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 25,
    },
    pinCircle: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#FFF',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 5,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    locationHeaderTextContainer: {
        marginLeft: 15,
    },
    locationTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#FFF',
    },
    locationSubtitle: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.8)',
        marginTop: 2,
    },
    scrollContent: {
        flexGrow: 1,
    },
    formContainer: {
        flex: 1,
        padding: 25,
        marginTop: -10,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
        marginLeft: 8,
    },
    inputGroup: {
        marginBottom: 22,
    },
    labelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: '#555',
        marginBottom: 8,
    },
    refreshLink: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF1ED',
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: 15,
    },
    refreshText: {
        fontSize: 11,
        color: '#FF5722',
        fontWeight: 'bold',
        marginLeft: 4,
    },
    textInput: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E0E0E0',
        borderRadius: 12,
        padding: 14,
        fontSize: 15,
        color: '#333',
    },
    labelSelector: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
        marginBottom: 35,
    },
    labelChip: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 15,
        borderRadius: 15,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        backgroundColor: '#FFF',
        minWidth: '31%',
    },
    labelChipActive: {
        backgroundColor: '#FF5722',
        borderColor: '#FF5722',
        elevation: 4,
        shadowColor: "#FF5722",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    labelChipText: {
        marginLeft: 6,
        fontSize: 12,
        fontWeight: 'bold',
        color: '#777',
    },
    labelChipTextActive: {
        color: '#FFF',
    },
    saveButton: {
        backgroundColor: '#FF5722',
        height: 56,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 6,
        shadowColor: "#FF5722",
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
    },
    saveButtonDisabled: {
        backgroundColor: '#FFCCBC',
        elevation: 0,
        shadowOpacity: 0,
    },
    saveButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '900',
        letterSpacing: 1,
    },
    footerHint: {
        textAlign: 'center',
        fontSize: 11,
        color: '#999',
        marginTop: 20,
        lineHeight: 16,
    }
});
