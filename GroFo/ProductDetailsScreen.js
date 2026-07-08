import React, { useContext, useRef, useState, useEffect } from 'react';
import {
    StyleSheet,
    Text,
    View,
    Image,
    TouchableOpacity,
    Dimensions,
    SafeAreaView,
    ScrollView,
    Animated,
    Platform,
    StatusBar as RNStatusBar
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CartContext } from './CartContext';
import { getLocalImage } from './GroceryData';
import { useSection } from './SectionContext';
import { FontAwesome5 } from '@expo/vector-icons';
import FarmTraceability from './FarmTraceability';

const { width } = Dimensions.get('window');
const IMAGE_HEIGHT = 400;

export default function ProductDetailsScreen({ route, navigation }) {
    const { product: initialProduct, store } = route.params;
    const { cartItems, addToCart, removeFromCart, getCartItemCount } = useContext(CartContext);
    const insets = useSafeAreaInsets();
    const { currentTheme } = useSection();
    const scrollY = useRef(new Animated.Value(0)).current;

    const [currentProduct, setCurrentProduct] = React.useState(initialProduct);
    const [variants, setVariants] = React.useState([]);
    const [loading, setLoading] = React.useState(true);

    // Helper to fix localhost URLs for Android Emulator
    const getSafeUri = (uri) => {
        if (!uri) return null;
        if (Platform.OS === 'android' && uri.includes('localhost')) {
            return uri.replace('localhost', '10.0.2.2');
        }
        return uri;
    };

    React.useEffect(() => {
        fetchProductDetails();
    }, [initialProduct.id]);

    const fetchProductDetails = async () => {
        try {
            const res = await fetch(`http://10.0.2.2:5000/api/grocery/products/${initialProduct.id}`, { method: 'POST' });
            const data = await res.json();
            if (data.success) {
                const fullProduct = data.product;
                setCurrentProduct(fullProduct);
                
                // Collect all related variants (siblings and direct children)
                // New backend uses 'variantProducts' and 'parentProduct'
                let allvariants = [];
                const parent = fullProduct.parent || fullProduct.parentProduct;
                
                // Merge legacy 'variants' and new 'variantProducts' arrays
                const baseVariants = fullProduct.variants ? fullProduct.variants : [];
                const newVariants = fullProduct.variantProducts ? fullProduct.variantProducts : [];
                const variantsList = [...baseVariants, ...newVariants];

                if (parent) {
                    // If this is a child, get all variants of the parent
                    const parentBase = parent.variants ? parent.variants : [];
                    const parentNew = parent.variantProducts ? parent.variantProducts : [];
                    const siblings = [...parentBase, ...parentNew];
                    
                    // Include the parent itself as a variant if it's the base
                    allvariants = [{...parent, variantName: parent.variantName || 'Standard'}, ...siblings];
                } else if (variantsList.length > 0) {
                    // If this is a parent, get its children
                    allvariants = [{...fullProduct, variantName: fullProduct.variantName || 'Standard'}, ...variantsList];
                }
                
                // Remove duplicates by ID and sort by price or name
                const uniqueVariants = Array.from(new Map(allvariants.filter(v => v && v.id).map(v => [v.id, v])).values());
                setVariants(uniqueVariants.sort((a, b) => parseFloat(a.price) - parseFloat(b.price)));
            }
        } catch (error) {
            console.error("Error fetching product details:", error);
        } finally {
            setLoading(false);
        }
    };

    const getItemQuantity = (productId) => {
        const item = cartItems.find(item => item.id === productId);
        return item ? item.quantity : 0;
    };

    const quantity = getItemQuantity(currentProduct.id);

    const renderVegIcon = (isVeg) => {
        const vegColor = (isVeg === undefined || isVeg === true) ? '#4CAF50' : '#F44336';
        return (
            <View style={[styles.vegIndicator, { borderColor: vegColor }]}>
                <View style={[styles.vegCircle, { backgroundColor: vegColor }]} />
            </View>
        );
    };

    const imageOpacity = scrollY.interpolate({
        inputRange: [0, IMAGE_HEIGHT - 100],
        outputRange: [1, 0],
        extrapolate: 'clamp'
    });

    const headerOpacity = scrollY.interpolate({
        inputRange: [IMAGE_HEIGHT - 150, IMAGE_HEIGHT - 100],
        outputRange: [0, 1],
        extrapolate: 'clamp'
    });

    return (
        <View style={styles.container}>
            <StatusBar style="dark" />
            
            {/* Animated Header Background (Sticky) */}
            <Animated.View style={[styles.stickyHeader, { opacity: headerOpacity, paddingTop: insets.top }]}>
                <View style={styles.stickyHeaderContent}>
                    <Text style={styles.stickyTitle} numberOfLines={1}>{currentProduct.name}</Text>
                </View>
            </Animated.View>

            <Animated.ScrollView
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                    { useNativeDriver: true }
                )}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
            >
                {/* Image Section */}
                <View style={styles.imageContainer}>
                    <Animated.Image
                        source={(currentProduct.images && currentProduct.images.length > 0) ? { uri: getSafeUri(currentProduct.images[0]) } : getLocalImage(currentProduct.name, currentProduct.category?.name)}
                        style={[styles.productImage, { opacity: imageOpacity }]}
                    />
                    <LinearGradient
                        colors={['rgba(255,255,255,0.8)', 'transparent', 'rgba(255,255,255,0.9)']}
                        style={StyleSheet.absoluteFillObject}
                    />
                </View>

                {/* Content Section */}
                <View style={styles.contentContainer}>
                    <View style={styles.headerRow}>
                        <View style={{ flex: 1 }}>
                            {renderVegIcon(currentProduct.isVeg ?? currentProduct.is_veg)}
                            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
                                <Text style={[styles.productName, store?.storeCategory === 'FARM' && { color: '#1B5E20' }]}>{currentProduct.name}</Text>
                                {currentProduct.isVerified ? (
                                    <View style={[styles.verifiedBadge, { backgroundColor: store?.storeCategory === 'FARM' ? '#4CAF50' : currentTheme.primary }]}>
                                        <FontAwesome5 name="shopping-basket" size={10} color="#FFF" />
                                        <Text style={styles.verifiedText}>100% VERIFIED</Text>
                                    </View>
                                ) : (
                                    <View style={styles.unverifiedBadge}>
                                        <Text style={styles.unverifiedText}>NOT VERIFIED</Text>
                                    </View>
                                )}
                            </View>
                            <Text style={[styles.categoryName, { color: store?.storeCategory === 'FARM' ? '#2E7D32' : currentTheme.primary }]}>
                                {store?.storeCategory === 'FARM' ? 'DIRECT FROM FARM' : currentProduct.category?.name || 'General'}
                            </Text>
                        </View>
                        <View style={[styles.ratingBadge, store?.storeCategory === 'FARM' && { backgroundColor: '#4CAF50' }]}>
                            <Ionicons name="star" size={16} color="#FFF" />
                            <Text style={styles.ratingText}>{currentProduct.totalRating || '4.0'}</Text>
                        </View>
                    </View>

                    <View style={styles.divider} />

                    {/* Price Section */}
                        <View>
                            <Text style={[styles.sellingPrice, store?.storeCategory === 'FARM' && { color: '#1B5E20' }]}>₹{currentProduct.price}</Text>
                            {currentProduct.mrp && parseFloat(currentProduct.mrp) > parseFloat(currentProduct.price) && (
                                <View style={styles.mrpRow}>
                                    <Text style={styles.mrpLabel}>MRP </Text>
                                    <Text style={styles.mrpPrice}>₹{currentProduct.mrp}</Text>
                                    <View style={[styles.discountBadge, store?.storeCategory === 'FARM' && { backgroundColor: '#F1F8E9' }]}>
                                        <Text style={[styles.discountText, store?.storeCategory === 'FARM' && { color: '#2E7D32' }]}>
                                            {Math.round(((currentProduct.mrp - currentProduct.price) / currentProduct.mrp) * 100)}% OFF
                                        </Text>
                                    </View>
                                </View>
                            )}
                            {store?.storeCategory === 'FARM' && (
                                <Text style={styles.unitPricingText}>
                                    ₹{Math.round(currentProduct.price / (currentProduct.unitQuantity || 1))} / {currentProduct.unit || 'unit'}
                                </Text>
                            )}
                        </View>
                        <View style={[styles.unitBadge, store?.storeCategory === 'FARM' && { backgroundColor: '#F1F8E9' }]}>
                            <Text style={[styles.unitText, store?.storeCategory === 'FARM' && { color: '#2E7D32' }]}>{currentProduct.unitQuantity || '1'} {currentProduct.unit || 'pcs'}</Text>
                        </View>

                    {/* Variant Selector */}
                    {variants.length > 1 && (
                        <View style={styles.variantsSection}>
                            <Text style={styles.sectionTitle}>Available Options</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.variantsScroll}>
                                {variants.map((v) => (
                                    <TouchableOpacity 
                                        key={v.id}
                                        onPress={() => setCurrentProduct(v)}
                                        style={[
                                            styles.variantChip, 
                                            currentProduct.id === v.id && styles.activeVariantChip
                                        ]}
                                    >
                                        {(v.images && v.images.length > 0) && (
                                            <Image 
                                                source={{ uri: getSafeUri(v.images[0]) }} 
                                                style={styles.variantImage} 
                                            />
                                        )}
                                        <View style={styles.variantInfo}>
                                            <Text style={[
                                                styles.variantChipText,
                                                currentProduct.id === v.id && styles.activeVariantChipText
                                            ]}>
                                                {v.variantName || `${v.unitQuantity}${v.unit}`}
                                            </Text>
                                            <Text style={[
                                                styles.variantPriceText,
                                                currentProduct.id === v.id && styles.activeVariantChipText
                                            ]}>
                                                ₹{v.price}
                                            </Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    )}

                    <View style={styles.divider} />

                    {/* Farm Traceability (Conditional) */}
                    {store?.storeCategory === 'FARM' && (
                        <FarmTraceability product={currentProduct} store={store} />
                    )}

                    {/* Description Section */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Product Details</Text>
                        <Text style={styles.description}>
                            {currentProduct.description || "Fresh and high-quality product carefully selected for you. Perfect for your daily needs."}
                        </Text>
                    </View>

                    {/* Features/Info Section */}
                    <View style={styles.infoGrid}>
                        <View style={styles.infoItem}>
                            <View style={[styles.infoIconBox, { backgroundColor: '#E8F5E9' }]}>
                                <MaterialCommunityIcons 
                                    name={store?.storeCategory === 'RESTAURANT' ? "chef-hat" : "leaf"} 
                                    size={20} 
                                    color="#4CAF50" 
                                />
                            </View>
                            <Text style={styles.infoLabel}>
                                {store?.storeCategory === 'RESTAURANT' ? 'Freshly Prepared' : 'Freshly Picked'}
                            </Text>
                        </View>
                        <View style={styles.infoItem}>
                            <View style={[styles.infoIconBox, { backgroundColor: '#E3F2FD' }]}>
                                <MaterialCommunityIcons name="truck-delivery-outline" size={20} color="#2196F3" />
                            </View>
                            <Text style={styles.infoLabel}>Fast Delivery</Text>
                        </View>
                        <View style={styles.infoItem}>
                            <View style={[styles.infoIconBox, { backgroundColor: '#FFF3E0' }]}>
                                <MaterialCommunityIcons name="shield-check-outline" size={20} color="#FF9800" />
                            </View>
                            <Text style={styles.infoLabel}>Quality Assured</Text>
                        </View>
                    </View>

                    <View style={{ height: 120 }} />
                </View>
            </Animated.ScrollView>

            {/* Top Bar Actions (Floating) */}
            <View style={[styles.topActions, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.roundBtn}>
                    <Ionicons name="chevron-back" size={24} color="#000" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => navigation.navigate('CartScreen')} style={styles.roundBtn}>
                    <Ionicons name="cart-outline" size={24} color="#000" />
                </TouchableOpacity>
            </View>

            {/* Bottom Action Bar */}
            <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 15 }]}>
                {quantity > 0 ? (
                    <View style={[styles.quantityContainer, store?.storeCategory === 'FARM' && { backgroundColor: '#2E7D32' }]}>
                        <TouchableOpacity 
                            style={styles.qtyActionBtn} 
                            onPress={() => removeFromCart(currentProduct.id)}
                        >
                            <Ionicons name="remove" size={24} color="#FFF" />
                        </TouchableOpacity>
                        <Text style={styles.quantityText}>{quantity}</Text>
                        <TouchableOpacity 
                            style={styles.qtyActionBtn} 
                            onPress={() => addToCart(currentProduct, store)}
                        >
                            <Ionicons name="add" size={24} color="#FFF" />
                        </TouchableOpacity>
                    </View>
                ) : (
                    <TouchableOpacity 
                        style={[styles.addToCartBtn, store?.storeCategory === 'FARM' && { backgroundColor: '#2E7D32', shadowColor: '#2E7D32' }]}
                        onPress={() => addToCart(currentProduct, store)}
                    >
                        <Text style={styles.addToCartText}>Add to Basket</Text>
                        <Ionicons name="basket-outline" size={20} color="#FFF" style={{ marginLeft: 10 }} />
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF',
    },
    stickyHeader: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        backgroundColor: '#FFF',
        zIndex: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    stickyHeaderContent: {
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 70,
    },
    stickyTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1a1a1a',
    },
    topActions: {
        position: 'absolute',
        top: 0,
        left: 20,
        right: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        zIndex: 20,
    },
    roundBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    imageContainer: {
        height: IMAGE_HEIGHT,
        width: '100%',
        backgroundColor: '#F9F9F9',
    },
    productImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'contain',
    },
    contentContainer: {
        flex: 1,
        backgroundColor: '#FFF',
        marginTop: -30,
        borderTopLeftRadius: 35,
        borderTopRightRadius: 35,
        padding: 25,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.05,
        shadowRadius: 15,
        elevation: 5,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    vegIndicator: {
        width: 16,
        height: 16,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        borderRadius: 2,
    },
    vegCircle: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    productName: {
        fontSize: 26,
        fontWeight: '900',
        color: '#1a1a1a',
        marginBottom: 6,
    },
    categoryName: {
        fontSize: 14,
        color: '#FF5722',
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    ratingBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#4CAF50',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    ratingText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '900',
        marginLeft: 4,
    },
    divider: {
        height: 1,
        backgroundColor: '#F0F0F0',
        marginVertical: 20,
    },
    priceContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    sellingPrice: {
        fontSize: 32,
        fontWeight: '900',
        color: '#1a1a1a',
    },
    mrpRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    mrpLabel: {
        fontSize: 14,
        color: '#999',
        fontWeight: '600',
    },
    mrpPrice: {
        fontSize: 16,
        color: '#999',
        textDecorationLine: 'line-through',
        fontWeight: '600',
    },
    discountBadge: {
        backgroundColor: '#E8F5E9',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
        marginLeft: 10,
    },
    discountText: {
        fontSize: 11,
        color: '#4CAF50',
        fontWeight: '800',
    },
    unitBadge: {
        backgroundColor: '#F5F5F5',
        paddingHorizontal: 15,
        paddingVertical: 8,
        borderRadius: 12,
    },
    unitText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '700',
    },
    variantsSection: {
        marginTop: 10,
    },
    variantsScroll: {
        gap: 12,
        paddingVertical: 10,
    },
    variantChip: {
        backgroundColor: '#F5F5F5',
        paddingHorizontal: 10,
        paddingVertical: 10,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#EEE',
        minWidth: 120,
        flexDirection: 'row',
        alignItems: 'center',
    },
    activeVariantChip: {
        backgroundColor: '#FFF3E0',
        borderColor: '#FF5722',
    },
    variantImage: {
        width: 40,
        height: 40,
        borderRadius: 10,
        marginRight: 10,
        backgroundColor: '#FFF',
    },
    variantInfo: {
        flex: 1,
    },
    variantChipText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1a1a1a',
        marginBottom: 2,
    },
    activeVariantChipText: {
        color: '#FF5722',
    },
    variantPriceText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#666',
    },
    section: {
        marginBottom: 25,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1a1a1a',
        marginBottom: 12,
    },
    description: {
        fontSize: 15,
        color: '#555',
        lineHeight: 24,
    },
    infoGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    infoItem: {
        alignItems: 'center',
        flex: 1,
    },
    infoIconBox: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    infoLabel: {
        fontSize: 11,
        color: '#777',
        fontWeight: '700',
        textAlign: 'center',
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#FFF',
        paddingHorizontal: 25,
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: '#F0F0F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -5 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 10,
    },
    addToCartBtn: {
        backgroundColor: '#FF5722',
        height: 60,
        borderRadius: 18,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 5,
        shadowColor: '#FF5722',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    addToCartText: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: '900',
    },
    quantityContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FF5722',
        height: 60,
        borderRadius: 18,
        paddingHorizontal: 15,
    },
    qtyActionBtn: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
    },
    quantityText: {
        color: '#FFF',
        fontSize: 22,
        fontWeight: '900',
    },
    verifiedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        marginLeft: 10,
        marginBottom: 6,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    verifiedText: {
        color: '#FFF',
        fontSize: 9,
        fontWeight: '900',
        marginLeft: 4,
    },
    unverifiedBadge: {
        backgroundColor: '#F5F5F5',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        marginLeft: 10,
        marginBottom: 6,
        borderWidth: 1,
        borderColor: '#EEE',
    },
    unverifiedText: {
        color: '#999',
        fontSize: 9,
        fontWeight: '900',
    },
    unitPricingText: {
        fontSize: 12,
        color: '#2E7D32',
        fontWeight: '700',
        marginTop: 4,
        fontStyle: 'italic'
    }
});
