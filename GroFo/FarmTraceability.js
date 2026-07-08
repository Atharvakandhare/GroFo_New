import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons, MaterialCommunityIcons, FontAwesome5, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const FarmTraceability = ({ product, store }) => {
    // Simulated data for traceability - focused on simple words as requested
    const traceData = {
        soilQuality: 'Volcanic Soil',
        waterSource: 'Rainwater',
        carbonFootprint: 'Carbon Negative',
        farmerName: store?.name?.split(' ')[0] + "'s Family",
    };

    const StatusGridItem = ({ value, icon, color, iconType = 'ionicons' }) => {
        let IconComponent;
        if (iconType === 'material') IconComponent = MaterialIcons;
        else if (iconType === 'materialCommunity') IconComponent = MaterialCommunityIcons;
        else if (iconType === 'fontAwesome') IconComponent = FontAwesome5;
        else IconComponent = Ionicons;
        
        return (
            <View style={styles.statusItemCard}>
                <View style={[styles.iconBox, { backgroundColor: color + '15' }]}>
                    <IconComponent name={icon} size={22} color={color} />
                </View>
                <Text style={styles.statusSimpleValue}>{value}</Text>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Tracing the Journey</Text>
                <View style={styles.liveBadge}>
                    <View style={styles.pulseDot} />
                    <Text style={styles.liveText}>TRACED LIVE</Text>
                </View>
            </View>

            <View style={styles.journeyTimeline}>
                {/* Step 1 */}
                <View style={styles.timelineItem}>
                    <View style={styles.timelineIndicators}>
                        <View style={styles.timelinePointActive}>
                            <View style={styles.pulseRing} />
                        </View>
                        <View style={styles.timelineVerticalLine} />
                    </View>
                    <View style={styles.timelineTextContainer}>
                        <Text style={styles.timelineTitle}>Harvested</Text>
                        <Text style={styles.timelineSub}>Picked at peak ripeness at origin</Text>
                    </View>
                </View>

                {/* Step 2 */}
                <View style={styles.timelineItem}>
                    <View style={styles.timelineIndicators}>
                        <View style={[styles.timelinePointActive, { backgroundColor: '#FFAB00' }]} />
                        <View style={styles.timelineVerticalLine} />
                    </View>
                    <View style={styles.timelineTextContainer}>
                        <Text style={styles.timelineTitle}>Quality Check</Text>
                        <Text style={styles.timelineSub}>Verified for organic standards</Text>
                    </View>
                </View>

                {/* Step 3 */}
                <View style={styles.timelineItem}>
                    <View style={styles.timelineIndicators}>
                        <View style={[styles.timelinePointActive, { backgroundColor: '#2196F3' }]} />
                    </View>
                    <View style={styles.timelineTextContainer}>
                        <Text style={styles.timelineTitle}>Arrived at Store</Text>
                        <Text style={styles.timelineSub}>Staged for immediate delivery</Text>
                    </View>
                </View>
            </View>

            <View style={styles.statsIconGrid}>
                <StatusGridItem value={traceData.soilQuality} icon="spa" iconType="material" color="#76B947" />
                <StatusGridItem value={traceData.waterSource} icon="water-outline" color="#2196F3" />
                <StatusGridItem value={traceData.carbonFootprint} icon="leaf-outline" color="#5CAF2C" />
                <StatusGridItem value={traceData.farmerName} icon="account-group-outline" iconType="materialCommunity" color="#8D6E63" />
            </View>

            <TouchableOpacity style={styles.videoLinkModern}>
                <LinearGradient colors={['#F1F8E9', '#DCEDC8']} style={styles.videoGradient}>
                    <View style={styles.videoLeft}>
                        <View style={styles.playIconContainer}>
                            <Ionicons name="play" size={16} color="#FFF" />
                        </View>
                        <Text style={styles.videoText}>Watch the Harvest Story</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#064E3B" />
                </LinearGradient>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#FFF',
        borderRadius: 32,
        padding: 24,
        marginVertical: 15,
        borderWidth: 1,
        borderColor: 'rgba(118, 185, 71, 0.15)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.05,
        shadowRadius: 20,
        elevation: 5,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 28,
    },
    title: {
        fontSize: 20,
        fontWeight: '900',
        color: '#064E3B',
        letterSpacing: -0.5,
    },
    liveBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(118, 185, 71, 0.12)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    pulseDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#76B947',
        marginRight: 6,
    },
    liveText: {
        fontSize: 9,
        fontWeight: '900',
        color: '#064E3B',
        letterSpacing: 1,
    },
    journeyTimeline: {
        marginBottom: 32,
        paddingLeft: 4,
    },
    timelineItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    timelineIndicators: {
        alignItems: 'center',
        width: 24,
    },
    timelinePointActive: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#76B947',
        justifyContent: 'center',
        alignItems: 'center',
    },
    pulseRing: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: 'rgba(118, 185, 71, 0.3)',
        position: 'absolute',
    },
    timelineVerticalLine: {
        width: 2,
        height: 35,
        backgroundColor: '#F0F0F0',
        marginVertical: 4,
    },
    timelineTextContainer: {
        marginLeft: 20,
        paddingBottom: 20,
        flex: 1,
        justifyContent: 'center',
    },
    timelineTitle: {
        fontSize: 15,
        fontWeight: '800',
        color: '#1A1A1A',
    },
    timelineSub: {
        fontSize: 12,
        color: '#777',
        marginTop: 2,
        fontWeight: '500',
    },
    statsIconGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        paddingTop: 8,
    },
    statusItemCard: {
        width: '47%',
        backgroundColor: '#F9FAFB',
        padding: 16,
        borderRadius: 20,
        marginBottom: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    iconBox: {
        width: 44,
        height: 44,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    statusSimpleValue: {
        fontSize: 12,
        fontWeight: '800',
        color: '#064E3B',
        textAlign: 'center',
    },
    videoLinkModern: {
        marginTop: 8,
        borderRadius: 20,
        overflow: 'hidden',
        elevation: 3,
        shadowColor: '#76B947',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
    },
    videoGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        justifyContent: 'space-between',
    },
    videoLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    playIconContainer: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#064E3B',
        justifyContent: 'center',
        alignItems: 'center',
    },
    videoText: {
        marginLeft: 12,
        fontSize: 14,
        fontWeight: '800',
        color: '#064E3B',
    }
});

export default FarmTraceability;
