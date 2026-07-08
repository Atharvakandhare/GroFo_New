import React, { useState, useEffect, useRef } from 'react';
import {
    StyleSheet,
    Text,
    View,
    TextInput,
    TouchableOpacity,
    FlatList,
    Image,
    ActivityIndicator,
    SafeAreaView,
    Platform,
    Animated,
    Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

const API_URL = 'http://10.0.2.2:5000';
const SCREEN_WIDTH = Dimensions.get('window').width;

// Trending dishes list - duplicated so the scroll loops seamlessly
const TRENDING_DISHES = [
    '🔥 Chicken Biryani', '🍕 Pepperoni Pizza', '🍔 Smash Burger',
    '🥟 Chicken Momos', '🥞 Masala Dosa', '🧇 Nutella Waffle',
    '🍜 Hakka Noodles', '🍛 Dal Makhani', '🍰 Lava Cake',
    '🥗 Pad Thai', '🍦 Gulab Jamun', '🍝 Chicken Alfredo',
];

export default function SearchScreen({ navigation }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);

    // Helper to fix localhost URLs for Android Emulator
    const getSafeUri = (uri) => {
        if (!uri) return null;
        if (Platform.OS === 'android' && uri.includes('localhost')) {
            return uri.replace('localhost', '10.0.2.2');
        }
        return uri;
    };

    // ─── Trending Ticker Animation ────────────────────────────────────────────
    const scrollX = useRef(new Animated.Value(0)).current;
    const ITEM_WIDTH = 160; // approximate width per trending item
    const TOTAL_WIDTH = TRENDING_DISHES.length * ITEM_WIDTH;

    useEffect(() => {
        const startScroll = () => {
            scrollX.setValue(0);
            Animated.timing(scrollX, {
                toValue: -TOTAL_WIDTH,
                duration: TRENDING_DISHES.length * 2200, // 2.2s per item
                useNativeDriver: true,
            }).start(({ finished }) => {
                if (finished) startScroll(); // loop
            });
        };
        startScroll();
        return () => scrollX.stopAnimation();
    }, []);

    // ─────────────────────────────────────────────────────────────────────────

    // Popular dish items with local images
    const popularDishes = [
        { label: 'Biryani', image: require('./assets/dish_biryani.png') },
        { label: 'Pizza', image: require('./assets/dish_pizza.png') },
        { label: 'Burger', image: require('./assets/dish_burger.png') },
        { label: 'Momos', image: require('./assets/dish_momos.png') },
        { label: 'Dosa', image: require('./assets/dish_dosa.png') },
        { label: 'Waffle', image: require('./assets/dish_waffle.png') },
    ];

    useEffect(() => {
        // Debounce search - wait 400ms after user stops typing
        if (query.trim().length < 2) {
            setResults([]);
            setSearched(false);
            return;
        }

        const timer = setTimeout(() => {
            doSearch(query.trim());
        }, 400);

        return () => clearTimeout(timer);
    }, [query]);

    const doSearch = async (q) => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/api/search?q=${encodeURIComponent(q)}`);
            const data = await res.json();
            setResults(res.ok ? data : []);
        } catch (e) {
            console.error('Search error:', e);
            setResults([]);
        } finally {
            setLoading(false);
            setSearched(true);
        }
    };

    const renderVegIcon = (isVeg) => (
        <View style={[styles.vegBadge, { borderColor: isVeg ? '#4CAF50' : '#F44336' }]}>
            <View style={[styles.vegDot, { backgroundColor: isVeg ? '#4CAF50' : '#F44336' }]} />
        </View>
    );

    const renderResult = ({ item: restaurant }) => (
        <TouchableOpacity
            style={styles.restaurantCard}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('RestaurantMenu', { restaurant })}
        >
            {/* Card Image */}
            <Image
                source={{ uri: getSafeUri(restaurant.cover_image_url) }}
                style={styles.cardImage}
            />

            {/* Card Body */}
            <View style={styles.cardBody}>
                <Text style={styles.restaurantName}>{restaurant.name}</Text>
                <Text style={styles.cuisineText}>{restaurant.cuisine_types?.join(', ')}</Text>

                <View style={styles.ratingRow}>
                    <Ionicons name="star" size={12} color="#4CAF50" />
                    <Text style={styles.ratingText}>{restaurant.rating}</Text>
                    <Text style={styles.dot}>•</Text>
                    <Text style={styles.timeText}>30-40 mins</Text>
                </View>

                {/* Matching Dishes */}
                {restaurant.matchingDishes && restaurant.matchingDishes.length > 0 && (
                    <View style={styles.matchingDishesBox}>
                        <Text style={styles.matchingLabel}>
                            🍽️ Dishes matching "{query}":
                        </Text>
                        {restaurant.matchingDishes.slice(0, 3).map(dish => (
                            <TouchableOpacity 
                                key={dish.id} 
                                style={styles.dishRow}
                                onPress={() => navigation.navigate('ProductDetailsScreen', { product: dish, store: restaurant })}
                            >
                                {renderVegIcon(dish.is_veg)}
                                <Text style={styles.dishName}>{dish.name}</Text>
                                <View style={styles.priceRowList}>
                                    <Text style={styles.dishPrice}>₹{dish.price}</Text>
                                    {dish.mrp && parseFloat(dish.mrp) > parseFloat(dish.price) && (
                                        <Text style={styles.dishMrp}>₹{dish.mrp}</Text>
                                    )}
                                </View>
                            </TouchableOpacity>
                        ))}
                        {restaurant.matchingDishes.length > 3 && (
                            <Text style={styles.moreText}>+{restaurant.matchingDishes.length - 3} more...</Text>
                        )}
                    </View>
                )}
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar style="dark" />

            {/* HEADER */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>

                <View style={styles.searchBar}>
                    <Ionicons name="search" size={18} color="#999" style={{ marginRight: 8 }} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search restaurants or dishes..."
                        placeholderTextColor="#999"
                        value={query}
                        onChangeText={setQuery}
                        autoFocus
                        returnKeyType="search"
                    />
                    {query.length > 0 && (
                        <TouchableOpacity onPress={() => setQuery('')}>
                            <Ionicons name="close-circle" size={18} color="#CCC" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* TRENDING TICKER BAR */}
            <View style={styles.trendingBar}>
                <View style={styles.trendingLabel}>
                    <Ionicons name="trending-up" size={14} color="#FF5722" />
                    <Text style={styles.trendingLabelText}>TRENDING</Text>
                </View>
                <View style={styles.trendingTrack}>
                    <Animated.View
                        style={[
                            styles.trendingRow,
                            { transform: [{ translateX: scrollX }] }
                        ]}
                    >
                        {/* Duplicate list for seamless loop */}
                        {[...TRENDING_DISHES, ...TRENDING_DISHES].map((dish, idx) => (
                            <TouchableOpacity
                                key={idx}
                                style={styles.trendingChip}
                                activeOpacity={0.7}
                                onPress={() => {
                                    // Extract dish name without emoji prefix
                                    const name = dish.replace(/^\S+\s/, '');
                                    setQuery(name);
                                }}
                            >
                                <Text style={styles.trendingChipText}>{dish}</Text>
                            </TouchableOpacity>
                        ))}
                    </Animated.View>
                </View>
            </View>

            {/* CONTENT */}
            {loading ? (
                <View style={styles.centerBox}>
                    <ActivityIndicator size="large" color="#FF5722" />
                    <Text style={styles.statusText}>Searching...</Text>
                </View>
            ) : query.trim().length < 2 ? (
                <View style={styles.centerBox}>
                    <Text style={styles.emptyIcon}>🔍</Text>
                    <Text style={styles.emptyTitle}>Search GroFo</Text>
                    <Text style={styles.emptySubtext}>
                        Find restaurants by name, cuisine, or search for your favourite dish like "Biryani" or "Pizza"
                    </Text>

                    {/* Popular Dish Image Grid */}
                    <View style={styles.dishGridContainer}>
                        <Text style={styles.suggestionsTitle}>POPULAR DISHES</Text>
                        <View style={styles.dishGrid}>
                            {popularDishes.map(dish => (
                                <TouchableOpacity
                                    key={dish.label}
                                    style={styles.dishGridItem}
                                    activeOpacity={0.8}
                                    onPress={() => setQuery(dish.label)}
                                >
                                    <Image source={dish.image} style={styles.dishGridImage} />
                                    <Text style={styles.dishGridLabel}>{dish.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>
            ) : searched && results.length === 0 ? (
                <View style={styles.centerBox}>
                    <Text style={styles.emptyIcon}>😕</Text>
                    <Text style={styles.emptyTitle}>No results for "{query}"</Text>
                    <Text style={styles.emptySubtext}>Try a different dish name or cuisine</Text>
                </View>
            ) : (
                <FlatList
                    data={results}
                    keyExtractor={(item) => item.id}
                    renderItem={renderResult}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    ListHeaderComponent={
                        <Text style={styles.resultsCount}>{results.length} result{results.length !== 1 ? 's' : ''} for "{query}"</Text>
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F5F5',
    },
    trendingBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF8F5',
        borderBottomWidth: 1,
        borderBottomColor: '#FFE0D6',
        paddingVertical: 8,
        overflow: 'hidden',
    },
    trendingLabel: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingRight: 8,
        borderRightWidth: 1,
        borderRightColor: '#FFD0B5',
        gap: 4,
    },
    trendingLabelText: {
        fontSize: 10,
        fontWeight: '900',
        color: '#FF5722',
        letterSpacing: 1,
    },
    trendingTrack: {
        flex: 1,
        overflow: 'hidden',
    },
    trendingRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    trendingChip: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 4,
        marginRight: 8,
        borderWidth: 1,
        borderColor: '#FFD0B5',
    },
    trendingChipText: {
        fontSize: 12,
        color: '#333',
        fontWeight: '600',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingTop: Platform.OS === 'android' ? 40 : 10,
        paddingBottom: 12,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#EEEEEE',
    },
    backBtn: {
        padding: 4,
        marginRight: 10,
    },
    searchBar: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F5F5F5',
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 42,
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
        color: '#222',
        height: '100%',
    },
    centerBox: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 30,
        paddingTop: 60,
    },
    statusText: {
        marginTop: 12,
        color: '#666',
        fontSize: 15,
    },
    emptyIcon: {
        fontSize: 52,
        marginBottom: 16,
    },
    emptyTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: '#222',
        marginBottom: 8,
        textAlign: 'center',
    },
    emptySubtext: {
        fontSize: 14,
        color: '#888',
        textAlign: 'center',
        lineHeight: 20,
    },
    suggestionsBox: {
        width: '100%',
        marginTop: 32,
    },
    suggestionsTitle: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#888',
        letterSpacing: 1,
        marginBottom: 12,
    },
    pillsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    pill: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    pillText: {
        color: '#444',
        fontWeight: '600',
        fontSize: 14,
    },
    dishGridContainer: {
        width: '100%',
        marginTop: 28,
    },
    dishGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 12,
    },
    dishGridItem: {
        width: '30%',
        alignItems: 'center',
    },
    dishGridImage: {
        width: 90,
        height: 90,
        borderRadius: 16,
        marginBottom: 6,
    },
    dishGridLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: '#333',
        textAlign: 'center',
    },
    listContent: {
        padding: 15,
        paddingBottom: 30,
    },
    resultsCount: {
        fontSize: 13,
        color: '#888',
        fontWeight: '600',
        marginBottom: 12,
    },
    restaurantCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        marginBottom: 15,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.07,
        shadowRadius: 6,
        elevation: 3,
    },
    cardImage: {
        width: '100%',
        height: 140,
        resizeMode: 'cover',
    },
    cardBody: {
        padding: 14,
    },
    restaurantName: {
        fontSize: 18,
        fontWeight: '900',
        color: '#222',
        marginBottom: 2,
    },
    cuisineText: {
        fontSize: 13,
        color: '#888',
        marginBottom: 6,
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    ratingText: {
        color: '#4CAF50',
        fontWeight: 'bold',
        fontSize: 12,
        marginLeft: 3,
    },
    dot: {
        color: '#CCC',
        marginHorizontal: 6,
    },
    timeText: {
        color: '#888',
        fontSize: 12,
    },
    matchingDishesBox: {
        backgroundColor: '#FFF8F5',
        borderRadius: 10,
        padding: 10,
        borderLeftWidth: 3,
        borderLeftColor: '#FF5722',
    },
    matchingLabel: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#FF5722',
        marginBottom: 8,
    },
    dishRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    vegBadge: {
        width: 12,
        height: 12,
        borderWidth: 1.5,
        borderRadius: 2,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    vegDot: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
    },
    dishName: {
        flex: 1,
        fontSize: 13,
        color: '#444',
        fontWeight: '500',
    },
    dishPrice: {
        fontSize: 13,
        color: '#222',
        fontWeight: '900',
    },
    dishMrp: {
        fontSize: 11,
        color: '#999',
        textDecorationLine: 'line-through',
        marginLeft: 6,
        fontWeight: '600',
    },
    priceRowList: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    moreText: {
        fontSize: 12,
        color: '#FF5722',
        fontWeight: 'bold',
        marginTop: 4,
    },
});
