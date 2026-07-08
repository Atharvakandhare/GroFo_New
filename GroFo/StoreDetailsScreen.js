import React, { useRef, useState, useContext, useEffect } from 'react';
import {
    StyleSheet,
    Text,
    View,
    Image,
    TouchableOpacity,
    Dimensions,
    SafeAreaView,
    ScrollView,
    Platform,
    Animated,
    Modal,
    TouchableWithoutFeedback,
    ActivityIndicator
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CartContext } from './CartContext';
import { getLocalImage } from './GroceryData';

const { width } = Dimensions.get('window');
const HEADER_EXPANDED_HEIGHT = 320;
const HEADER_COLLAPSED_HEIGHT = Platform.OS === 'ios' ? 110 : 90;

export default function StoreDetailsScreen({ navigation, route }) {
    const { store } = route.params;
    const { cartItems, addToCart, removeFromCart, getCartItemCount } = useContext(CartContext);
    const insets = useSafeAreaInsets();
    
    // Helper to fix localhost URLs for Android Emulator
    const getSafeUri = (uri) => {
        if (!uri) return null;
        if (Platform.OS === 'android' && uri.includes('localhost')) {
            return uri.replace('localhost', '10.0.2.2');
        }
        return uri;
    };

    const renderVegIcon = (isVeg) => {
        const vegColor = (isVeg === undefined || isVeg === true) ? '#4CAF50' : '#F44336';
        return (
            <View style={styles.vegIndicator}>
                <View style={[styles.vegCircle, { backgroundColor: vegColor }]} />
            </View>
        );
    };
    const [loading, setLoading] = useState(true);
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [activeCategory, setActiveCategory] = useState(null);

    const getItemQuantity = (productId) => {
        const item = cartItems.find(item => item.id === productId);
        return item ? item.quantity : 0;
    };

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const res = await fetch(`http://10.0.2.2:5000/api/grocery/products/store/${store.id}`, { method: 'POST' });
                const data = await res.json();
                if (data.success) {
                    setProducts(data.products);
                    
                    const catsMap = {};
                    data.products.forEach(p => {
                        if (p.category && !catsMap[p.category.id]) {
                            catsMap[p.category.id] = { id: p.category.id, name: p.category.name };
                        }
                    });
                    const uniqueCats = Object.values(catsMap);
                    setCategories(uniqueCats);
                    if (uniqueCats.length > 0) setActiveCategory(uniqueCats[0].id);
                }
            } catch (error) {
                console.error("Error fetching products:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchProducts();
    }, [store.id]);

    const productsByCategory = {};
    products.forEach(p => {
        const catId = p.categoryId || 'uncategorized';
        if (!productsByCategory[catId]) productsByCategory[catId] = [];
        productsByCategory[catId].push(p);
    });

    const [categoryLayouts, setCategoryLayouts] = useState({});
    const mainScrollRef = useRef(null);
    const [selectedProduct, setSelectedProduct] = useState(null);
    
    // Animation for cart capsule
    const capsuleScale = useRef(new Animated.Value(1)).current;
    const [lastAddedItem, setLastAddedItem] = useState(null);

    const handleAddToCart = (product) => {
        addToCart(product, store);
        setLastAddedItem(product);
        Animated.sequence([
            Animated.spring(capsuleScale, { toValue: 1.05, useNativeDriver: true, speed: 50 }),
            Animated.spring(capsuleScale, { toValue: 1, useNativeDriver: true, friction: 3 })
        ]).start();
    };

    const scrollY = useRef(new Animated.Value(0)).current;

    const headerHeight = scrollY.interpolate({
        inputRange: [0, HEADER_EXPANDED_HEIGHT - HEADER_COLLAPSED_HEIGHT],
        outputRange: [HEADER_EXPANDED_HEIGHT, HEADER_COLLAPSED_HEIGHT],
        extrapolate: 'clamp'
    });

    return (
        <View style={styles.container}>
            <StatusBar style="light" />

            <Animated.View style={[styles.header, { height: headerHeight }]}>
                <Image source={{ uri: getSafeUri(store.bannerImage || store.logo) }} style={styles.headerBg} />
                <LinearGradient colors={['rgba(0,0,0,0.6)', 'transparent']} style={styles.overlay} />
                
                <SafeAreaView style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtnWrapper}>
                        <Ionicons name="chevron-back" size={26} color="#FFF" />
                    </TouchableOpacity>
                    <Animated.Text style={[styles.title, { opacity: scrollY.interpolate({ inputRange: [100, 150], outputRange: [0, 1], extrapolate: 'clamp' }) }]}>
                        {store.name}
                    </Animated.Text>
                    <TouchableOpacity style={styles.backBtnWrapper} onPress={() => navigation.navigate('CartScreen')}>
                        <Ionicons name="cart" size={24} color="#FFF" />
                    </TouchableOpacity>
                </SafeAreaView>

                <Animated.View style={[styles.headerContent, { opacity: scrollY.interpolate({ inputRange: [0, 100], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>
                    <View style={styles.badgeRow}>
                        <View style={[styles.popularBadge, store.storeCategory === 'FARM' && { backgroundColor: '#76B947' }]}>
                            <Text style={[styles.popularText, store.storeCategory === 'FARM' && { color: '#064E3B' }]}>
                                {store.storeCategory === 'FARM' ? 'DIRECT FROM FARM' : 'TOP RATED'}
                            </Text>
                        </View>
                    </View>
                    <Text style={styles.storeName}>{store.name}</Text>
                    <View style={styles.infoRow}>
                        <MaterialIcons name="location-on" size={14} color="rgba(255,255,255,0.8)" />
                        <Text style={styles.storeAddress}>{store.city}</Text>
                        <Text style={styles.dot}>•</Text>
                        <MaterialCommunityIcons 
                            name={store.storeCategory === 'FARM' ? "truck-fast" : "clock-outline"} 
                            size={14} 
                            color="rgba(255,255,255,0.8)" 
                        />
                        <Text style={styles.deliveryText}>
                            {store.storeCategory === 'FARM' ? 'Harvest Fresh' : '25-30 mins'}
                        </Text>
                    </View>
                    <View style={[styles.ratingRowMain, store.storeCategory === 'FARM' && { backgroundColor: 'rgba(118, 185, 71, 0.4)', borderColor: 'rgba(255,255,255,0.5)' }]}>
                        <Ionicons name="star" size={16} color="#FFD700" />
                        <Text style={styles.ratingTextMain}>{store.totalRating || '4.2'}</Text>
                        <Text style={styles.ratingCount}>(Verified Harvests)</Text>
                    </View>
                </Animated.View>
            </Animated.View>

            <ScrollView 
                ref={mainScrollRef}
                contentContainerStyle={{ paddingTop: HEADER_EXPANDED_HEIGHT }}
                onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })}
                scrollEventThrottle={16}
            >
                {loading ? (
                    <ActivityIndicator size="large" color="#FF5722" style={{ marginTop: 50 }} />
                ) : (
                    <>
                        <View style={styles.categoryTabs}>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 15 }}>
                                {categories.map(cat => (
                                    <TouchableOpacity 
                                        key={cat.id} 
                                        style={[
                                            styles.tab, 
                                            activeCategory === cat.id && (store.storeCategory === 'FARM' ? styles.activeTabFarm : styles.activeTab)
                                        ]}
                                        onPress={() => {
                                            setActiveCategory(cat.id);
                                            if (categoryLayouts[cat.id]) mainScrollRef.current.scrollTo({ y: categoryLayouts[cat.id], animated: true });
                                        }}
                                    >
                                        <Text style={[styles.tabText, activeCategory === cat.id && styles.activeTabText]}>{cat.name}</Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>

                        {store.storeCategory === 'FARM' && (
                            <View style={styles.farmStoryCard}>
                                <Text style={styles.farmStoryTitle}>The Farm Story</Text>
                                <Text style={styles.farmStoryText}>
                                    {store.description || "Committed to sustainable, organic farming since generations. Our produce is harvested at peak maturity and delivered directly to your kitchen for maximum nutrient retention."}
                                </Text>
                                <View style={styles.impactRow}>
                                    <View style={styles.impactItem}>
                                        <MaterialIcons name="local-shipping" size={18} color="#76B947" />
                                        <Text style={styles.impactValue}>0km Cold Chain</Text>
                                    </View>
                                    <View style={styles.impactItem}>
                                        <MaterialIcons name="nature-people" size={18} color="#76B947" />
                                        <Text style={styles.impactValue}>Pesticide Free</Text>
                                    </View>
                                </View>
                            </View>
                        )}

                        <View style={styles.productsList}>
                            {categories.map(cat => (
                                <View 
                                    key={cat.id} 
                                    onLayout={e => {
                                        if (e?.nativeEvent?.layout) {
                                            const { y } = e.nativeEvent.layout;
                                            setCategoryLayouts(prev => ({ ...prev, [cat.id]: y }));
                                        }
                                    }}
                                >
                                    <Text style={[styles.catHeader, store.storeCategory === 'FARM' && { borderLeftColor: '#76B947', color: '#064E3B' }]}>{cat.name}</Text>
                                    {productsByCategory[cat.id]?.map(p => (
                                        <TouchableOpacity 
                                            key={p.id} 
                                            style={styles.productCard}
                                            activeOpacity={0.7}
                                            onPress={() => navigation.navigate('ProductDetailsScreen', { product: p, store })}
                                        >
                                            <View style={styles.productInfo}>
                                                {renderVegIcon(p.isVeg ?? p.is_veg)}
                                                <Text style={styles.pName} numberOfLines={2}>{p.name}</Text>
                                                <View style={styles.priceRowList}>
                                                    <Text style={styles.pPrice}>₹{p.price}</Text>
                                                    {p.mrp && parseFloat(p.mrp) > parseFloat(p.price) && (
                                                        <Text style={styles.pMrp}>₹{p.mrp}</Text>
                                                    )}
                                                </View>
                                                <Text style={styles.pDesc} numberOfLines={2}>{p.description}</Text>
                                            </View>
                                            <View style={styles.pImgContainer}>
                                                <View style={styles.pImgRect}>
                                                    <Image 
                                                        source={ (p.images && p.images.length > 0) ? { uri: getSafeUri(p.images[0]) } : getLocalImage(p.name, p.category?.name) } 
                                                        style={styles.pImg} 
                                                        defaultSource={require('./assets/bag_of_groceries.png')}
                                                    />
                                                </View>
                                                {getItemQuantity(p.id) > 0 ? (
                                                    <View style={[styles.qtyCtrl, store.storeCategory === 'FARM' && { backgroundColor: '#76B947', shadowColor: '#76B947' }]}>
                                                        <TouchableOpacity onPress={() => removeFromCart(p.id)} style={styles.qtyBtn}><Ionicons name="remove" size={14} color="#FFF" /></TouchableOpacity>
                                                        <Text style={styles.qtyText}>{getItemQuantity(p.id)}</Text>
                                                        <TouchableOpacity onPress={() => handleAddToCart(p)} style={styles.qtyBtn}><Ionicons name="add" size={14} color="#FFF" /></TouchableOpacity>
                                                    </View>
                                                ) : (
                                                    <TouchableOpacity style={[styles.addBtnModern, store.storeCategory === 'FARM' && { borderColor: '#76B947' }]} onPress={() => handleAddToCart(p)}>
                                                        <Text style={[styles.addBtnTextModern, store.storeCategory === 'FARM' && { color: '#76B947' }]}>ADD</Text>
                                                        <Ionicons name="add" size={14} color={store.storeCategory === 'FARM' ? "#76B947" : "#FF5722"} style={{marginLeft: 4}} />
                                                    </TouchableOpacity>
                                                )}
                                            </View>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            ))}
                        </View>
                    </>
                )}
                <View style={{ height: 100 }} />
            </ScrollView>

            {getCartItemCount() > 0 && (
                <Animated.View style={[styles.cartCapsule, { bottom: insets.bottom + 20, transform: [{ scale: capsuleScale }], backgroundColor: store.storeCategory === 'FARM' ? '#76B947' : '#FF5722' }]}>
                    <TouchableOpacity onPress={() => navigation.navigate('CartScreen')} style={styles.capsuleInner}>
                        <View style={styles.capsuleLeft}>
                            <Text style={styles.capsuleItems}>{getCartItemCount()} Items</Text>
                            <Text style={styles.capsuleSeparator}>|</Text>
                            <Text style={styles.capsulePrice}>VIEW CART</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#FFF" />
                    </TouchableOpacity>
                </Animated.View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FAFAFA' },
    header: { height: HEADER_EXPANDED_HEIGHT, position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden', zIndex: 10 },
    headerBg: { width: '100%', height: '100%', resizeMode: 'cover' },
    overlay: { ...StyleSheet.absoluteFillObject },
    topBar: { 
        position: 'absolute', 
        left: 0, 
        right: 0, 
        flexDirection: 'row', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        paddingHorizontal: 20,
        zIndex: 20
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
    title: { color: '#FFF', fontSize: 18, fontWeight: '900' },
    headerContent: { position: 'absolute', bottom: 30, left: 20, right: 20 },
    badgeRow: { marginBottom: 12 },
    popularBadge: {
        backgroundColor: '#FFD700',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6,
        alignSelf: 'flex-start',
    },
    popularText: { color: '#000', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
    storeName: { fontSize: 32, fontWeight: '900', color: '#FFF', marginBottom: 6, textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: {width: 0, height: 2}, textShadowRadius: 10 },
    infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    storeAddress: { color: 'rgba(255,255,255,0.9)', fontSize: 13, marginRight: 8, fontWeight: '600' },
    dot: { color: 'rgba(255,255,255,0.5)', marginHorizontal: 6, fontSize: 16 },
    deliveryText: { color: 'rgba(255,255,255,0.9)', fontSize: 13, marginLeft: 4, fontWeight: '600' },
    ratingRowMain: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
    ratingTextMain: { color: '#FFF', fontSize: 15, fontWeight: '900', marginLeft: 6 },
    ratingCount: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginLeft: 6 },

    categoryTabs: { backgroundColor: '#FFF', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F0', elevation: 2, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 3 },
    tab: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20, marginRight: 8, backgroundColor: '#F5F5F5' },
    activeTab: { backgroundColor: '#FF5722' },
    tabText: { fontSize: 14, fontWeight: '700', color: '#666' },
    activeTabText: { color: '#FFF' },
    activeTabFarm: { backgroundColor: '#76B947' },

    productsList: { padding: 15, paddingBottom: 100 },
    catHeader: { fontSize: 20, fontWeight: '900', color: '#222', marginTop: 25, marginBottom: 15, borderLeftWidth: 4, borderLeftColor: '#FF5722', paddingLeft: 12 },
    productCard: { flexDirection: 'row', backgroundColor: '#FFF', padding: 15, borderRadius: 20, marginBottom: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 4, borderWidth: 1, borderColor: '#F5F5F5' },
    productInfo: { flex: 1, paddingRight: 15 },
    vegIndicator: { width: 14, height: 14, borderWidth: 1, borderColor: '#4CAF50', justifyContent: 'center', alignItems: 'center', marginBottom: 8, borderRadius: 2 },
    vegCircle: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4CAF50' },
    pName: { fontSize: 17, fontWeight: '800', color: '#1a1a1a', marginBottom: 4 },
    priceRowList: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
    pPrice: { fontSize: 15, fontWeight: '700', color: '#1a1a1a' },
    pMrp: { fontSize: 13, color: '#999', textDecorationLine: 'line-through', marginLeft: 8, fontWeight: '600' },
    pDesc: { fontSize: 12, color: '#888', lineHeight: 16 },
    
    pImgContainer: { width: 110, alignItems: 'center' },
    pImgRect: { width: 100, height: 100, borderRadius: 15, backgroundColor: '#F9F9F9', overflow: 'hidden', borderWidth: 1, borderColor: '#EEE' },
    pImg: { width: '100%', height: '100%', resizeMode: 'cover' },
    
    addBtnModern: { position: 'absolute', bottom: -12, backgroundColor: '#FFF', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 12, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, borderWidth: 1, borderColor: '#FF5722' },
    addBtnTextModern: { color: '#FF5722', fontWeight: '900', fontSize: 13 },
    
    qtyCtrl: { position: 'absolute', bottom: -12, backgroundColor: '#FF5722', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, elevation: 5, shadowColor: '#FF5722', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 },
    qtyBtn: { padding: 4 },
    qtyText: { color: '#FFF', fontWeight: '900', fontSize: 14, marginHorizontal: 12 },

    cartCapsule: { position: 'absolute', left: 20, right: 20, backgroundColor: '#FF5722', borderRadius: 16, elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.3, shadowRadius: 8 },
    capsuleInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 18 },
    capsuleLeft: { flexDirection: 'row', alignItems: 'center' },
    capsuleItems: { color: '#FFF', fontSize: 14, fontWeight: '800' },
    capsuleSeparator: { color: 'rgba(255,255,255,0.4)', marginHorizontal: 12, fontSize: 18, fontWeight: '300' },
    capsulePrice: { color: '#FFF', fontSize: 15, fontWeight: '900', letterSpacing: 0.5 },

    farmStoryCard: {
        backgroundColor: '#F1F8E9',
        marginHorizontal: 15,
        marginTop: 20,
        padding: 20,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(118, 185, 71, 0.15)',
    },
    farmStoryTitle: {
        fontSize: 18,
        fontWeight: '900',
        color: '#064E3B',
        marginBottom: 8,
    },
    farmStoryText: {
        fontSize: 14,
        color: '#555',
        lineHeight: 20,
        marginBottom: 15,
    },
    impactRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    impactItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 20,
    },
    impactValue: {
        fontSize: 12,
        fontWeight: '700',
        color: '#064E3B',
        marginLeft: 6,
    },
});
