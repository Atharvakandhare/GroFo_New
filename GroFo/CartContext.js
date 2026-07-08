import React, { createContext, useState, useEffect, useContext } from 'react';
import { Alert } from 'react-native';
import { UserContext } from './UserContext';

export const CartContext = createContext();

const API_BASE = 'http://10.0.2.2:5000/api/common';

export const CartProvider = ({ children }) => {
    const { user, token } = useContext(UserContext);
    const [cartItems, setCartItems] = useState([]);
    const [restaurantId, setRestaurantId] = useState(null);
    const [restaurantName, setRestaurantName] = useState(null);
    const [appliedCoupon, setAppliedCoupon] = useState(null);
    const [discount, setDiscount] = useState(0); // For percentage-based discount

    // Initial Fetch when user logs in
    useEffect(() => {
        if (user && token) {
            fetchBackendCart();
        } else {
            setCartItems([]);
            setRestaurantId(null);
            setRestaurantName(null);
        }
    }, [user, token]);

    const fetchBackendCart = async () => {
        try {
            const res = await fetch(`${API_BASE}/cart`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success && data.cart) {
                // Map backend cart to local state
                const mappedItems = data.cart.items.map(item => ({
                    id: item.product.id,
                    backendItemId: item.id,
                    name: item.product.name,
                    price: item.product.price,
                    quantity: item.quantity,
                    is_veg: true, // Backend doesn't have is_veg yet, defaulting
                }));
                setCartItems(mappedItems);
                if (data.cart.store) {
                    setRestaurantId(data.cart.store.id);
                    setRestaurantName(data.cart.store.name);
                }
            }
        } catch (error) {
            console.error("Error fetching cart:", error);
        }
    };

    // Add item to cart
    const addToCart = async (dish, restaurant) => {
        // Validation: Ensure we are only ordering from one restaurant at a time
        if (restaurantId && restaurantId !== restaurant.id) {
            Alert.alert(
                "Different Restaurant",
                "Your cart contains items from another restaurant. Would you like to clear it and start a new order?",
                [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Clear Cart",
                        style: "destructive",
                        onPress: async () => {
                            await clearCart();
                            await addToCart(dish, restaurant);
                        }
                    }
                ]
            );
            return;
        }

        // Local state update (optimistic)
        setCartItems((prevItems) => {
            const existingItemIndex = prevItems.findIndex(item => item.id === dish.id);
            if (existingItemIndex >= 0) {
                const newItems = [...prevItems];
                newItems[existingItemIndex].quantity += 1;
                return newItems;
            } else {
                return [...prevItems, { ...dish, quantity: 1 }];
            }
        });

        // Backend sync
        if (user && token) {
            try {
                const res = await fetch(`${API_BASE}/cart/add`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ productId: dish.id, quantity: 1 })
                });
                const data = await res.json();
                if (data.success) {
                    fetchBackendCart(); // Refresh to get backendItemIds
                } else {
                    console.warn("Backend cart sync failed:", data.message);
                }
            } catch (error) {
                console.error("Error syncing cart add:", error);
            }
        }

        if (!restaurantId) {
            setRestaurantId(restaurant.id);
            setRestaurantName(restaurant.name);
        }
    };

    // Remove or decrement item from cart
    const removeFromCart = async (dishId) => {
        const item = cartItems.find(i => i.id === dishId);
        if (!item) return;

        // Local state update (optimistic)
        setCartItems((prevItems) => {
            const existingItemIndex = prevItems.findIndex(item => item.id === dishId);
            if (existingItemIndex >= 0) {
                const newItems = [...prevItems];
                if (newItems[existingItemIndex].quantity > 1) {
                    newItems[existingItemIndex].quantity -= 1;
                } else {
                    newItems.splice(existingItemIndex, 1);
                }
                if (newItems.length === 0) {
                    setRestaurantId(null);
                    setRestaurantName(null);
                }
                return newItems;
            }
            return prevItems;
        });

        // Backend sync
        if (user && token && item.backendItemId) {
            try {
                if (item.quantity > 1) {
                    // Update quantity
                    await fetch(`${API_BASE}/cart/items/${item.backendItemId}/update`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify({ quantity: item.quantity - 1 })
                    });
                } else {
                    // Delete item
                    await fetch(`${API_BASE}/cart/items/${item.backendItemId}/delete`, {
                        method: 'POST',
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                }
                fetchBackendCart();
            } catch (error) {
                console.error("Error syncing cart remove:", error);
            }
        }
    };

    // Completely wipe the cart
    const clearCart = async () => {
        setCartItems([]);
        setRestaurantId(null);
        setRestaurantName(null);

        if (user && token) {
            try {
                await fetch(`${API_BASE}/cart/clear`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
            } catch (error) {
                console.error("Error clearing backend cart:", error);
            }
        }
    };

    // Derive Totals
    const getCartTotal = () => {
        return cartItems.reduce((total, item) => total + (parseFloat(item.price) * item.quantity), 0);
    };

    const getCartItemCount = () => {
        return cartItems.reduce((count, item) => count + item.quantity, 0);
    };

    const checkFirstOrder = async () => {
        if (!user || !token) return false;
        try {
            const res = await fetch(`${API_BASE}/orders/my`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            return data.success && data.orders.length === 0;
        } catch (error) {
            console.error("Error checking first order:", error);
            return false;
        }
    };

    return (
        <CartContext.Provider
            value={{
                cartItems,
                restaurantId,
                restaurantName,
                addToCart,
                removeFromCart,
                clearCart,
                getCartTotal,
                getCartItemCount,
                appliedCoupon,
                setAppliedCoupon,
                discount,
                setDiscount,
                checkFirstOrder
            }}
        >
            {children}
        </CartContext.Provider>
    );
};
