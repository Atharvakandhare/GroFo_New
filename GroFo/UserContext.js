import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const UserContext = createContext();

export const UserProvider = ({ children }) => {
    const [user, setUserState] = useState(null);
    const [token, setTokenState] = useState(null);
    const [activeAddress, setActiveAddressState] = useState(null);
    const [loading, setLoading] = useState(true);

    // Initial load from storage
    useEffect(() => {
        const loadPersistedData = async () => {
            try {
                const [storedUser, storedToken, storedAddress] = await Promise.all([
                    AsyncStorage.getItem('user'),
                    AsyncStorage.getItem('token'),
                    AsyncStorage.getItem('activeAddress')
                ]);

                if (storedUser) {
                    try {
                        setUserState(JSON.parse(storedUser));
                    } catch (e) {
                        console.error("User parse error", e);
                        await AsyncStorage.removeItem('user');
                    }
                }
                if (storedToken) setTokenState(storedToken);
                if (storedAddress) {
                    try {
                        setActiveAddressState(JSON.parse(storedAddress));
                    } catch (e) {
                        console.error("Address parse error", e);
                        await AsyncStorage.removeItem('activeAddress');
                    }
                }
            } catch (error) {
                console.error("Failed to load user data from storage:", error);
            } finally {
                setLoading(false);
            }
        };

        loadPersistedData();
    }, []);

    // Helper to update and persist user
    const setUser = async (userData, userToken = null) => {
        try {
            setUserState(userData);
            setTokenState(userToken);
            if (userData) {
                await AsyncStorage.setItem('user', JSON.stringify(userData));
                if (userToken) await AsyncStorage.setItem('token', userToken);
            } else {
                await AsyncStorage.removeItem('user');
                await AsyncStorage.removeItem('token');
                // Clear address on logout as well
                await setActiveAddress(null);
            }
        } catch (error) {
            console.error("Failed to save user to storage:", error);
        }
    };

    // Helper to update and persist address
    const setActiveAddress = async (addressData) => {
        try {
            setActiveAddressState(addressData);
            if (addressData) {
                await AsyncStorage.setItem('activeAddress', JSON.stringify(addressData));
            } else {
                await AsyncStorage.removeItem('activeAddress');
            }
        } catch (error) {
            console.error("Failed to save address to storage:", error);
        }
    };

    return (
        <UserContext.Provider
            value={{
                user,
                token,
                setUser,
                activeAddress,
                setActiveAddress,
                loading, // Exporting loading state so App can show a splash screen
            }}
        >
            {children}
        </UserContext.Provider>
    );
};
