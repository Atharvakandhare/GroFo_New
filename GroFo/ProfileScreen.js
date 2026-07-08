import React, { useState, useEffect, useContext } from 'react';
import {
    StyleSheet,
    Text,
    View,
    TouchableOpacity,
    ScrollView,
    Image,
    Platform,
    Alert
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome5, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { UserContext } from './UserContext';
import { COLORS, TYPOGRAPHY, SHADOWS, SPACING } from './Theme';

export default function ProfileScreen({ navigation, route }) {
    const { user, setUser } = useContext(UserContext);
    const insets = useSafeAreaInsets();

    const handleLogout = () => {
        Alert.alert(
            "Logout",
            "Are you sure you want to logout?",
            [
                { text: "Cancel", style: "cancel" },
                { 
                    text: "Logout", 
                    style: "destructive", 
                    onPress: async () => {
                        await setUser(null);
                        // Navigation will be handled by App.js initialRouteName logic 
                        // but let's navigate to be sure if the state update takes a moment
                        navigation.reset({
                            index: 0,
                            routes: [{ name: 'Login' }],
                        });
                    } 
                }
            ]
        );
    };

    if (!user) return null;

    const MenuAction = ({ icon, title, subtitle, onPress, color = '#333' }) => (
        <TouchableOpacity style={styles.actionBlock} activeOpacity={0.8} onPress={onPress}>
            <View style={[styles.iconBox, { backgroundColor: color + '15' }]}>
                {icon}
            </View>
            <View style={styles.actionTextCol}>
                <Text style={styles.actionTitle}>{title}</Text>
                {subtitle && <Text style={styles.actionSubtitle}>{subtitle}</Text>}
            </View>
            <Ionicons name="chevron-forward" size={20} color="#CCC" />
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <StatusBar style="light" />

            {/* PREMIUM GRADIENT HEADER */}
            <LinearGradient
                colors={[COLORS.primary, COLORS.secondary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.headerBackground, { paddingTop: insets.top + 10 }]}
            >
                <View style={styles.headerTopRow}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>My Profile</Text>
                    <TouchableOpacity style={styles.settingsIcon}>
                        <Ionicons name="settings-outline" size={22} color={COLORS.white} />
                    </TouchableOpacity>
                </View>
            </LinearGradient>

            <ScrollView 
                showsVerticalScrollIndicator={false} 
                style={styles.scrollView}
                contentContainerStyle={[
                    styles.scrollContent, 
                    { paddingBottom: insets.bottom + 20 }
                ]}
            >
                {/* Profile Info Card (Inside ScrollView for proper scrolling) */}
                <View style={[styles.profileCard, SHADOWS.heavy]}>
                    <View style={styles.avatarWrapper}>
                        <View style={styles.avatarContainer}>
                            {user.profile_pic_url ? (
                                <Image source={{ uri: user.profile_pic_url }} style={styles.avatarImage} />
                            ) : (
                                <View style={styles.avatarPlaceholder}>
                                    <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
                                </View>
                            )}
                            <TouchableOpacity style={styles.editAvatarBtn} activeOpacity={0.7}>
                                <Ionicons name="camera" size={12} color={COLORS.white} />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View style={styles.profileTextCol}>
                        <Text style={[styles.profileName, TYPOGRAPHY.title, { fontSize: 20 }]}>{user.name}</Text>
                        <View style={styles.infoRow}>
                            <Feather name="phone" size={14} color={COLORS.text.light} />
                            <Text style={styles.profilePhone}>{user.phone_number}</Text>
                        </View>
                        <TouchableOpacity style={styles.emailContainer}>
                            <Feather name="mail" size={14} color={COLORS.primary} />
                            <Text style={[styles.profileEmail, { color: user.email ? COLORS.text.medium : COLORS.primary }]}>
                                {user.email || 'Add email address'}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity style={styles.editProfileBtn} activeOpacity={0.6}>
                        <LinearGradient
                            colors={['#FFF5F0', '#FFEBE0']}
                            style={styles.editBtnGradient}
                        >
                            <Feather name="edit-2" size={18} color={COLORS.primary} />
                        </LinearGradient>
                    </TouchableOpacity>
                </View>

                {/* ACCOUNT MANAGEMENT */}
                <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionHeading, TYPOGRAPHY.caption]}>Account Management</Text>
                    <View style={styles.sectionLine} />
                </View>
                
                <View style={styles.menuContainer}>
                    <MenuAction
                        icon={<Ionicons name="location" size={20} color={COLORS.primary} />}
                        title="Saved Addresses"
                        subtitle="Manage your delivery locations"
                        color={COLORS.primary}
                        onPress={() => navigation.navigate('AddressScreen')}
                    />
                    <View style={styles.separator} />
                    <MenuAction
                        icon={<Ionicons name="receipt" size={20} color={COLORS.primary} />}
                        title="My Orders"
                        subtitle="View your order history & status"
                        color={COLORS.primary}
                        onPress={() => navigation.navigate('MyOrders')}
                    />
                    <View style={styles.separator} />
                    <MenuAction
                        icon={<MaterialCommunityIcons name="wallet" size={20} color={COLORS.primary} />}
                        title="Wallet & Payments"
                        subtitle="Saved cards, UPI & GroFo balance"
                        color={COLORS.primary}
                    />
                </View>

                {/* APP SETTINGS */}
                <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionHeading, TYPOGRAPHY.caption]}>Preferences & Help</Text>
                    <View style={styles.sectionLine} />
                </View>

                <View style={styles.menuContainer}>
                    <MenuAction
                        icon={<Ionicons name="notifications-outline" size={20} color={COLORS.primary} />}
                        title="Notifications"
                        color={COLORS.primary}
                    />
                    <View style={styles.separator} />
                    <MenuAction
                        icon={<Ionicons name="help-circle-outline" size={20} color={COLORS.primary} />}
                        title="Help & Support"
                        color={COLORS.primary}
                        onPress={() => navigation.navigate('HelpSupport')}
                    />
                    <View style={styles.separator} />
                    <MenuAction
                        icon={<Ionicons name="information-circle-outline" size={20} color={COLORS.primary} />}
                        title="About GroFo"
                        color={COLORS.primary}
                    />
                </View>

                {/* LOGOUT */}
                <TouchableOpacity 
                    style={styles.logoutButton} 
                    onPress={handleLogout}
                    activeOpacity={0.7}
                >
                    <LinearGradient
                        colors={['#FFF5F5', '#FFF0F0']}
                        style={styles.logoutGradient}
                    >
                        <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
                        <Text style={styles.logoutText}>Log out of Account</Text>
                    </LinearGradient>
                </TouchableOpacity>

                <View style={styles.footer}>
                    <Text style={styles.versionText}>GroFo v1.2.4 (Alpha)</Text>
                    <Text style={styles.madeWithText}>Proudly made for you</Text>
                </View>

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scrollView: {
        flex: 1,
        zIndex: 1,
        elevation: 5,
        overflow: 'visible',
    },
    headerBackground: {
        paddingBottom: 90,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 45,
        borderBottomRightRadius: 45,
    },
    headerTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 25,
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '900',
        color: COLORS.white,
        letterSpacing: 0.5,
    },
    settingsIcon: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'flex-end',
    },
    profileCard: {
        backgroundColor: COLORS.white,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        borderRadius: SPACING.borderRadius.card,
        marginTop: -55,
        zIndex: 2,
        elevation: 10,
        ...SHADOWS.heavy,
    },
    avatarWrapper: {
        marginRight: 15,
    },
    avatarContainer: {
        position: 'relative',
    },
    avatarPlaceholder: {
        width: 75,
        height: 75,
        backgroundColor: COLORS.primary + '10',
        borderRadius: 38,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: COLORS.primary,
    },
    avatarImage: {
        width: 75,
        height: 75,
        borderRadius: 38,
        borderWidth: 1.5,
        borderColor: COLORS.primary,
    },
    avatarText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: COLORS.primary,
    },
    editAvatarBtn: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: COLORS.primary,
        width: 26,
        height: 26,
        borderRadius: 13,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2.5,
        borderColor: COLORS.white,
    },
    profileTextCol: {
        flex: 1,
        justifyContent: 'center',
    },
    profileName: {
        color: COLORS.text.dark,
        marginBottom: 4,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    profilePhone: {
        fontSize: 13,
        color: COLORS.text.light,
        fontWeight: '600',
        marginLeft: 5,
    },
    emailContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    profileEmail: {
        fontSize: 12,
        fontWeight: '500',
        marginLeft: 5,
    },
    editProfileBtn: {
        marginLeft: 10,
    },
    editBtnGradient: {
        padding: 10,
        borderRadius: 12,
    },
    scrollContent: {
        paddingTop: 0, 
        paddingHorizontal: 20,
        paddingBottom: 60,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        marginTop: 15,
        paddingHorizontal: 5,
    },
    sectionHeading: {
        color: COLORS.text.muted,
        fontWeight: '900',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    sectionLine: {
        flex: 1,
        height: 1,
        backgroundColor: COLORS.divider,
        marginLeft: 10,
    },
    menuContainer: {
        backgroundColor: COLORS.white,
        borderRadius: 24,
        marginBottom: 20,
        paddingVertical: 4,
        ...SHADOWS.standard,
        elevation: 3,
        borderWidth: 1,
        borderColor: COLORS.divider,
    },
    actionBlock: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    iconBox: {
        width: 44,
        height: 44,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    actionTextCol: {
        flex: 1,
    },
    actionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.text.dark,
    },
    actionSubtitle: {
        fontSize: 12,
        color: COLORS.text.light,
        marginTop: 2,
        fontWeight: '500',
    },
    separator: {
        height: 1,
        backgroundColor: COLORS.divider,
        marginLeft: 75,
    },
    logoutButton: {
        marginTop: 10,
        borderRadius: SPACING.borderRadius.card,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#FFE0E0',
    },
    logoutGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
    },
    logoutText: {
        color: COLORS.error,
        fontSize: 16,
        fontWeight: '800',
        marginLeft: 10,
    },
    footer: {
        alignItems: 'center',
        marginTop: 30,
        marginBottom: 10,
    },
    versionText: {
        color: COLORS.text.muted,
        fontSize: 12,
        fontWeight: '700',
    },
    madeWithText: {
        color: COLORS.text.light,
        fontSize: 10,
        marginTop: 4,
        fontWeight: '500',
        fontStyle: 'italic',
    }
});
