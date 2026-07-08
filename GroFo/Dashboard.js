import React, { useRef, useState, useEffect, useContext, useCallback } from 'react';
/* Updated Dashboard */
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
    TextInput,
    Alert,
    ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons, Feather, FontAwesome5 } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { CartContext } from './CartContext';
import { UserContext } from './UserContext';
import { useSection } from './SectionContext';
import FarmDirectView from './FarmDirectView';

const { width } = Dimensions.get('window');

const promoBanners = [
    { id: '1', title: 'FLAT ₹100 OFF', subtitle: 'ON EVERY FOOD ITEM', image: require('./assets/promo_burger_1772626752038.png') },
    { id: '2', title: 'UP TO 50% OFF', subtitle: 'ON DELICIOUS PIZZA', image: require('./assets/promo_pizza_1772626771008.png') },
    { id: '3', title: 'FREE DELIVERY', subtitle: 'ON HEALTHY MEALS', image: require('./assets/promo_healthy_1772626786904.png') },
];

const farmBanners = [
    { id: '1', title: 'DIRECT FROM SOIL', subtitle: 'PURE. ORGANIC. FRESH.', image: require('./assets/farm_direct/farm_hero_futuristic.png') },
];

const groceryCategories = [
    { id: 'fruits--vegetables', name: 'Fruits & Veg', banner: require('./assets/grocery_categories/fruits/Fresh_fruits_banner.png'), icon: 'leaf-outline' },
    { id: 'dairy--eggs', name: 'Dairy & Eggs', banner: require('./assets/grocery_categories/dairy_products/dairy_banner.png'), icon: 'egg-outline' },
    { id: 'bakery--bread', name: 'Bread & Bakery', banner: require('./assets/grocery_categories/backery/wheat_flour.jpg'), icon: 'fast-food-outline' },
    { id: 'beverages', name: 'Beverages', banner: require('./assets/grocery_categories/cold_beverages/cold_beverages.jpg'), icon: 'wine-outline' },
    { id: 'snacks--sweets', name: 'Snacks', banner: require('./assets/grocery_categories/Snacks/snacks.jpg'), icon: 'pizza-outline' },
    { id: 'gifting', name: 'Gifting', banner: require('./assets/gifting_banner.png'), icon: 'gift-outline' },
];

const foodCategories = [
    { id: 'happy_meal', name: 'Gift Happy Meal', banner: require('./assets/happy_meal_banner.png'), icon: 'heart-outline' },
    { id: 'desserts', name: 'Desserts', banner: require('./assets/sweet_dessert_food_1772625716227.png'), icon: 'ice-cream-outline' },
    { id: 'burgers', name: 'Burgers', banner: require('./assets/dish_burger.png'), icon: 'fast-food-outline' },
    { id: 'pizza', name: 'Pizza', banner: require('./assets/dish_pizza.png'), icon: 'pizza-outline' },
];

export default function Dashboard({ navigation }) {
    const scrollViewRef = useRef(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [activeOrderIndex, setActiveOrderIndex] = useState(0);
    const orderScrollViewRef = useRef(null);

    const { getCartItemCount } = useContext(CartContext);
    const { user, token, setUser, activeAddress } = useContext(UserContext);
    const { activeSection, setActiveSection, currentTheme } = useSection();

    // Live Backend Data State
    const [stores, setStores] = useState([]);
    const [loadingStores, setLoadingStores] = useState(true);
    const [activeOrders, setActiveOrders] = useState([]);

    // Helper to fix localhost URLs for Android Emulator
    const getSafeUri = (uri) => {
        if (!uri) return null;
        if (Platform.OS === 'android' && uri.includes('localhost')) {
            return uri.replace('localhost', '10.0.2.2');
        }
        return uri;
    };

    // Fetch Stores and Active Orders
    const fetchData = async () => {
        if (!user) return;
        setLoadingStores(true);
        try {
            let storeUrl = 'http://10.0.2.2:5000/api/grocery/stores?storeCategory=RESTAURANT';
            if (activeSection === 'GROCERY') {
                storeUrl = 'http://10.0.2.2:5000/api/grocery/stores?storeCategory=GROCERY';
            } else if (activeSection === 'FARMDIRECT') {
                storeUrl = 'http://10.0.2.2:5000/api/grocery/stores?storeCategory=FARM';
            }
                
            const [resResponse, ordersResponse] = await Promise.all([
                fetch(storeUrl, { method: 'POST' }),
                fetch('http://10.0.2.2:5000/api/common/orders/my', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` }
                })
            ]);
            
            const resData = await resResponse.json();
            const ordersData = await ordersResponse.json();

            // Handle token expiration for the orders request
            if (ordersResponse.status === 401 || (ordersData.message && ordersData.message.toLowerCase().includes('token'))) {
                setUser(null);
                navigation.replace('Login');
                return;
            }

            if (resData.success) {
                setStores(resData.stores);
            }
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally {
            setLoadingStores(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            fetchData();
        }, [user?.id, activeSection])
    );

    useEffect(() => {
        const interval = setInterval(fetchData, 10000);
        return () => clearInterval(interval);
    }, [user?.id, activeSection]);

    // Promo banner autoscroll
    const totalBanners = activeSection === 'FOOD' ? promoBanners.length : activeSection === 'GROCERY' ? groceryCategories.length : farmBanners.length;
    
    useEffect(() => {
        const intervalId = setInterval(() => {
            let nextIndex = currentIndex + 1;
            if (nextIndex >= totalBanners) {
                nextIndex = 0;
            }
            scrollViewRef.current?.scrollTo({ x: nextIndex * width, animated: true });
            setCurrentIndex(nextIndex);
        }, 3500);

        return () => clearInterval(intervalId);
    }, [currentIndex, totalBanners]);

    // Active Orders autoscroll
    useEffect(() => {
        if (activeOrders.length <= 1) return;
        
        const intervalId = setInterval(() => {
            let nextIndex = activeOrderIndex + 1;
            if (nextIndex >= activeOrders.length) {
                nextIndex = 0;
            }
            orderScrollViewRef.current?.scrollTo({ x: nextIndex * (width - 30), animated: true });
            setActiveOrderIndex(nextIndex);
        }, 4000);

        return () => clearInterval(intervalId);
    }, [activeOrderIndex, activeOrders.length]);
    
    const renderHeaderContent = () => (
        <>
            <View style={[styles.mainTabsContainer, activeSection === 'FARMDIRECT' && { backgroundColor: 'rgba(255, 255, 255, 0.4)', width: '82%', borderColor: 'rgba(6, 78, 59, 0.05)', borderWidth: 1 }]}>
                <TouchableOpacity 
                    style={activeSection === 'FOOD' ? styles.mainTabActive : styles.mainTabInactive} 
                    onPress={() => setActiveSection('FOOD')}
                >
                    <Text style={activeSection === 'FOOD' ? [styles.mainTabActiveText, { color: currentTheme.primary }] : [styles.mainTabInactiveText, activeSection === 'FARMDIRECT' && { color: '#064E3B', opacity: 0.5 }]}>Food</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    style={activeSection === 'GROCERY' ? styles.mainTabActive : styles.mainTabInactive} 
                    onPress={() => setActiveSection('GROCERY')}
                >
                    <Text style={activeSection === 'GROCERY' ? [styles.mainTabActiveText, { color: currentTheme.primary }] : [styles.mainTabInactiveText, activeSection === 'FARMDIRECT' && { color: '#064E3B', opacity: 0.5 }]}>Grocery</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    style={activeSection === 'FARMDIRECT' ? [styles.mainTabActive, { backgroundColor: '#064E3B', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4 }] : styles.mainTabInactive} 
                    onPress={() => setActiveSection('FARMDIRECT')}
                >
                    <Text style={activeSection === 'FARMDIRECT' ? [styles.mainTabActiveText, { color: '#FFF' }] : [styles.mainTabInactiveText, activeSection === 'FARMDIRECT' && { color: '#064E3B', opacity: 0.5 }]}>FarmDirect</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.topRow}>
                <TouchableOpacity activeOpacity={0.8} style={[styles.locationPill, activeSection === 'FARMDIRECT' && { backgroundColor: 'rgba(118, 185, 71, 0.05)', borderColor: 'rgba(118, 185, 71, 0.2)' }]} onPress={() => navigation.navigate('MapPickerScreen')}>
                    <View style={styles.locationIconBg}><Ionicons name="location" size={18} color={activeSection === 'FARMDIRECT' ? '#76B947' : currentTheme.primary} /></View>
                    <View style={styles.locationTextContainer}>
                        <View style={styles.locationTitleRow}>
                            <Text style={[styles.locationTitle, activeSection === 'FARMDIRECT' && { color: '#064E3B' }]}>{activeAddress?.label || "Select Location"}</Text>
                            <Ionicons name="chevron-down" size={14} color={activeSection === 'FARMDIRECT' ? '#064E3B' : "#FFFFFF"} />
                        </View>
                        <Text style={[styles.locationSubtitle, activeSection === 'FARMDIRECT' && { color: '#4E6E58' }]} numberOfLines={1}>{activeAddress?.addressText || "Tap here to choose address"}</Text>
                    </View>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.profileButton, activeSection === 'FARMDIRECT' && { backgroundColor: '#76B947' }]} activeOpacity={0.8} onPress={() => navigation.navigate('ProfileScreen')}>
                    <Ionicons name="person" size={20} color={activeSection === 'FARMDIRECT' ? '#FFF' : currentTheme.primary} />
                </TouchableOpacity>
            </View>

            {activeOrders.length > 0 && (
                <View style={styles.activeOrdersContainer}>
                    <ScrollView ref={orderScrollViewRef} horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
                        {activeOrders.map((order) => (
                            <View key={order.id} style={{ width: width - 30 }}>
                                <TouchableOpacity style={styles.activeOrderCard} activeOpacity={0.9} onPress={() => navigation.navigate('OrderTrackingScreen', { orderId: order.id })}>
                                    <View style={styles.activeOrderInfo}>
                                        <View style={styles.activeOrderIconContainer}><MaterialIcons name="delivery-dining" size={24} color={currentTheme.primary} /></View>
                                        <View style={styles.activeOrderTextContainer}>
                                            <Text style={styles.activeOrderTitle}>{order.restaurant?.name || 'Your Order'}</Text>
                                            <Text style={styles.activeOrderStatus}>Status: <Text style={{fontWeight: '900', color: '#FF5722'}}>{order.status}</Text></Text>
                                        </View>
                                    </View>
                                    <View style={[styles.trackButtonPill, { backgroundColor: currentTheme.primary }]}>
                                        <Text style={styles.trackButtonText}>Track</Text>
                                        <Ionicons name="chevron-forward" size={14} color="#FFF" />
                                    </View>
                                </TouchableOpacity>
                            </View>
                        ))}
                    </ScrollView>
                </View>
            )}

            <View style={styles.searchRow}>
                <TouchableOpacity style={styles.searchBar} activeOpacity={0.8} onPress={() => navigation.navigate('SearchScreen')}>
                    <Ionicons name="search" size={20} color="#888" />
                    <Text style={styles.searchInputPlaceholder}>Search restaurants or dishes...</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.autoCarouselContainer}>
                <ScrollView ref={scrollViewRef} horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
                    {activeSection === 'FOOD' ? promoBanners.map((promo) => (
                        <View key={promo.id} style={{ width: width, paddingHorizontal: 15 }}>
                            <View style={styles.autoPromoCard}>
                                <Image source={promo.image} style={styles.autoPromoImage} />
                                <LinearGradient colors={['rgba(0,0,0,0.8)', 'transparent']} style={styles.autoPromoOverlay}>
                                    <Text style={styles.autoPromoMainText}>{promo.title}</Text>
                                    <TouchableOpacity style={styles.autoPromoOrderBtn}><Text style={styles.autoPromoOrderText}>ORDER NOW</Text></TouchableOpacity>
                                </LinearGradient>
                            </View>
                        </View>
                    )) : activeSection === 'GROCERY' ? groceryCategories.map((cat) => (
                        <View key={cat.id} style={{ width: width, paddingHorizontal: 15 }}>
                            <TouchableOpacity style={styles.autoPromoCard} onPress={() => navigation.navigate('CategoryItemsScreen', { category: cat })}>
                                <Image source={cat.banner} style={styles.autoPromoImage} />
                                <LinearGradient colors={['rgba(0,0,0,0.6)', 'transparent']} style={styles.autoPromoOverlay}>
                                    <Text style={styles.autoPromoMainText}>{cat.name}</Text>
                                    <View style={styles.autoPromoOrderBtn}><Text style={styles.autoPromoOrderText}>SHOP NOW</Text></View>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    )) : activeSection === 'FARMDIRECT' ? farmBanners.map((banner) => (
                        <View key={banner.id} style={{ width: width, paddingHorizontal: 15 }}>
                            <View style={[styles.autoPromoCard, { backgroundColor: '#064E3B', borderRadius: 32 }]}>
                                <Image source={banner.image} style={[styles.autoPromoImage, { opacity: 0.85 }]} />
                                <LinearGradient colors={['rgba(255,255,255,0.05)', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.9)']} style={[styles.autoPromoOverlay, { paddingHorizontal: 25, paddingBottom: 25, justifyContent: 'flex-end' }]}>
                                    <View style={[styles.autoPromoBadge, { backgroundColor: 'rgba(118, 185, 71, 0.1)', borderColor: 'rgba(118, 185, 71, 0.4)' }]}>
                                        <Text style={[styles.autoPromoBadgeText, { color: '#76B947' }]}>PREMIUM FARM DIRECT</Text>
                                    </View>
                                    <Text style={[styles.autoPromoMainText, { fontSize: 26, letterSpacing: -0.5, marginBottom: 4 }]}>Soil-to-Table Experience</Text>
                                    <Text style={[styles.autoPromoSubtitle, { color: '#CCC', opacity: 0.9, marginBottom: 20, fontSize: 13 }]}>Trace your produce back to the roots</Text>
                                    <TouchableOpacity style={[styles.autoPromoOrderBtn, { backgroundColor: '#76B947', paddingHorizontal: 28, height: 44, borderRadius: 22, shadowColor: '#76B947', shadowOpacity: 0.4, shadowRadius: 12 }]}>
                                        <Text style={[styles.autoPromoOrderText, { color: '#064E3B', fontWeight: '900' }]}>EXPLORE THE FARM</Text>
                                        <Ionicons name="sparkles" size={14} color="#064E3B" style={{ marginLeft: 8 }} />
                                    </TouchableOpacity>
                                </LinearGradient>
                            </View>
                        </View>
                    )) : null}
                    <View style={{ width: width, paddingHorizontal: 15 }}>
                        <TouchableOpacity 
                            style={[styles.autoPromoCard, { backgroundColor: '#FF5722' }]} 
                            onPress={() => navigation.navigate('CategoryItemsScreen', { category: { id: 'gifting', name: 'Gifting', banner: require('./assets/gifting_banner.png') } })}
                        >
                            <Image source={require('./assets/gifting_banner.png')} style={styles.autoPromoImage} />
                            <LinearGradient colors={['rgba(0,0,0,0.4)', 'transparent']} style={styles.autoPromoOverlay}>
                                <Text style={styles.autoPromoMainText}>Gifting Special</Text>
                                <View style={styles.autoPromoOrderBtn}><Text style={styles.autoPromoOrderText}>EXPLORE GIFTS</Text></View>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </View>

            {activeSection === 'FOOD' ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.promoCardsContainer}>
                    {[1,2,3,4].map(i => (
                        <View key={i} style={styles.promoCard}>
                            <View style={styles.promoCardBg} />
                            <Image source={i===1?require('./assets/south_indian_food_1772625665746.png'):i===2?require('./assets/north_indian_food_1772625681507.png'):i===3?require('./assets/spicy_chinese_food_1772625699346.png'):require('./assets/sweet_dessert_food_1772625716227.png')} style={styles.promoCardImage} />
                            <Text style={styles.promoCardTitle}>{i===1?'SOUTH INDIAN':i===2?'NORTH INDIAN':i===3?'CHINESE':'DESSERTS'}</Text>
                        </View>
                    ))}
                </ScrollView>
            ) : activeSection === 'GROCERY' ? (
                <View style={styles.allStoresCardContainer}>
                    <TouchableOpacity style={styles.allStoresCard} onPress={() => fetchData()}>
                        <LinearGradient colors={currentTheme.gradient} style={styles.allStoresGradient}>
                            <View style={styles.allStoresInfo}>
                                <Text style={styles.allStoresTitle}>Browse All Grocery Stores</Text>
                            </View>
                            <View style={styles.allStoresIconContainer}><Ionicons name="storefront" size={32} color="#FFF" /></View>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            ) : null}
        </>
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: activeSection === 'FARMDIRECT' ? '#FDFCF0' : currentTheme.primaryLight }]}>
            <StatusBar style={activeSection === 'FARMDIRECT' ? "dark" : "light"} />

            <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView} bounces={false}>

                {activeSection === 'FARMDIRECT' ? (
                    <ImageBackground 
                        source={require('./assets/farm_direct/topo_pattern.png')} 
                        style={styles.headerSection}
                        imageStyle={{ opacity: 0.08, tintColor: '#76B947' }}
                    >
                        <LinearGradient 
                            colors={['rgba(253, 252, 240, 0.4)', 'rgba(253, 252, 240, 0.7)', 'rgba(253, 252, 240, 1)']} 
                            style={{ flex: 1, paddingBottom: 25 }}
                        >
                            {renderHeaderContent()}
                        </LinearGradient>
                    </ImageBackground>
                ) : (
                    <LinearGradient colors={currentTheme.gradient} style={styles.headerSection}>
                        {renderHeaderContent()}
                    </LinearGradient>
                )}

                <View style={styles.bottomSection}>
                    {activeSection === 'FARMDIRECT' ? (
                        <FarmDirectView navigation={navigation} />
                    ) : (
                        <>
                            {activeSection === 'FOOD' ? (
                                <View style={styles.productGrid}>
                                    <TouchableOpacity style={styles.productCard}><Image source={require('./assets/product_thali_1772628271300.png')} style={styles.productImage} /></TouchableOpacity>
                                    <TouchableOpacity style={styles.productCard}><Image source={require('./assets/product_biryani_1772628286747.png')} style={styles.productImage} /></TouchableOpacity>
                                    <TouchableOpacity style={styles.productCard}><Image source={require('./assets/product_sandwich_1772628302252.png')} style={styles.productImage} /></TouchableOpacity>
                                </View>
                            ) : (
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groceryCategoriesScroll}>
                                    {(activeSection === 'FOOD' ? foodCategories : groceryCategories).map((cat) => (
                                        <TouchableOpacity key={cat.id} style={styles.groceryCategoryRectItem} onPress={() => navigation.navigate('CategoryItemsScreen', { category: cat })}>
                                            <Image source={cat.banner} style={styles.groceryCategoryRectImage} />
                                            <LinearGradient colors={['transparent', 'rgba(0,0,0,0.7)']} style={styles.groceryCategoryOverlay}>
                                                <Text style={styles.groceryCategoryRectText}>{cat.name}</Text>
                                            </LinearGradient>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            )}

                            <View style={styles.restaurantsHeader}>
                                <Text style={styles.restaurantsTitle}>{activeSection === 'GROCERY' ? 'Grocery Stores Near You' : 'Popular Restaurants Near You'}</Text>
                            </View>

                            {loadingStores ? (
                                <ActivityIndicator size="small" color={currentTheme.primary} />
                            ) : (
                                stores.map((store) => (
                                    <TouchableOpacity key={store.id} style={styles.liveRestaurantCard} onPress={() => navigation.navigate(activeSection === 'GROCERY' ? 'StoreDetailsScreen' : 'RestaurantMenu', activeSection === 'GROCERY' ? { store } : { restaurant: store })}>
                                        <Image source={{ uri: getSafeUri(store.logo) }} style={styles.liveRestaurantImage} />
                                        <View style={styles.liveRestaurantInfo}>
                                            <Text style={styles.liveRestaurantName}>{store.name}</Text>
                                            <Text style={styles.liveRestaurantDesc}>{store.description}</Text>
                                        </View>
                                    </TouchableOpacity>
                                ))
                            )}
                        </>
                    )}
                </View>

            </ScrollView>

            <View style={styles.bottomTabBar}>
                <TouchableOpacity style={styles.tabItem} onPress={() => setActiveSection('FOOD')}>
                    <Ionicons name="home-outline" size={24} color={activeSection === 'FOOD' ? currentTheme.primary : "#888"} />
                    <Text style={[styles.tabText, activeSection === 'FOOD' && { color: currentTheme.primary, fontWeight: 'bold' }]}>Food</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.tabItem} onPress={() => setActiveSection('GROCERY')}>
                    <Ionicons name="basket-outline" size={24} color={activeSection === 'GROCERY' ? currentTheme.primary : "#888"} />
                    <Text style={[styles.tabText, activeSection === 'GROCERY' && { color: currentTheme.primary, fontWeight: 'bold' }]}>Grocery</Text>
                </TouchableOpacity>
                <View style={styles.tabItem}>
                    <TouchableOpacity style={[styles.centerCartButton, { backgroundColor: currentTheme.primary }]} onPress={() => navigation.navigate('CartScreen')}>
                        <Ionicons name="cart" size={28} color="#FFFFFF" />
                    </TouchableOpacity>
                </View>
                <TouchableOpacity style={styles.tabItem} onPress={() => setActiveSection('FARMDIRECT')}>
                    <FontAwesome5 name="seedling" size={20} color={activeSection === 'FARMDIRECT' ? currentTheme.primary : "#888"} />
                    <Text style={[styles.tabText, activeSection === 'FARMDIRECT' && { color: currentTheme.primary, fontWeight: 'bold' }]}>FarmDirect</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.tabItem} onPress={() => navigation.navigate('ProfileScreen')}>
                    <Ionicons name="person-outline" size={24} color="#888" />
                    <Text style={styles.tabText}>Profile</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    headerSection: {
        paddingTop: Platform.OS === 'android' ? 40 : 10,
        paddingBottom: 20,
        borderBottomLeftRadius: 45,
        borderBottomRightRadius: 45,
    },
    mainTabsContainer: {
        flexDirection: 'row',
        alignSelf: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 22,
        padding: 4,
        marginBottom: 15,
        width: '75%',
    },
    mainTabActive: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        paddingVertical: 6,
        alignItems: 'center',
    },
    mainTabInactive: {
        flex: 1,
        paddingVertical: 6,
        alignItems: 'center',
    },
    mainTabActiveText: {
        fontWeight: 'bold',
        fontSize: 14,
    },
    mainTabInactiveText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 14,
    },
    activeOrdersContainer: {
        paddingHorizontal: 15,
        marginBottom: 15,
    },
    activeOrderCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    activeOrderPagination: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 8,
    },
    activeOrderDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        marginHorizontal: 3,
    },
    activeOrderDotActive: {
        backgroundColor: '#FFFFFF',
        width: 12,
    },
    activeOrderInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    activeOrderIconContainer: {
        width: 44,
        height: 44,
        backgroundColor: '#FFF3E0',
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    activeOrderTextContainer: {
        flex: 1,
    },
    activeOrderTitle: {
        fontSize: 14,
        fontWeight: '900',
        color: '#333',
    },
    activeOrderStatus: {
        fontSize: 12,
        color: '#666',
        marginTop: 2,
    },
    trackButtonPill: {
        paddingVertical: 6,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
    },
    trackButtonText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 12,
        marginRight: 4,
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 15,
        marginBottom: 20,
    },
    locationPill: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        borderRadius: 30,
        padding: 5,
        paddingRight: 15,
        marginRight: 10,
        borderWidth: 1,
        borderColor: 'rgba(118, 185, 71, 0.15)',
        shadowColor: "#2E7D32",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    locationIconBg: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
    },
    locationTextContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    locationTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 2,
    },
    locationTitle: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '900',
        marginRight: 4,
        letterSpacing: 0.5,
    },
    locationSubtitle: {
        color: '#FFFFFF',
        opacity: 0.9,
        fontSize: 11,
        fontWeight: '500',
    },
    profileButton: {
        width: 44,
        height: 44,
        backgroundColor: '#FFFFFF',
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    searchRow: {
        flexDirection: 'row',
        paddingHorizontal: 15,
        marginBottom: 20,
        alignItems: 'center',
    },
    searchBar: {
        flex: 1,
        height: 52,
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        borderRadius: 14,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        marginRight: 10,
        borderWidth: 1,
        borderColor: 'rgba(118, 185, 71, 0.1)',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 3,
    },
    searchInput: {
        flex: 1,
        marginLeft: 10,
        fontSize: 16,
        color: '#333',
    },
    micButton: {
        borderLeftWidth: 1,
        borderLeftColor: '#EEEEEE',
        paddingLeft: 10,
    },
    vegToggle: {
        backgroundColor: '#FFFFFF',
        height: 50,
        borderRadius: 12,
        paddingHorizontal: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    vegText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#555',
        marginBottom: 4,
    },
    vegSwitch: {
        width: 24,
        height: 12,
        backgroundColor: '#EEEEEE',
        borderRadius: 6,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 2,
    },
    vegTrack: {
        flex: 1,
    },
    vegDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#4CAF50',
    },
    autoCarouselContainer: {
        height: 190,
        marginBottom: 20,
    },
    autoPromoCard: {
        width: '100%',
        height: 170,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: '#333',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 6,
    },
    autoPromoImage: {
        width: '100%',
        height: '100%',
        position: 'absolute',
    },
    autoPromoOverlay: {
        flex: 1,
        padding: 20,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    autoPromoMainText: {
        color: '#FFFFFF',
        fontSize: 30,
        fontWeight: '900',
        marginBottom: 8,
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 3
    },
    autoPromoBadge: {
        backgroundColor: 'rgba(255,255,255,0.25)',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 8,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.4)',
    },
    autoPromoBadgeText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 11,
        letterSpacing: 0.5,
    },
    autoPromoOrderBtn: {
        backgroundColor: '#FF5722',
        paddingHorizontal: 18,
        paddingVertical: 8,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
    },
    autoPromoOrderText: {
        color: '#FFFFFF',
        fontWeight: '900',
        fontSize: 12,
    },
    paginationDotsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10,
    },
    paginationDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: 'rgba(255,255,255,0.4)',
        marginHorizontal: 4,
    },
    paginationDotActive: {
        width: 20,
        backgroundColor: '#FFFFFF',
    },
    promoCardsContainer: {
        paddingHorizontal: 15,
        paddingBottom: 30,
        paddingTop: 10,
    },
    promoCard: {
        width: width * 0.26,
        height: width * 0.35,
        marginRight: 15,
        alignItems: 'center',
        justifyContent: 'flex-start',
    },
    promoCardBg: {
        position: 'absolute',
        bottom: 0,
        width: '100%',
        height: '75%',
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 8,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.4)',
    },
    promoCardImage: {
        width: width * 0.22,
        height: width * 0.22,
        borderRadius: (width * 0.22) / 2,
        marginTop: -10,
        marginBottom: 8,
        borderWidth: 3,
        borderColor: '#FFFFFF',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
    },
    promoCardTitle: {
        color: '#424242',
        fontWeight: '900',
        fontSize: 12,
        textAlign: 'center',
        lineHeight: 14,
        paddingHorizontal: 4,
    },

    bottomSection: {
        backgroundColor: '#FFFFFF',
        padding: 15,
        paddingBottom: 80,
    },
    trainPromoContainer: {
        backgroundColor: '#FFD54F',
        borderRadius: 16,
        padding: 15,
        flexDirection: 'row',
        marginBottom: 20,
    },
    trainContent: {
        flex: 1,
    },
    trainTitle: {
        color: '#6200ea',
        fontWeight: '900',
        fontSize: 18,
        marginBottom: 5,
    },
    trainSubtitle: {
        color: '#333',
        fontSize: 13,
        marginBottom: 10,
    },
    enterPnrBtn: {
        backgroundColor: '#8e24aa',
        alignSelf: 'flex-start',
        paddingHorizontal: 15,
        paddingVertical: 6,
        borderRadius: 12,
        marginBottom: 10,
    },
    enterPnrText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 12,
    },
    tncText: {
        fontSize: 8,
        color: '#666',
    },
    trainImageContainer: {
        width: 100,
        justifyContent: 'flex-end',
        alignItems: 'flex-end',
    },
    dummyDeliveryBoy: {
        width: 80,
        height: 80,
        backgroundColor: '#FFcc80',
        borderRadius: 10,
    },
    filterTabsContainer: {
        flexDirection: 'row',
        marginBottom: 15,
    },
    filterTabActive: {
        flex: 1,
        height: 40,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#EEEEEE',
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    filterTabInactive: {
        flex: 1,
        height: 40,
        backgroundColor: '#f5f5f5',
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    filterTabActiveText: {
        color: '#FF5722',
        fontWeight: 'bold',
        fontSize: 13,
    },
    filterTabInactiveText: {
        color: '#555',
        fontWeight: 'bold',
        fontSize: 13,
    },
    productGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    productCard: {
        width: (width - 45) / 3,
        height: 170,
        backgroundColor: '#FFFFFF',
        borderRadius: 18,
        overflow: 'hidden',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 5,
    },
    productImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    heartIcon: {
        position: 'absolute',
        top: 10,
        right: 10,
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: 15,
        padding: 4,
    },
    productDiscountOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: '50%',
        justifyContent: 'flex-end',
        padding: 10,
    },
    productDiscountTextSmall: {
        color: '#FFFFFF',
        fontSize: 9,
        fontWeight: 'bold',
        opacity: 0.9,
        letterSpacing: 0.5,
    },
    productDiscountTextLarge: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '900',
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 3
    },

    bottomTabBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: Platform.OS === 'ios' ? 85 : 65,
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#EEEEEE',
        flexDirection: 'row',
        justifyContent: 'center',
        paddingHorizontal: 5,
        paddingBottom: Platform.OS === 'ios' ? 20 : 0,
    },
    tabItem: {
        width: '20%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    tabIcon: {
        height: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
    tabText: {
        fontSize: 10,
        color: '#888',
        marginTop: 2,
    },
    centerCartButton: {
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: -30,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
        elevation: 8,
        borderWidth: 4,
        borderColor: '#FFFFFF',
    },
    restaurantsHeader: {
        marginTop: 30,
        marginBottom: 15,
        paddingHorizontal: 5,
    },
    restaurantsTitle: {
        fontSize: 18,
        fontWeight: '900',
        color: '#333',
    },
    liveRestaurantCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        marginBottom: 20,
        overflow: 'hidden',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    liveRestaurantImage: {
        width: '100%',
        height: 160,
        backgroundColor: '#EEEEEE',
    },
    liveRestaurantInfo: {
        padding: 15,
    },
    liveRestaurantRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5,
    },
    liveRestaurantName: {
        flex: 1,
        fontSize: 18,
        fontWeight: 'bold',
        color: '#222',
    },
    liveRestaurantRating: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#4CAF50',
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 6,
        marginLeft: 10,
    },
    liveRestaurantRatingText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: 'bold',
        marginLeft: 3,
    },
    liveRestaurantDesc: {
        color: '#666',
        fontSize: 13,
        marginBottom: 8,
    },
    liveRestaurantFooter: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    liveRestaurantDetailsText: {
        color: '#888',
        fontSize: 12,
        fontWeight: '500',
    },
    badge: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: '#FFF',
        borderRadius: 12,
        width: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#FF5722'
    },
    badgeText: {
        color: '#FF5722',
        fontSize: 10,
        fontWeight: 'bold',
    },
    searchInputPlaceholder: {
        flex: 1,
        color: '#888',
        fontSize: 14,
        marginLeft: 10,
    },
    allStoresCardContainer: {
        paddingHorizontal: 15,
        marginBottom: 20,
    },
    allStoresCard: {
        borderRadius: 20,
        overflow: 'hidden',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
    },
    allStoresGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 20,
    },
    allStoresInfo: {
        flex: 1,
    },
    allStoresTitle: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: '900',
    },
    allStoresSubtitle: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 12,
        marginTop: 4,
    },
    allStoresIconContainer: {
        width: 60,
        height: 60,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
    groceryCategoriesScroll: {
        paddingHorizontal: 15,
        paddingBottom: 20,
        paddingTop: 5,
    },
    groceryCategoryRectItem: {
        width: width * 0.28,
        height: 125,
        borderRadius: 15,
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
        elevation: 6,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.15,
        shadowRadius: 5,
        marginRight: 12,
    },
    groceryCategoryRectImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    groceryCategoryOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: '40%',
        justifyContent: 'flex-end',
        padding: 5,
    },
    groceryCategoryRectText: {
        fontSize: 12,
        fontWeight: '900',
        color: '#FFFFFF',
        textAlign: 'center',
        marginBottom: 4,
    },
});
