import React, { useRef, useState, useEffect, useContext } from 'react';
import {
    StyleSheet,
    Text,
    View,
    Image,
    ImageBackground,
    TouchableOpacity,
    Dimensions,
    ScrollView,
    Platform,
    ActivityIndicator,
    Modal
} from 'react-native';
import { Video } from 'expo-av';
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { CartContext } from './CartContext';
import { UserContext } from './UserContext';
import { useSection } from './SectionContext';

const { width } = Dimensions.get('window');

const farmCategories = [
    { id: 'fruits', name: 'Fruits', icon: 'apple-alt', color: '#76B947', banner: require('./assets/grocery_categories/fruits/Fresh_fruits_banner.png') },
    { id: 'vegetables', name: 'Vegetables', icon: 'carrot', color: '#76B947', banner: require('./assets/grocery_categories/vegetables/Fresh_vegies_banner.png') },
    { id: 'dairy_products', name: 'Dairy', icon: 'hand-holding-water', color: '#1B3A20', banner: require('./assets/grocery_categories/dairy_products/dairy_banner.png') },
    { id: 'gifting', name: 'Organic Gifting', icon: 'gift', color: '#BF9B30', banner: require('./assets/gifting_banner.png') },
];

const farmStories = [
    { 
        id: 1, 
        name: 'Sanjay', 
        farm: 'Green Valley', 
        image: require('./assets/farm_direct/farmer_story_1.png'), 
        type: 'Harvesting',
        video: require('./assets/farm_direct/15108789_1080_1920_60fps.mp4'),
        uploadTime: '2026-04-21T19:46:52+05:30' // Original upload time requested
    },
    { id: 2, name: 'Anita', farm: 'Sunshine Acres', image: require('./assets/farm_direct/farmer_story_2.png'), type: 'Soil Prep' },
    { id: 3, name: 'Rahul', farm: 'Hydroponics Lab', image: require('./assets/farm_direct/farmer_story_3.png'), type: 'Live Feed' },
    { id: 4, name: 'Farmers Org', farm: 'Co-op', image: require('./assets/farm_direct/farmer_story_4.png'), type: 'Packaging' },
];

const seasonalYields = [
    { id: 1, name: 'Alphonso Mangoes', month: 'April - June', status: 'Peaking Now', carbon: '-1.2kg' },
    { id: 2, name: 'Fresh Avocado', month: 'May - July', status: 'Incoming', carbon: '-0.8kg' },
];

export default function FarmDirectView({ navigation }) {
    const { user, token } = useContext(UserContext);
    const { currentTheme } = useSection();
    const [stores, setStores] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedStory, setSelectedStory] = useState(null);
    const [showVideoModal, setShowVideoModal] = useState(false);

    const isStoryActive = (uploadTime) => {
        if (!uploadTime) return false;
        const upload = new Date(uploadTime);
        const now = new Date();
        const diffInHours = (now - upload) / (1000 * 60 * 60);
        return diffInHours < 24;
    };

    const formatTimeAgo = (uploadTime) => {
        if (!uploadTime) return '';
        const upload = new Date(uploadTime);
        const now = new Date();
        const diffInMs = now - upload;
        const diffInMins = Math.floor(diffInMs / (1000 * 60));
        const diffInHours = Math.floor(diffInMins / 60);

        if (diffInMins < 60) return `${diffInMins}m ago`;
        return `${diffInHours}h ago`;
    };

    const [playbackStatus, setPlaybackStatus] = useState({});
    const insets = useSafeAreaInsets();

    const handleStoryPress = (story) => {
        if (story.video && isStoryActive(story.uploadTime)) {
            setSelectedStory(story);
            setShowVideoModal(true);
        }
    };

    const getSafeUri = (uri) => {
        if (!uri) return null;
        if (Platform.OS === 'android' && uri.includes('localhost')) {
            return uri.replace('localhost', '10.0.2.2');
        }
        return uri;
    };

    const fetchFarms = async () => {
        setLoading(true);
        try {
            const res = await fetch('http://10.0.2.2:5000/api/stores?storeCategory=FARM');
            const data = await res.json();
            if (data.success) {
                setStores(data.stores);
            }
        } catch (error) {
            console.error('[FarmDirectView] Fetch Error:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFarms();
    }, []);

    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false} bounces={false}>
            <ImageBackground 
                source={require('./assets/farm_direct/topo_pattern.png')} 
                style={styles.mainBackground}
                imageStyle={{ opacity: 0.03, tintColor: '#76B947' }}
            >
                {/* Farm Stories (Social Feed Style) */}
            <View style={styles.storiesContainer}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Life at the Farm</Text>
                    <Text style={[styles.viewAllText, { color: currentTheme.primary }]}>Live Feed</Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storiesScroll}>
                    {farmStories.map(story => {
                        const active = story.uploadTime ? isStoryActive(story.uploadTime) : false;
                        return (
                            <TouchableOpacity 
                                key={story.id} 
                                style={[styles.storyCard, { opacity: (story.video && !active) ? 0.5 : 1 }]}
                                onPress={() => handleStoryPress(story)}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.storyImageContainer, active && { borderColor: '#BF9B30', borderWidth: 3 }]}>
                                    <Image source={story.image} style={styles.storyImage} />
                                    <LinearGradient colors={['transparent', 'rgba(0,0,0,0.6)']} style={styles.storyOverlay}>
                                        <View style={styles.storyBadge}>
                                            <View style={[styles.liveDot, active && { backgroundColor: '#FF3D00' }]} />
                                            <Text style={styles.storyBadgeText}>{story.type.toUpperCase()}</Text>
                                        </View>
                                    </LinearGradient>
                                </View>
                                <Text style={styles.storyName}>{story.name}</Text>
                                <Text style={styles.storyFarm}>{story.farm}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </View>

            {/* Exploration Header (Modern Navigation) */}
            <View style={styles.headerContainer}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Explore by Category</Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
                    {farmCategories.map(cat => (
                        <TouchableOpacity 
                            key={cat.id} 
                            style={styles.highlightCard}
                            onPress={() => navigation.navigate('CategoryItemsScreen', { category: cat })}
                        >
                            <Image source={cat.banner} style={styles.highlightImage} />
                            <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.highlightOverlay}>
                                <View style={styles.highlightContent}>
                                    <View style={styles.categoryBadge}>
                                        <FontAwesome5 name={cat.icon} size={12} color="#FFF" style={{marginRight: 6}} />
                                        <Text style={styles.categoryBadgeText}>{cat.name.toUpperCase()}</Text>
                                    </View>
                                    <Text style={styles.highlightTitle}>Fresh {cat.name}</Text>
                                    <View style={styles.highlightBadge}>
                                        <Text style={styles.highlightBadgeText}>STORE TO TABLE</Text>
                                    </View>
                                </View>
                            </LinearGradient>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Farm Traceability Feature (Futuristic Section) */}
            <View style={styles.traceabilityCard}>
                <ImageBackground 
                    source={require('./assets/farm_direct/topo_pattern.png')} 
                    style={styles.traceabilityBackground}
                    imageStyle={{ borderRadius: 28, opacity: 0.1, tintColor: '#76B947' }}
                >
                    <LinearGradient 
                        colors={['rgba(27, 58, 32, 0.95)', 'rgba(6, 78, 59, 1)']} 
                        style={styles.traceabilityGradient}
                    >
                        <View style={styles.traceabilityInfo}>
                            <View style={styles.traceabilityIconOuter}>
                                <View style={styles.traceabilityIconInner}>
                                    <Ionicons name="scan-outline" size={28} color="#76B947" />
                                </View>
                            </View>
                            <View style={styles.traceabilityTextContainer}>
                                <Text style={styles.traceabilityTitle}>Traceability Engine 2.0</Text>
                                <Text style={styles.traceabilitySubtitle}>Live blockchain-verified tracking</Text>
                            </View>
                        </View>
                        <TouchableOpacity 
                            style={styles.exploreBtn} 
                            activeOpacity={0.7}
                            onPress={() => navigation.navigate('TraceabilityScreen')}
                        >
                            <Text style={styles.exploreBtnText}>SCAN NOW</Text>
                            <Ionicons name="arrow-forward" size={12} color="#064E3B" style={{marginLeft: 4}} />
                        </TouchableOpacity>
                    </LinearGradient>
                </ImageBackground>
            </View>

            {/* Seasonal Harvest / Yield Section */}
            <View style={styles.seasonalContainer}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Harvest of the Month</Text>
                </View>
                <View style={styles.yieldGrid}>
                    {seasonalYields.map(yieldItem => (
                        <TouchableOpacity key={yieldItem.id} style={styles.yieldCard}>
                            <LinearGradient colors={['#FFFFFF', '#F0F5F2']} style={styles.yieldGradient}>
                                <View style={styles.yieldRow}>
                                    <FontAwesome5 name="seedling" size={16} color="#76B947" />
                                    <View style={[styles.statusBadge, { backgroundColor: yieldItem.status === 'Peaking Now' ? '#76B947' : '#FFD600', opacity: 1 }]}>
                                        <Text style={[styles.statusBadgeText, { color: yieldItem.status === 'Peaking Now' ? '#FFF' : '#000' }]}>{yieldItem.status.toUpperCase()}</Text>
                                    </View>
                                </View>
                                <Text style={styles.yieldName}>{yieldItem.name}</Text>
                                <Text style={styles.yieldMonth}>{yieldItem.month}</Text>
                                <View style={styles.yieldFooter}>
                                    <Ionicons name="leaf" size={10} color="#76B947" />
                                    <Text style={styles.carbonReduction}>{yieldItem.carbon} Carbon Offset</Text>
                                </View>
                            </LinearGradient>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* Local Farms Section */}
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Best from Local Farms</Text>
                <TouchableOpacity onPress={fetchFarms}>
                    <Text style={[styles.viewAllText, { color: currentTheme.primary }]}>View All</Text>
                </TouchableOpacity>
            </View>

            {loading ? (
                <ActivityIndicator size="small" color={currentTheme.primary} style={{ marginVertical: 30 }} />
            ) : stores.length > 0 ? (
                stores.map(store => (
                    <TouchableOpacity
                        key={store.id}
                        style={styles.farmCard}
                        activeOpacity={0.95}
                        onPress={() => navigation.navigate('StoreDetailsScreen', { store })}
                    >
                        <Image source={{ uri: getSafeUri(store.logo) }} style={styles.farmImage} />
                        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.cardImageOverlay} />
                        
                        <View style={styles.farmInfo}>
                            <View style={styles.farmRow}>
                                <Text style={styles.farmName}>{store.name}</Text>
                                <View style={styles.farmRating}>
                                    <Ionicons name="star" size={10} color="#FFFFFF" />
                                    <Text style={styles.farmRatingText}>{store.totalRating || '4.5'}</Text>
                                </View>
                            </View>
                            <Text style={styles.farmDesc} numberOfLines={1}>{store.description}</Text>
                            
                            <View style={styles.farmFooter}>
                                <View style={styles.organicBadge}>
                                    <Image source={require('./assets/farm_direct/futuristic_eco_badge.png')} style={styles.ecoIcon} />
                                    <Text style={styles.ecoText}>CERTIFIED ORGANIC</Text>
                                </View>
                                <View style={styles.locationTag}>
                                    <Ionicons name="location-sharp" size={12} color="#666" />
                                    <Text style={styles.distanceText}>{store.city}</Text>
                                </View>
                            </View>
                        </View>
                    </TouchableOpacity>
                ))
            ) : (
                <View style={styles.noFarmsContainer}>
                    <FontAwesome5 name="seedling" size={40} color="#CCC" />
                    <Text style={styles.noFarmsText}>No futuristic farms found yet.</Text>
                </View>
            )}
            </ImageBackground>

            {/* Video Story Modal */}
            <Modal
                animationType="fade"
                transparent={false}
                visible={showVideoModal}
                onRequestClose={() => setShowVideoModal(false)}
            >
                <View style={styles.modalContainer}>
                    {selectedStory && selectedStory.video && (
                        <Video
                            source={selectedStory.video}
                            rate={1.0}
                            volume={1.0}
                            isMuted={false}
                            resizeMode="cover"
                            shouldPlay={showVideoModal}
                            isLooping
                            onPlaybackStatusUpdate={status => setPlaybackStatus(status)}
                            style={styles.fullVideo}
                        />
                    )}

                    <StatusBar hidden />
                    
                    <View style={[styles.modalHeader, { paddingTop: insets.top + 10 }]}>
                        {/* WhatsApp Style Progress Bar */}
                        <View style={styles.progressBarContainer}>
                            <View 
                                style={[
                                    styles.progressBarFill, 
                                    { 
                                        width: `${(playbackStatus.positionMillis / playbackStatus.durationMillis) * 100 || 0}%` 
                                    }
                                ]} 
                            />
                        </View>

                        <View style={styles.modalHeaderContent}>
                            <View style={styles.modalUserRow}>
                                <Image source={selectedStory?.image} style={styles.modalAvatar} />
                                <View>
                                    <View style={styles.nameRow}>
                                        <Text style={styles.modalUserName}>{selectedStory?.name}</Text>
                                        <Text style={styles.timeAgoText}>{selectedStory ? formatTimeAgo(selectedStory.uploadTime) : ''}</Text>
                                    </View>
                                    <Text style={styles.modalUserFarm}>{selectedStory?.farm}</Text>
                                </View>
                            </View>
                            <TouchableOpacity 
                                onPress={() => setShowVideoModal(false)}
                                style={styles.closeButton}
                            >
                                <Ionicons name="close" size={28} color="#FFF" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <LinearGradient 
                        colors={['transparent', 'rgba(0,0,0,0.8)']} 
                        style={[styles.modalFooter, { paddingBottom: insets.bottom + 20 }]}
                    >
                        <Text style={styles.videoCaption}>{selectedStory?.type}</Text>
                        <View style={styles.swipeUpContainer}>
                            <Ionicons name="chevron-up" size={24} color="#FFF" />
                            <Text style={styles.swipeUpText}>REPLY</Text>
                        </View>
                    </LinearGradient>
                </View>
            </Modal>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    mainBackground: {
        flex: 1,
        width: '100%',
    },
    storiesContainer: {
        marginTop: 20,
        marginBottom: 30,
    },
    storiesScroll: {
        paddingHorizontal: 15,
    },
    storyCard: {
        alignItems: 'center',
        marginHorizontal: 10,
        width: 80,
    },
    storyImageContainer: {
        width: 76,
        height: 76,
        borderRadius: 38,
        borderWidth: 2,
        borderColor: '#76B947',
        padding: 4,
        marginBottom: 8,
        backgroundColor: '#FFF',
        shadowColor: '#76B947',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 5,
    },
    storyImage: {
        width: '100%',
        height: '100%',
        borderRadius: 33,
    },
    storyOverlay: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: 33,
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 4,
    },
    storyBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    liveDot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#BF9B30',
        marginRight: 3,
    },
    storyBadgeText: {
        color: '#FFF',
        fontSize: 6,
        fontWeight: '900',
    },
    storyName: {
        fontSize: 11,
        fontWeight: '800',
        color: '#333',
    },
    storyFarm: {
        fontSize: 9,
        color: '#777',
        fontWeight: '600',
    },
    headerContainer: {
        marginBottom: 30,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 15,
    },
    sectionTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: '#3E2723',
        letterSpacing: -0.8,
    },
    horizontalScroll: {
        paddingHorizontal: 15,
    },
    highlightCard: {
        width: width * 0.75,
        height: 200,
        borderRadius: 30,
        backgroundColor: '#E8F5E9',
        marginHorizontal: 8,
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.2,
                shadowRadius: 15,
            },
            android: {
                elevation: 10,
            },
        }),
    },
    highlightImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    highlightOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'flex-end',
        padding: 20,
    },
    highlightContent: {
        alignItems: 'flex-start',
    },
    categoryBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.25)',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.4)',
        marginBottom: 8,
    },
    categoryBadgeText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 1,
    },
    highlightTitle: {
        color: '#FFF',
        fontSize: 26,
        fontWeight: '900',
        marginBottom: 6,
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    highlightBadge: {
        backgroundColor: '#BF9B30',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    highlightBadgeText: {
        color: '#000',
        fontSize: 9,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    traceabilityCard: {
        paddingHorizontal: 20,
        marginBottom: 35,
    },
    traceabilityBackground: {
        width: '100%',
        height: 120,
        overflow: 'hidden',
    },
    traceabilityGradient: {
        flex: 1,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    traceabilityInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    traceabilityIconOuter: {
        width: 56,
        height: 56,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    traceabilityIconInner: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: 'rgba(0,0,0,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    traceabilityTextContainer: {
        marginLeft: 15,
        flex: 1,
    },
    traceabilityTitle: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: '900',
        letterSpacing: 0.2,
    },
    traceabilitySubtitle: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 11,
        fontWeight: '600',
        marginTop: 4,
    },
    exploreBtn: {
        backgroundColor: '#76B947',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 14,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 6,
        shadowColor: '#76B947',
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    exploreBtnText: {
        color: '#064E3B',
        fontSize: 11,
        fontWeight: '900',
    },
    viewAllText: {
        fontSize: 14,
        fontWeight: '900',
    },
    farmCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 28,
        marginHorizontal: 20,
        marginBottom: 25,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#F1F8E9',
        ...Platform.select({
            ios: {
                shadowColor: '#2E7D32',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.1,
                shadowRadius: 20,
            },
            android: {
                elevation: 8,
            },
        }),
    },
    farmImage: {
        width: '100%',
        height: 180,
    },
    cardImageOverlay: {
        ...StyleSheet.absoluteFillObject,
        height: 180,
    },
    farmInfo: {
        padding: 20,
    },
    farmRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    farmName: {
        fontSize: 20,
        fontWeight: '900',
        color: '#3E2723',
        letterSpacing: -0.2,
    },
    farmRating: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#111',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 10,
    },
    farmRatingText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: '900',
        marginLeft: 4,
    },
    farmDesc: {
        fontSize: 14,
        color: '#666',
        marginBottom: 15,
        lineHeight: 20,
    },
    farmFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: '#F5F5F5',
    },
    organicBadge: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ecoIcon: {
        width: 24,
        height: 24,
        marginRight: 8,
    },
    ecoText: {
        fontSize: 11,
        color: '#76B947',
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    locationTag: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F5F5F5',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 10,
    },
    distanceText: {
        fontSize: 11,
        color: '#666',
        fontWeight: '800',
        marginLeft: 4,
    },
    noFarmsContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 40,
    },
    noFarmsText: {
        textAlign: 'center',
        fontSize: 15,
        color: '#999',
        fontWeight: '700',
        marginTop: 15,
    },
    seasonalContainer: {
        paddingHorizontal: 20,
        marginBottom: 35,
    },
    yieldGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    yieldCard: {
        width: '48%',
        borderRadius: 20,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#F1F8E9',
        elevation: 3,
        backgroundColor: '#FFF',
    },
    yieldGradient: {
        padding: 15,
    },
    yieldRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    statusBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    statusBadgeText: {
        color: '#000',
        fontSize: 7,
        fontWeight: '900',
    },
    yieldName: {
        fontSize: 14,
        fontWeight: '900',
        color: '#1B3A20',
        marginBottom: 4,
    },
    yieldMonth: {
        fontSize: 10,
        color: '#666',
        fontWeight: '700',
        marginBottom: 10,
    },
    yieldFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#F5F5F5',
        paddingTop: 8,
    },
    carbonReduction: {
        fontSize: 8,
        color: '#76B947',
        fontWeight: '800',
        marginLeft: 4,
    },
    modalContainer: {
        flex: 1,
        backgroundColor: '#000',
    },
    fullVideo: {
        width: '100%',
        height: '100%',
    },
    modalHeader: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 15,
        zIndex: 10,
    },
    progressBarContainer: {
        height: 2,
        backgroundColor: 'rgba(255,255,255,0.3)',
        borderRadius: 1,
        overflow: 'hidden',
        marginBottom: 12,
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#FFF',
    },
    modalHeaderContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    modalUserRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    timeAgoText: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 12,
        marginLeft: 8,
        fontWeight: '500',
    },
    modalAvatar: {
        width: 38,
        height: 38,
        borderRadius: 19,
        marginRight: 10,
        borderWidth: 1.5,
        borderColor: '#FFF',
    },
    modalUserName: {
        color: '#FFF',
        fontSize: 15,
        fontWeight: '800',
    },
    modalUserFarm: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 11,
        fontWeight: '500',
        marginTop: -1,
    },
    closeButton: {
        padding: 4,
    },
    modalFooter: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 20,
        alignItems: 'center',
    },
    videoCaption: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 15,
        textAlign: 'center',
    },
    swipeUpContainer: {
        alignItems: 'center',
    },
    swipeUpText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: '900',
        marginTop: -5,
    }
});
