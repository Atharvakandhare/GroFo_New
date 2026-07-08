import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    Text,
    View,
    Image,
    TouchableOpacity,
    Dimensions,
    SafeAreaView,
    ScrollView,
    FlatList,
    ActivityIndicator,
    Platform,
    StatusBar as RNStatusBar
} from 'react-native';
import { Ionicons, MaterialIcons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { categoryItemsMapping } from './GroceryData';
import { useSection } from './SectionContext';

const { width } = Dimensions.get('window');

export default function CategoryItemsScreen({ route, navigation }) {
    const { category } = route.params;
    const [products, setProducts] = useState([]);
    const [stores, setStores] = useState([]);
    const [loading, setLoading] = useState(true);
    const insets = useSafeAreaInsets();
    const { currentTheme, activeSection } = useSection();

    // Helper to fix localhost URLs for Android Emulator
    const getSafeUri = (uri) => {
        if (!uri) return null;
        if (Platform.OS === 'android' && uri.includes('localhost')) {
            return uri.replace('localhost', '10.0.2.2');
        }
        return uri;
    };

    useEffect(() => {
        const fetchCategoryData = async () => {
            try {
                let productUrl = `http://10.0.2.2:5000/api/grocery/products/search?categoryId=${category.id}`;
                
                // Specialized Frontend Logic for Gifting and Happy Meal
                if (category.id === 'gifting' || category.id === 'happy_meal') {
                    // Fetch all products by using a wildcard query since backend /api/grocery/products does not support listing
                    productUrl = `http://10.0.2.2:5000/api/grocery/products/search?q=a`;
                }

                const productRes = await fetch(productUrl, { method: 'POST' });
                const productData = await productRes.json();
                
                if (productData.success) {
                    let filteredProducts = productData.products;

                    if (category.id === 'gifting') {
                        const giftKeywords = ['chocolate', 'gift', 'hamper', 'basket', 'biscuit', 'cookie', 'sweet', 'snack'];
                        filteredProducts = productData.products.filter(p => 
                            giftKeywords.some(kw => p.name.toLowerCase().includes(kw)) ||
                            (p.tags && p.tags.some(t => giftKeywords.includes(t.toLowerCase())))
                        );
                    } else if (category.id === 'happy_meal') {
                        const happyKeywords = ['dessert', 'shake', 'ice cream', 'cake', 'burger', 'pizza', 'combo', 'meal'];
                        filteredProducts = productData.products.filter(p => 
                            happyKeywords.some(kw => p.name.toLowerCase().includes(kw)) ||
                            (p.tags && p.tags.some(t => happyKeywords.includes(t.toLowerCase())))
                        );
                    }
                    
                    setProducts(filteredProducts);
                }

                // 2. Fetch Stores for this category
                let storeUrl = 'http://10.0.2.2:5000/api/grocery/stores?storeCategory=GROCERY';
                if (activeSection === 'FOOD') storeUrl = 'http://10.0.2.2:5000/api/grocery/stores?storeCategory=RESTAURANT';
                if (activeSection === 'FARMDIRECT') storeUrl = 'http://10.0.2.2:5000/api/grocery/stores?storeCategory=FARM';

                const storeRes = await fetch(storeUrl, { method: 'POST' });
                const storeData = await storeRes.json();
                if (storeData.success) {
                    setStores(storeData.stores);
                }
            } catch (error) {
                console.error('Error fetching category data:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchCategoryData();
    }, [category.id, activeSection]);

    const renderStoreCard = ({ item }) => (
        <TouchableOpacity
            style={styles.storeCard}
            activeOpacity={0.9}
            onPress={() => navigation.navigate('StoreDetailsScreen', { store: item })}
        >
            <View style={styles.storeImageContainer}>
                <Image source={{ uri: getSafeUri(item.logo) || 'https://via.placeholder.com/150' }} style={styles.storeImage} />
            </View>
            <View style={styles.storeInfo}>
                <View style={styles.storeTitleRow}>
                    <Text style={styles.storeName}>{item.name}</Text>
                    <View style={styles.ratingBadge}>
                        <Ionicons name="star" size={10} color="#FFF" />
                        <Text style={styles.ratingText}>{item.totalRating || '4.5'}</Text>
                    </View>
                </View>
                <Text style={styles.storeDesc} numberOfLines={1}>{item.description || 'Premium local store'}</Text>
                <View style={styles.storeFooter}>
                    <MaterialCommunityIcons name="map-marker-radius-outline" size={14} color="#FF5722" />
                    <Text style={styles.locationText}>{item.city}</Text>
                    <Text style={styles.separator}>•</Text>
                    <MaterialCommunityIcons name="clock-outline" size={14} color="#888" />
                    <Text style={styles.locationText}>30 mins</Text>
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <StatusBar style="light" transparent translucent />
            
            <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
                {/* Banner Section - Redesigned to match image */}
                <View style={styles.bannerContainer}>
                    <Image source={category.banner} style={styles.bannerImage} />
                    <LinearGradient
                        colors={['rgba(0,0,0,0.5)', 'transparent', (currentTheme.primary === '#2E7D32' ? 'rgba(46, 125, 50, 0.8)' : 'rgba(0,0,0,0.8)')]}
                        style={styles.bannerOverlay}
                    >
                        <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
                            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtnWrapper}>
                                <Ionicons name="chevron-back" size={26} color="#FFF" />
                            </TouchableOpacity>
                        </View>
                        
                        <View style={styles.bannerTextContainer}>
                            <View style={[styles.catBadge, currentTheme.primary === '#2E7D32' && { backgroundColor: '#76B947' }]}>
                                <Text style={[styles.catBadgeText, currentTheme.primary === '#2E7D32' && { color: '#064E3B' }]}>{currentTheme.primary === '#2E7D32' ? 'FARM FRESH' : 'HANDPICKED'}</Text>
                            </View>
                            <Text style={styles.bannerTitle}>{category.name}</Text>
                            <Text style={styles.bannerSubtitle}>
                                {currentTheme.primary === '#2E7D32' ? 'Directly from local fields to you' : 'Fresh & local products delivered fast'}
                            </Text>
                        </View>
                    </LinearGradient>
                </View>

                {/* Popular Section - Redesigned to match image */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Popular in {category.name}</Text>
                </View>
                
                <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false} 
                    contentContainerStyle={styles.itemsContainer}
                >
                    {products.length > 0 ? products.map((item) => (
                        <TouchableOpacity 
                            key={item.id} 
                            style={styles.itemCardModern}
                            activeOpacity={0.8}
                            onPress={() => navigation.navigate('ProductDetailsScreen', { product: item, store: item.store })}
                        >
                            <View style={styles.itemImageContainer}>
                                <Image 
                                    source={(item.images && item.images.length > 0) ? { uri: getSafeUri(item.images[0]) } : { uri: 'https://via.placeholder.com/150' }} 
                                    style={styles.itemImageModern} 
                                />
                                {item.isVerified && (
                                    <View style={[styles.verifiedBadge, { backgroundColor: currentTheme.primary === '#2E7D32' ? '#76B947' : currentTheme.primary }]}>
                                        <FontAwesome5 name="shopping-basket" size={8} color={currentTheme.primary === '#2E7D32' ? '#064E3B' : '#FFF'} />
                                        <Text style={[styles.verifiedText, currentTheme.primary === '#2E7D32' && { color: '#064E3B' }]}>100% VERIFIED</Text>
                                    </View>
                                )}
                                {!item.isVerified && (
                                    <View style={styles.unverifiedBadge}>
                                        <Text style={styles.unverifiedText}>NOT VERIFIED</Text>
                                    </View>
                                )}
                            </View>
                            <View style={styles.itemTextContainer}>
                                <Text style={styles.itemNameModern} numberOfLines={1}>{item.name}</Text>
                                <Text style={[styles.itemOfferModern, currentTheme.primary === '#2E7D32' && { color: '#5CAF2C' }]}>
                                    {currentTheme.primary === '#2E7D32' ? `₹${item.price} / ${item.unit || 'kg'}` : 'Fresh Arrival'}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    )) : !loading && (
                        <View style={styles.noProductsBox}>
                            <Text style={styles.noProductsText}>No popular products found here.</Text>
                        </View>
                    )}
                </ScrollView>

                {/* Stores Section */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Stores Selling {category.name}</Text>
                </View>

                {loading ? (
                    <ActivityIndicator size="large" color="#FF5722" style={{ marginTop: 20 }} />
                ) : (
                    <View style={styles.storeList}>
                        {stores.length > 0 ? stores.map(store => (
                            <View key={store.id}>
                                {renderStoreCard({ item: store })}
                            </View>
                        )) : (
                            <Text style={styles.noStoresText}>No approved stores found yet.</Text>
                        )}
                    </View>
                )}
                
                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FAFAFA',
    },
    bannerContainer: {
        height: 350,
        width: '100%',
    },
    bannerImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    bannerOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'space-between',
    },
    topBar: {
        paddingHorizontal: 20,
    },
    backBtnWrapper: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0,0,0,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    bannerTextContainer: {
        padding: 25,
        paddingBottom: 40,
    },
    catBadge: {
        backgroundColor: '#FF5722',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6,
        alignSelf: 'flex-start',
        marginBottom: 10,
    },
    catBadgeText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 1,
    },
    bannerTitle: {
        color: '#FFF',
        fontSize: 48,
        fontWeight: '900',
        textShadowColor: 'rgba(0, 0, 0, 0.4)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 10,
        textTransform: 'uppercase',
    },
    bannerSubtitle: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 16,
        fontWeight: '600',
        marginTop: 5,
    },
    sectionHeader: {
        paddingHorizontal: 20,
        marginTop: 30,
        marginBottom: 18,
    },
    sectionTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: '#1a1a1a',
    },
    itemsContainer: {
        paddingLeft: 20,
        paddingBottom: 20,
    },
    itemCardModern: {
        width: width * 0.35,
        backgroundColor: '#FFF',
        borderRadius: 20,
        marginRight: 15,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        overflow: 'hidden',
    },
    itemImageContainer: {
        width: '100%',
        height: 100,
        backgroundColor: '#F9F9F9',
    },
    itemImageModern: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    itemTextContainer: {
        padding: 12,
    },
    itemNameModern: {
        fontSize: 14,
        fontWeight: '800',
        color: '#222',
        marginBottom: 4,
    },
    itemOfferModern: {
        fontSize: 10,
        color: '#76B947',
        fontWeight: '900',
    },
    storeList: {
        paddingHorizontal: 15,
    },
    storeCard: {
        backgroundColor: '#FFF',
        borderRadius: 20,
        marginBottom: 15,
        flexDirection: 'row',
        padding: 15,
        borderWidth: 1,
        borderColor: '#F5F5F5',
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
    },
    storeImageContainer: {
        width: 85,
        height: 85,
        borderRadius: 15,
        backgroundColor: '#F9F9F9',
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    storeImage: {
        width: '100%',
        height: '100%',
    },
    storeInfo: {
        flex: 1,
        marginLeft: 15,
        justifyContent: 'center',
    },
    storeTitleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    storeName: {
        fontSize: 18,
        fontWeight: '900',
        color: '#1a1a1a',
        flex: 1,
    },
    ratingBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    ratingText: {
        color: '#FFF',
        fontSize: 11,
        fontWeight: '900',
        marginLeft: 3,
    },
    storeDesc: {
        fontSize: 13,
        color: '#666',
        marginBottom: 10,
        lineHeight: 18,
    },
    storeFooter: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    locationText: {
        fontSize: 12,
        color: '#555',
        marginLeft: 4,
        fontWeight: '600',
    },
    separator: {
        color: '#DDD',
        marginHorizontal: 8,
        fontSize: 14,
    },
    noStoresText: {
        textAlign: 'center',
        color: '#999',
        fontSize: 15,
        marginTop: 30,
        fontStyle: 'italic',
    },
    noProductsBox: {
        paddingHorizontal: 20,
        paddingVertical: 30,
        width: width - 40,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F5F5F5',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#EEE',
        borderStyle: 'dashed',
    },
    noProductsText: {
        color: '#999',
        fontSize: 14,
        fontWeight: '600',
    },
    verifiedBadge: {
        position: 'absolute',
        top: 8,
        right: 8,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 6,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
    },
    verifiedText: {
        color: '#FFF',
        fontSize: 7,
        fontWeight: '900',
        marginLeft: 3,
    },
    unverifiedBadge: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 6,
    },
    unverifiedText: {
        color: '#FFF',
        fontSize: 7,
        fontWeight: '900',
    }
});
