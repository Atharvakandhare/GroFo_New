import React, { useRef, useState, useContext } from 'react';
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
    TouchableWithoutFeedback
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { CartContext } from './CartContext';

const { width } = Dimensions.get('window');

export default function RestaurantMenu({ navigation, route }) {
    const { restaurant } = route.params;
    const { cartItems, addToCart, removeFromCart, getCartItemCount } = useContext(CartContext);

    // Helper to fix localhost URLs for Android Emulator
    const getSafeUri = (uri) => {
        if (!uri) return null;
        if (Platform.OS === 'android' && uri.includes('localhost')) {
            return uri.replace('localhost', '10.0.2.2');
        }
        return uri;
    };
    
    const [loading, setLoading] = useState(true);
    const [dishes, setDishes] = useState([]);
    const [categories, setCategories] = useState([]);
    const [activeCategory, setActiveCategory] = useState(null);

    const getItemQuantity = (dishId) => {
        const item = cartItems.find(item => item.id === dishId);
        return item ? item.quantity : 0;
    };

    // Fetch products from backend
    React.useEffect(() => {
        const fetchProducts = async () => {
            try {
                const res = await fetch(`http://10.0.2.2:5000/api/grocery/products/store/${restaurant.id}`, { method: 'POST' });
                const data = await res.json();
                if (data.success) {
                    setDishes(data.products);
                    
                    // Extract unique categories from products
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
    }, [restaurant.id]);

    // Group dishes by category to make rendering easy
    const dishesByCategory = {};
    dishes.forEach(dish => {
        const catId = dish.categoryId || 'uncategorized';
        if (!dishesByCategory[catId]) {
            dishesByCategory[catId] = [];
        }
        dishesByCategory[catId].push(dish);
    });

    // Track vertical positions of each category section for tap-to-scroll
    const [categoryLayouts, setCategoryLayouts] = useState({});
    const mainScrollRef = useRef(null);
    const [selectedDish, setSelectedDish] = useState(null);
    
    // Modern Capsule State
    const [lastAddedItem, setLastAddedItem] = useState(null);
    const capsuleScale = useRef(new Animated.Value(1)).current;

    const handleAddToCart = (dish) => {
        addToCart(dish, restaurant);
        setLastAddedItem(dish);
        
        // Trigger "pop" animation
        Animated.sequence([
            Animated.spring(capsuleScale, {
                toValue: 1.05,
                useNativeDriver: true,
                speed: 50,
            }),
            Animated.spring(capsuleScale, {
                toValue: 1,
                useNativeDriver: true,
                friction: 3,
            })
        ]).start();
    };

    // Scroll animated value for the sticky header effect
    const scrollY = useRef(new Animated.Value(0)).current;

    const HEADER_EXPANDED_HEIGHT = 250;
    const HEADER_COLLAPSED_HEIGHT = Platform.OS === 'ios' ? 90 : 70;

    const headerHeight = scrollY.interpolate({
        inputRange: [0, HEADER_EXPANDED_HEIGHT - HEADER_COLLAPSED_HEIGHT],
        outputRange: [HEADER_EXPANDED_HEIGHT, HEADER_COLLAPSED_HEIGHT],
        extrapolate: 'clamp'
    });

    const headerTitleOpacity = scrollY.interpolate({
        inputRange: [0, HEADER_EXPANDED_HEIGHT - HEADER_COLLAPSED_HEIGHT - 20, HEADER_EXPANDED_HEIGHT - HEADER_COLLAPSED_HEIGHT],
        outputRange: [0, 0, 1],
        extrapolate: 'clamp'
    });

    const renderVegIcon = (isVeg) => {
        const vegColor = (isVeg === undefined || isVeg === true) ? '#4CAF50' : '#F44336';
        return (
            <View style={[styles.vegIconBox, { borderColor: vegColor }]}>
                <View style={[styles.vegIconDot, { backgroundColor: vegColor }]} />
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />

            {/* ANIMATED HEADER */}
            <Animated.View style={[styles.header, { height: headerHeight }]}>
                <Image
                    source={{ uri: getSafeUri(restaurant.bannerImage || restaurant.logo) }}
                    style={styles.headerBackgroundImage}
                />
                <View style={styles.headerOverlay} />

                {/* Top Bar Navigation */}
                <SafeAreaView style={styles.headerTopBar}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                    >
                        <Ionicons name="arrow-back" size={24} color="#FFF" />
                    </TouchableOpacity>

                    {/* Fades in when scrolling up */}
                    <Animated.Text style={[styles.headerTopTitle, { opacity: headerTitleOpacity }]} numberOfLines={1}>
                        {restaurant.name}
                    </Animated.Text>

                    <TouchableOpacity style={styles.searchButton}>
                        <Ionicons name="search" size={24} color="#FFF" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.cartHeaderButton}
                        onPress={() => navigation.navigate('CartScreen')}
                    >
                        <Ionicons name="cart" size={24} color="#FFF" />
                        {getCartItemCount() > 0 && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{getCartItemCount()}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </SafeAreaView>

                {/* Main Expanded Content (Fades out on scroll) */}
                <Animated.View
                    style={[
                        styles.headerExpandedContent,
                        {
                            opacity: scrollY.interpolate({
                                inputRange: [0, HEADER_EXPANDED_HEIGHT - HEADER_COLLAPSED_HEIGHT],
                                outputRange: [1, 0],
                                extrapolate: 'clamp'
                            })
                        }
                    ]}
                >
                    <Text style={styles.restaurantName}>{restaurant.name}</Text>
                    <Text style={styles.restaurantCuisine}>{restaurant.cuisine_types?.join(', ')}</Text>

                    <View style={styles.restaurantMetaRow}>
                        <View style={styles.ratingBadge}>
                            <Ionicons name="star" size={14} color="#FFF" />
                            <Text style={styles.ratingText}>{restaurant.rating}</Text>
                        </View>
                        <Text style={styles.metaDot}>•</Text>
                        <Text style={styles.metaText}>{restaurant.delivery_radius_km} km</Text>
                        <Text style={styles.metaDot}>•</Text>
                        <Text style={styles.metaText}>35-40 mins</Text>
                    </View>
                </Animated.View>
            </Animated.View>

            {/* SCROLLABLE MENU CONTENT */}
            <ScrollView
                ref={mainScrollRef}
                contentContainerStyle={{ paddingTop: HEADER_EXPANDED_HEIGHT }}
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                    { useNativeDriver: false }
                )}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
            >
                {/* CATEGORY TABS (Sticky behavior can be added later) */}
                {loading ? (
                    <View style={{ padding: 50, alignItems: 'center' }}>
                        <Text style={{ color: '#888' }}>Loading menu items...</Text>
                    </View>
                ) : (
                    <>
                    <View style={styles.categoryTabsWrapper}>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.categoryTabsContainer}
                        >
                            {categories.map((category) => (
                                <TouchableOpacity
                                    key={category.id}
                                    style={[
                                        styles.categoryTab,
                                        activeCategory === category.id && styles.categoryTabActive
                                    ]}
                                    onPress={() => {
                                        setActiveCategory(category.id);
                                        if (mainScrollRef.current && categoryLayouts[category.id] !== undefined) {
                                            mainScrollRef.current.scrollTo({
                                                y: categoryLayouts[category.id] - 20, // 20px padding
                                                animated: true
                                            });
                                        }
                                    }}
                                >
                                    <Text style={[
                                        styles.categoryTabText,
                                        activeCategory === category.id && styles.categoryTabTextActive
                                    ]}>
                                        {category.name}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>

                    {/* DISHES LIST */}
                    <View style={styles.dishesContainer}>
                        {categories.map(category => {
                            const menuItems = dishesByCategory[category.id] || [];
                            if (menuItems.length === 0) return null;

                            return (
                                <View
                                    key={`cat-${category.id}`}
                                    style={styles.categorySection}
                                    onLayout={(event) => {
                                        const layout = event.nativeEvent.layout;
                                        setCategoryLayouts(prev => ({
                                            ...prev,
                                            [category.id]: layout.y
                                        }));
                                    }}
                                >
                                    <Text style={styles.categoryHeaderTitle}>{category.name}</Text>

                                    {menuItems.map((dish, index) => (
                                        <View key={dish.id}>
                                            <TouchableOpacity
                                                activeOpacity={0.7}
                                                style={styles.dishCard}
                                                onPress={() => navigation.navigate('ProductDetailsScreen', { product: dish, store: restaurant })}
                                            >
                                                <View style={styles.dishInfo}>
                                                    {renderVegIcon(dish.isVeg ?? dish.is_veg)}
                                                    <Text style={styles.dishName}>{dish.name}</Text>
                                                    <View style={styles.priceRowList}>
                                                        <Text style={styles.dishPrice}>₹{dish.price}</Text>
                                                        {dish.mrp && parseFloat(dish.mrp) > parseFloat(dish.price) && (
                                                            <Text style={styles.dishMrp}>₹{dish.mrp}</Text>
                                                        )}
                                                    </View>
                                                    <Text style={styles.dishDescription} numberOfLines={2}>
                                                        {dish.description}
                                                    </Text>
                                                </View>

                                                <View style={styles.dishImageContainer}>
                                                    {dish.images && dish.images.length > 0 ? (
                                                        <Image source={{ uri: getSafeUri(dish.images[0]) }} style={styles.dishImage} />
                                                    ) : (
                                                        <View style={[styles.dishImage, styles.dishImagePlaceholder]} />
                                                    )}

                                                    {getItemQuantity(dish.id) > 0 ? (
                                                        <View style={styles.quantityContainer}>
                                                            <TouchableOpacity 
                                                                style={styles.qtyBtn} 
                                                                onPress={() => removeFromCart(dish.id)}
                                                                activeOpacity={0.7}
                                                            >
                                                                <Ionicons name="remove" size={20} color="#4CAF50" />
                                                            </TouchableOpacity>
                                                            <Text style={styles.qtyText}>{getItemQuantity(dish.id)}</Text>
                                                            <TouchableOpacity 
                                                                style={styles.qtyBtn} 
                                                                onPress={() => handleAddToCart(dish)}
                                                                activeOpacity={0.7}
                                                            >
                                                                <Ionicons name="add" size={20} color="#4CAF50" />
                                                            </TouchableOpacity>
                                                        </View>
                                                    ) : (
                                                        <TouchableOpacity
                                                            style={styles.addButton}
                                                            activeOpacity={0.8}
                                                            onPress={() => handleAddToCart(dish)}
                                                        >
                                                            <Text style={styles.addButtonText}>ADD</Text>
                                                            <Text style={styles.addPlus}>+</Text>
                                                        </TouchableOpacity>
                                                    )}
                                                </View>
                                            </TouchableOpacity>

                                            {/* Separator Line */}
                                            {index < menuItems.length - 1 && <View style={styles.separator} />}
                                        </View>
                                    ))}
                                </View>
                            );
                        })}
                    </View>
                    </>
                )}

                {/* Bottom padding for safety */}
                <View style={{ height: 100 }} />

            </ScrollView>

            {/* QUICK VIEW MODAL */}
            <Modal
                visible={selectedDish !== null}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setSelectedDish(null)}
            >
                <TouchableOpacity
                    style={styles.modalBackdrop}
                    activeOpacity={1}
                    onPress={() => setSelectedDish(null)}
                >
                    <TouchableWithoutFeedback>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHandle} />

                            {selectedDish?.images && selectedDish.images.length > 0 && (
                                <Image source={{ uri: getSafeUri(selectedDish.images[0]) }} style={styles.modalImage} />
                            )}

                            <View style={styles.modalBody}>
                                {renderVegIcon(selectedDish?.isVeg ?? selectedDish?.is_veg)}
                                <Text style={styles.modalDishName}>{selectedDish?.name}</Text>
                                <Text style={styles.modalDishPrice}>₹{selectedDish?.price}</Text>

                                <View style={styles.servingDetailsRow}>
                                    <Ionicons name="time-outline" size={16} color="#666" />
                                    <Text style={styles.servingDetailsText}>
                                        Prep: {selectedDish?.preparation_time_mins || 15} mins
                                    </Text>
                                    <Text style={{ color: '#CCC', marginHorizontal: 8 }}>|</Text>
                                    <Ionicons name="restaurant-outline" size={16} color="#666" />
                                    <Text style={styles.servingDetailsText}>
                                        Serves 1-2
                                    </Text>
                                </View>

                                <Text style={styles.modalDescriptionTitle}>Details</Text>
                                <Text style={styles.modalDishDescription}>
                                    {selectedDish?.description || 'No description available for this delicious item.'}
                                </Text>
                            </View>

                            <View style={styles.modalFooter}>
                                {getItemQuantity(selectedDish?.id) > 0 ? (
                                    <View style={[styles.quantityContainer, { width: '100%', paddingVertical: 12, marginBottom: 0 }]}>
                                        <TouchableOpacity 
                                            style={styles.qtyBtn} 
                                            onPress={() => removeFromCart(selectedDish.id)}
                                            activeOpacity={0.7}
                                        >
                                            <Ionicons name="remove" size={24} color="#4CAF50" />
                                        </TouchableOpacity>
                                        <Text style={[styles.qtyText, { fontSize: 20 }]}>{getItemQuantity(selectedDish.id)}</Text>
                                        <TouchableOpacity 
                                            style={styles.qtyBtn} 
                                            onPress={() => handleAddToCart(selectedDish)}
                                            activeOpacity={0.7}
                                        >
                                            <Ionicons name="add" size={24} color="#4CAF50" />
                                        </TouchableOpacity>
                                    </View>
                                ) : (
                                    <TouchableOpacity
                                        style={styles.modalAddButton}
                                        activeOpacity={0.8}
                                        onPress={() => {
                                            handleAddToCart(selectedDish);
                                            setSelectedDish(null);
                                        }}
                                    >
                                        <Text style={styles.modalAddText}>Add to Cart - ₹{selectedDish?.price}</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </TouchableOpacity>
            </Modal>

            {/* FLOATING CART CAPSULE (MODERN VERSION) */}
            {getCartItemCount() > 0 && (
                <Animated.View 
                    style={[
                        styles.floatingCartContainer,
                        { transform: [{ scale: capsuleScale }] }
                    ]}
                >
                    <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => navigation.navigate('CartScreen')}
                    >
                        <LinearGradient
                            colors={['#1F1F1F', '#2C2C2C']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.cartCapsulePremium}
                        >
                            <View style={styles.capsuleLeft}>
                                <View style={styles.premiumCountBadge}>
                                    <View style={styles.innerBadge}>
                                        <Text style={styles.premiumCountText}>{getCartItemCount()}</Text>
                                    </View>
                                </View>
                                <View style={styles.capsuleTextWrapper}>
                                    <Text style={styles.lastAddedLabel}>
                                        {lastAddedItem ? `Added ${lastAddedItem.name}` : `${getCartItemCount()} items added`}
                                    </Text>
                                    <Text style={styles.viewCartSubtext}>Tap to customize & checkout</Text>
                                </View>
                            </View>
                            
                            <View style={styles.capsuleRight}>
                                <View style={styles.dividerPipe} />
                                <View style={styles.actionSection}>
                                    <Text style={styles.viewCartActionText}>VIEW CART</Text>
                                    <MaterialCommunityIcons name="shopping-outline" size={20} color="#FF5722" />
                                </View>
                            </View>
                        </LinearGradient>
                    </TouchableOpacity>
                </Animated.View>
            )}

        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FA',
    },
    header: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10,
        backgroundColor: '#FFF',
        overflow: 'hidden',
    },
    headerBackgroundImage: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    headerOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    headerTopBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingTop: Platform.OS === 'android' ? 40 : 10,
        paddingBottom: 10,
    },
    backButton: {
        padding: 5,
    },
    searchButton: {
        padding: 5,
        marginRight: 10,
    },
    cartHeaderButton: {
        padding: 5,
        marginRight: 5,
    },
    badge: {
        position: 'absolute',
        top: -2,
        right: -4,
        backgroundColor: '#FFEBEE',
        borderRadius: 10,
        width: 18,
        height: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    badgeText: {
        color: '#F44336',
        fontSize: 10,
        fontWeight: 'bold',
    },
    headerTopTitle: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: 'bold',
        flex: 1,
        textAlign: 'center',
        marginHorizontal: 10,
    },
    headerExpandedContent: {
        position: 'absolute',
        bottom: 25,
        left: 20,
        right: 20,
    },
    restaurantName: {
        color: '#FFFFFF',
        fontSize: 28,
        fontWeight: '900',
        marginBottom: 5,
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    restaurantCuisine: {
        color: '#EEEEEE',
        fontSize: 14,
        marginBottom: 10,
    },
    restaurantMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ratingBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#4CAF50',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    ratingText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 13,
        marginLeft: 4,
    },
    metaDot: {
        color: '#FFF',
        marginHorizontal: 8,
        fontSize: 14,
    },
    metaText: {
        color: '#FFF',
        fontSize: 13,
        fontWeight: '600',
    },
    categoryTabsWrapper: {
        backgroundColor: '#FFFFFF',
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#EEEEEE',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 2,
    },
    categoryTabsContainer: {
        paddingHorizontal: 15,
    },
    categoryTab: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 20,
        marginRight: 10,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        backgroundColor: '#FFFFFF',
    },
    categoryTabActive: {
        borderColor: '#FF5722',
        backgroundColor: '#FFF3E0',
    },
    categoryTabText: {
        color: '#666',
        fontWeight: '600',
        fontSize: 14,
    },
    categoryTabTextActive: {
        color: '#FF5722',
        fontWeight: 'bold',
    },
    dishesContainer: {
        paddingHorizontal: 15,
        paddingTop: 10,
    },
    categorySection: {
        marginTop: 20,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 15,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    categoryHeaderTitle: {
        fontSize: 18,
        fontWeight: '900',
        color: '#222',
        marginBottom: 15,
    },
    dishCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 15,
    },
    dishInfo: {
        flex: 1,
        paddingRight: 15,
    },
    vegIconBox: {
        width: 14,
        height: 14,
        borderWidth: 1.5,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 6,
        borderRadius: 2,
    },
    vegIconDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    dishName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 4,
    },
    priceRowList: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    dishPrice: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1a1a1a',
    },
    dishMrp: {
        fontSize: 12,
        color: '#999',
        textDecorationLine: 'line-through',
        marginLeft: 8,
        fontWeight: '600',
    },
    dishDescription: {
        fontSize: 13,
        color: '#888',
        lineHeight: 18,
    },
    dishImageContainer: {
        width: 120,
        height: 120,
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    dishImage: {
        width: 120,
        height: 120,
        borderRadius: 12,
        position: 'absolute',
        top: 0,
    },
    dishImagePlaceholder: {
        backgroundColor: '#EEEEEE',
    },
    addButton: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E0E0E0',
        borderRadius: 8,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        paddingHorizontal: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
        marginBottom: -10, // Pull it slightly down over the image border
    },
    addButtonText: {
        color: '#4CAF50',
        fontWeight: '900',
        fontSize: 15,
    },
    addPlus: {
        color: '#4CAF50',
        fontWeight: '900',
        fontSize: 15,
        marginLeft: 4,
        position: 'absolute',
        right: 8,
        top: 8,
    },
    quantityContainer: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#4CAF50',
        borderRadius: 8,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 6,
        paddingHorizontal: 10,
        width: 100,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
        marginBottom: -10, // Pull it slightly down over the image border
    },
    qtyBtn: {
        width: 30,
        height: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
    qtyText: {
        color: '#4CAF50',
        fontWeight: '900',
        fontSize: 16,
        textAlign: 'center',
        minWidth: 20,
    },
    separator: {
        height: 1,
        backgroundColor: '#F0F0F0',
        width: '100%',
    },
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        minHeight: '50%',
        maxHeight: '90%',
    },
    modalHandle: {
        width: 40,
        height: 5,
        backgroundColor: '#E0E0E0',
        borderRadius: 3,
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 8,
    },
    modalImage: {
        width: '100%',
        height: 200,
        resizeMode: 'cover',
    },
    modalBody: {
        padding: 20,
    },
    modalDishName: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#222',
        marginBottom: 4,
    },
    modalDishPrice: {
        fontSize: 18,
        fontWeight: '700',
        color: '#FF5722',
        marginBottom: 15,
    },
    servingDetailsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9F9F9',
        padding: 10,
        borderRadius: 8,
        marginBottom: 20,
    },
    servingDetailsText: {
        fontSize: 13,
        color: '#555',
        marginLeft: 4,
        fontWeight: '500',
    },
    modalDescriptionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 8,
    },
    modalDishDescription: {
        fontSize: 14,
        color: '#666',
        lineHeight: 22,
    },
    modalFooter: {
        padding: 20,
        paddingBottom: Platform.OS === 'ios' ? 35 : 20,
        borderTopWidth: 1,
        borderTopColor: '#EEEEEE',
        backgroundColor: '#FFF',
    },
    modalAddButton: {
        backgroundColor: '#FF5722',
        paddingVertical: 15,
        borderRadius: 12,
        alignItems: 'center',
    },
    modalAddText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    modalAddText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    floatingCartContainer: {
        position: 'absolute',
        bottom: Platform.OS === 'ios' ? 40 : 25,
        left: 20,
        right: 20,
        zIndex: 100,
    },
    cartCapsulePremium: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 10,
    },
    capsuleLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    premiumCountBadge: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: 2,
        marginRight: 12,
    },
    innerBadge: {
        flex: 1,
        borderRadius: 8,
        backgroundColor: '#FF5722',
        justifyContent: 'center',
        alignItems: 'center',
    },
    premiumCountText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '900',
    },
    capsuleTextWrapper: {
        flex: 1,
    },
    lastAddedLabel: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: 'bold',
    },
    viewCartSubtext: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 11,
        fontWeight: '500',
        marginTop: 1,
    },
    capsuleRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dividerPipe: {
        width: 1,
        height: 24,
        backgroundColor: 'rgba(255,255,255,0.15)',
        marginHorizontal: 12,
    },
    actionSection: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    viewCartActionText: {
        color: '#FF5722',
        fontSize: 12,
        fontWeight: '900',
        marginRight: 6,
        letterSpacing: 0.5,
    }
});
