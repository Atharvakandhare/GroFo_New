import React from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    ScrollView, 
    TouchableOpacity, 
    ImageBackground, 
    StatusBar,
    Platform,
    SafeAreaView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import FarmTraceability from './FarmTraceability';
import { useSection } from './SectionContext';

export default function TraceabilityScreen({ navigation, route }) {
    const { currentTheme } = useSection();
    const { product, store } = route.params || {};

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Immersive Header */}
                <ImageBackground 
                    source={require('./assets/farm_direct/topo_pattern.png')}
                    style={styles.heroImage}
                    imageStyle={{ opacity: 0.15, tintColor: '#76B947' }}
                >
                    <LinearGradient 
                        colors={['rgba(27, 58, 32, 0.9)', 'rgba(6, 78, 59, 1)']}
                        style={styles.heroOverlay}
                    >
                        <SafeAreaView>
                            <TouchableOpacity 
                                style={styles.backButton}
                                onPress={() => navigation.goBack()}
                            >
                                <Ionicons name="arrow-back" size={24} color="#FFF" />
                            </TouchableOpacity>
 
                            <View style={styles.heroContent}>
                                <Text style={styles.heroLabel}>BLOCKCHAIN VERIFIED</Text>
                                <Text style={styles.heroTitle}>{product?.name || 'Fresh Produce'} Journey</Text>
                                <View style={styles.trustBadge}>
                                    <Ionicons name="shield-checkmark" size={16} color="#76B947" />
                                    <Text style={styles.trustText}>100% Traceable via GroFo Engine</Text>
                                </View>
                            </View>
                        </SafeAreaView>
                    </LinearGradient>
                </ImageBackground>

                {/* Main Traceability Content */}
                <ImageBackground 
                    source={require('./assets/farm_direct/topo_pattern.png')} 
                    style={styles.contentBackground}
                    imageStyle={{ opacity: 0.03, tintColor: '#76B947' }}
                >
                    <View style={styles.contentBody}>
                        <FarmTraceability product={product} store={store} />
                    
                    {/* Additional Futuristic Stats */}
                    <View style={styles.statsCard}>
                        <Text style={styles.cardTitle}>Environmental Impact</Text>
                        <View style={styles.statsRow}>
                            <View style={styles.statItem}>
                                <Ionicons name="water-outline" size={20} color="#2196F3" />
                                <Text style={styles.statValue}>12.5L</Text>
                                <Text style={styles.statLabel}>Water Saved</Text>
                            </View>
                            <View style={styles.statItem}>
                                <Ionicons name="leaf-outline" size={20} color="#4CAF50" />
                                <Text style={styles.statValue}>-0.8kg</Text>
                                <Text style={styles.statLabel}>CO2 Reduced</Text>
                            </View>
                            <View style={styles.statItem}>
                                <Ionicons name="sunny-outline" size={20} color="#FFD600" />
                                <Text style={styles.statValue}>100%</Text>
                                <Text style={styles.statLabel}>Solar Farmed</Text>
                            </View>
                        </View>
                    </View>
                    </View>

                    <View style={styles.infoSection}>
                        <Text style={styles.infoTitle}>About the Certification</Text>
                        <Text style={styles.infoText}>
                            Every item in our FarmDirect section is tagged with a unique IoT ID at harvest. 
                            The data is uploaded to our secure ledger, ensuring that you know exactly 
                            where your food comes from, who grew it, and the conditions of its transport.
                        </Text>
                    </View>
                </ImageBackground>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9F8',
    },
    contentBackground: {
        flex: 1,
    },
    heroImage: {
        width: '100%',
        height: 300,
    },
    heroOverlay: {
        flex: 1,
        padding: 20,
        justifyContent: 'space-between',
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
    heroContent: {
        marginBottom: 20,
    },
    heroLabel: {
        color: '#76B947',
        fontSize: 12,
        fontWeight: '900',
        letterSpacing: 2,
        marginBottom: 8,
    },
    heroTitle: {
        color: '#FFF',
        fontSize: 32,
        fontWeight: '900',
        marginBottom: 10,
    },
    trustBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.4)',
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    trustText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '700',
        marginLeft: 8,
    },
    contentBody: {
        marginTop: -30,
        backgroundColor: '#F8F9F8',
        borderTopLeftRadius: 35,
        borderTopRightRadius: 35,
        paddingHorizontal: 20,
        paddingTop: 30,
    },
    statsCard: {
        backgroundColor: '#FFF',
        borderRadius: 25,
        padding: 20,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#E8F5E9',
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '900',
        color: '#064E3B',
        marginBottom: 20,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    statItem: {
        alignItems: 'center',
        width: '30%',
    },
    statValue: {
        fontSize: 18,
        fontWeight: '900',
        color: '#76B947',
        marginTop: 8,
    },
    statLabel: {
        fontSize: 10,
        color: '#666',
        fontWeight: '700',
        marginTop: 4,
    },
    infoSection: {
        marginBottom: 40,
        paddingHorizontal: 5,
    },
    infoTitle: {
        fontSize: 16,
        fontWeight: '900',
        color: '#1B3A20',
        marginBottom: 10,
    },
    infoText: {
        fontSize: 14,
        color: '#555',
        lineHeight: 22,
        fontWeight: '500',
    }
});
