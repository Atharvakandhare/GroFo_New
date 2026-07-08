import React, { useRef, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Image,
    TouchableOpacity,
    Dimensions,
    ScrollView,
    SafeAreaView,
    StatusBar,
    Platform
} from 'react-native';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { Video, ResizeMode } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { farmerData } from './GroceryData';

const { width, height } = Dimensions.get('window');

export default function FarmerDetailsScreen({ route, navigation }) {
    const { store } = route.params;
    
    // Get farmer data based on store name or fallback
    const farmerInfo = farmerData[store?.name] || farmerData['SureshFarms'];
    const [status, setStatus] = useState({});
    const videoRef = useRef(null);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            
            <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
                {/* Video Story Section */}
                <View style={styles.videoContainer}>
                    <Video
                        ref={videoRef}
                        source={farmerInfo.videoStory}
                        style={styles.video}
                        resizeMode={ResizeMode.COVER}
                        isLooping
                        shouldPlay
                        onPlaybackStatusUpdate={status => setStatus(() => status)}
                    />
                    <LinearGradient
                        colors={['rgba(0,0,0,0.6)', 'transparent', 'rgba(0,0,0,0.8)']}
                        style={styles.videoOverlay}
                    >
                        <SafeAreaView>
                            <TouchableOpacity 
                                style={styles.backButton}
                                onPress={() => navigation.goBack()}
                            >
                                <Ionicons name="arrow-back" size={24} color="#FFF" />
                            </TouchableOpacity>
                        </SafeAreaView>

                        <View style={styles.videoContent}>
                            <View style={styles.liveBadge}>
                                <View style={styles.pulseDot} />
                                <Text style={styles.liveText}>FARM STORY</Text>
                            </View>
                            <Text style={styles.farmNameHeader}>{farmerInfo.farmName}</Text>
                        </View>
                    </LinearGradient>
                </View>

                {/* Farmer Info Section */}
                <ImageBackground 
                    source={require('./assets/farm_direct/topo_pattern.png')} 
                    style={styles.infoBackground}
                    imageStyle={{ opacity: 0.03, tintColor: '#76B947' }}
                >
                    <View style={styles.infoContainer}>
                    <View style={styles.profileRow}>
                        <View style={styles.profileImageContainer}>
                            <Image source={{ uri: farmerInfo.profileImage }} style={styles.profileImage} />
                            <View style={styles.verifiedBadge}>
                                <MaterialCommunityIcons name="check-decagram" size={20} color="#76B947" />
                            </View>
                        </View>
                        <View style={styles.nameContainer}>
                            <Text style={styles.farmerName}>{farmerInfo.name}</Text>
                            <Text style={styles.experienceText}>{farmerInfo.experience}</Text>
                        </View>
                    </View>

                    {/* Bio Card */}
                    <View style={styles.bioCard}>
                        <Text style={styles.bioTitle}>Meet Your Farmer</Text>
                        <Text style={styles.bioText}>{farmerInfo.bio}</Text>
                    </View>

                    {/* Address Section */}
                    <View style={styles.addressSection}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="location-sharp" size={20} color="#76B947" />
                            <Text style={styles.sectionTitle}>Farm Location</Text>
                        </View>
                        <Text style={styles.addressText}>{farmerInfo.address}</Text>
                        <TouchableOpacity style={styles.mapButton}>
                            <Text style={styles.mapButtonText}>View on Map</Text>
                            <Ionicons name="map-outline" size={16} color="#FFF" style={{ marginLeft: 8 }} />
                        </TouchableOpacity>
                    </View>

                    {/* Other Crops Section */}
                    <TouchableOpacity style={styles.videoLink}>
                        <LinearGradient colors={['#F0FDF4', '#DCFCE7']} style={styles.videoGradient}>
                            <FontAwesome5 name="play-circle" size={24} color="#76B947" />
                            <Text style={styles.videoText}>Meet your farmer (Video Story)</Text>
                            <Ionicons name="chevron-forward" size={16} color="#76B947" />
                        </LinearGradient>
                    </TouchableOpacity>
                    <View style={styles.cropsSection}>
                        <View style={styles.sectionHeader}>
                            <FontAwesome5 name="seedling" size={18} color="#76B947" />
                            <Text style={styles.sectionTitle}>Other Crops from this Farm</Text>
                        </View>
                        <ScrollView 
                            horizontal 
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.cropsScroll}
                        >
                            {farmerInfo.otherCrops.map((crop, index) => (
                                <TouchableOpacity 
                                    key={index} 
                                    style={styles.cropCard}
                                    onPress={() => navigation.navigate('ProductDetailsScreen', { 
                                        product: { ...crop }, // Pass minimal crop details, ProductDetails will fetch more
                                        store: store 
                                    })}
                                >
                                    <Image source={crop.image} style={styles.cropImage} />
                                    <View style={styles.cropInfo}>
                                        <Text style={styles.cropName} numberOfLines={1}>{crop.name}</Text>
                                        <Text style={styles.cropPrice}>Click to view</Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </ImageBackground>
                <View style={{ height: 50 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FA',
    },
    infoBackground: {
        flex: 1,
    },
    videoContainer: {
        width: width,
        height: height * 0.6,
        backgroundColor: '#000',
    },
    video: {
        ...StyleSheet.absoluteFillObject,
    },
    videoOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'space-between',
        padding: 20,
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: Platform.OS === 'ios' ? 0 : 20,
    },
    videoContent: {
        marginBottom: 20,
    },
    liveBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.4)',
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(118, 185, 71, 0.3)',
    },
    pulseDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#76B947',
        marginRight: 6,
    },
    liveText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 1,
    },
    farmNameHeader: {
        color: '#FFF',
        fontSize: 32,
        fontWeight: '900',
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    infoContainer: {
        marginTop: -30,
        backgroundColor: '#FDFDFD',
        borderTopLeftRadius: 35,
        borderTopRightRadius: 35,
        paddingHorizontal: 25,
        paddingTop: 30,
    },
    profileRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 30,
    },
    profileImageContainer: {
        position: 'relative',
    },
    profileImage: {
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 3,
        borderColor: '#E8F5E9',
    },
    verifiedBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#FFF',
        borderRadius: 10,
    },
    nameContainer: {
        marginLeft: 20,
    },
    farmerName: {
        fontSize: 24,
        fontWeight: '900',
        color: '#064E3B',
    },
    experienceText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '700',
        marginTop: 2,
    },
    bioCard: {
        backgroundColor: '#F0FDF4',
        borderRadius: 25,
        padding: 20,
        marginBottom: 25,
        borderWidth: 1,
        borderColor: 'rgba(0, 230, 118, 0.15)',
    },
    bioTitle: {
        fontSize: 18,
        fontWeight: '900',
        color: '#064E3B',
        marginBottom: 10,
    },
    bioText: {
        fontSize: 15,
        color: '#444',
        lineHeight: 24,
        fontWeight: '500',
    },
    addressSection: {
        marginBottom: 30,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '900',
        color: '#1B3A20',
        marginLeft: 10,
    },
    addressText: {
        fontSize: 15,
        color: '#666',
        lineHeight: 22,
        fontWeight: '600',
        marginBottom: 15,
    },
    mapButton: {
        backgroundColor: '#76B947',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 15,
        width: 160,
    },
    mapButtonText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '800',
    },
    cropsSection: {
        marginBottom: 20,
    },
    cropsScroll: {
        paddingVertical: 10,
    },
    cropCard: {
        width: 140,
        backgroundColor: '#FFF',
        borderRadius: 20,
        marginRight: 15,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#F1F8E9',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
    },
    cropImage: {
        width: '100%',
        height: 100,
        resizeMode: 'cover',
    },
    cropInfo: {
        padding: 12,
        alignItems: 'center',
    },
    cropName: {
        fontSize: 13,
        fontWeight: '800',
        color: '#333',
        marginBottom: 4,
    },
    cropPrice: {
        fontSize: 10,
        color: '#76B947',
        fontWeight: '900',
    }
});
