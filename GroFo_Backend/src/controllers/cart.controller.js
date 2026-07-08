import { Cart, CartItem, Product, Store } from '../models/index.model.js';

// ─── Helper: find or create cart ──────────────────────────────────────────────
const findOrCreateCart = async (userId) => {
  const [cart] = await Cart.findOrCreate({ where: { userId }, defaults: { userId } });
  return cart;
};

// ─── Get Cart ─────────────────────────────────────────────────────────────────
export const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({
      where: { userId: req.user.id },
      include: [
        {
          model: CartItem,
          as: 'items',
          include: [{
            model: Product,
            as: 'product',
            attributes: ['id', 'name', 'price', 'mrp', 'images', 'unit', 'stock', 'isAvailable'],
          }],
        },
        { model: Store, as: 'store', attributes: ['id', 'name', 'city', 'logo'] },
      ],
    });

    if (!cart || !cart.items || cart.items.length === 0) {
      return res.status(200).json({ success: true, cart: null, items: [], subtotal: 0 });
    }

    const subtotal = cart.items.reduce((sum, item) => {
      return sum + parseFloat(item.priceSnapshot) * item.quantity;
    }, 0);

    return res.status(200).json({ success: true, cart, subtotal: subtotal.toFixed(2) });
  } catch (err) {
    console.error('[getCart]', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch cart.', error: err.message });
  }
};

// ─── Add / Update Item in Cart ────────────────────────────────────────────────
export const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;
    if (!productId) return res.status(400).json({ success: false, message: 'productId is required.' });
    if (quantity < 1) return res.status(400).json({ success: false, message: 'Quantity must be at least 1.' });

    const product = await Product.findOne({ where: { id: productId, isAvailable: true } });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found or unavailable.' });
    if (product.stock < quantity) {
      return res.status(400).json({ success: false, message: `Only ${product.stock} units available.` });
    }

    let cart = await findOrCreateCart(req.user.id);

    // If cart has a different store, clear and reset
    if (cart.storeId && cart.storeId !== product.storeId) {
      await CartItem.destroy({ where: { cartId: cart.id } });
      await cart.update({ storeId: product.storeId });
    } else if (!cart.storeId) {
      await cart.update({ storeId: product.storeId });
    }

    // Add or update item
    const existingItem = await CartItem.findOne({ where: { cartId: cart.id, productId } });
    if (existingItem) {
      const newQty = existingItem.quantity + parseInt(quantity);
      if (newQty > product.maxOrderQty) {
        return res.status(400).json({ success: false, message: `Max allowed quantity is ${product.maxOrderQty}.` });
      }
      await existingItem.update({ quantity: newQty });
    } else {
      await CartItem.create({ cartId: cart.id, productId, quantity: parseInt(quantity), priceSnapshot: product.price });
    }

    // Return updated cart
    return getCart(req, res);
  } catch (err) {
    console.error('[addToCart]', err);
    return res.status(500).json({ success: false, message: 'Failed to add to cart.', error: err.message });
  }
};

// ─── Update Item Quantity ─────────────────────────────────────────────────────
export const updateCartItem = async (req, res) => {
  try {
    const { quantity } = req.body;
    if (!quantity || quantity < 1) return res.status(400).json({ success: false, message: 'Quantity must be at least 1.' });

    const cart = await Cart.findOne({ where: { userId: req.user.id } });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found.' });

    const item = await CartItem.findOne({ where: { id: req.params.itemId, cartId: cart.id } });
    if (!item) return res.status(404).json({ success: false, message: 'Cart item not found.' });

    const product = await Product.findByPk(item.productId);
    if (quantity > product.stock) {
      return res.status(400).json({ success: false, message: `Only ${product.stock} units in stock.` });
    }

    await item.update({ quantity: parseInt(quantity) });
    return getCart(req, res);
  } catch (err) {
    console.error('[updateCartItem]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};

// ─── Remove Item from Cart ────────────────────────────────────────────────────
export const removeFromCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ where: { userId: req.user.id } });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found.' });

    const item = await CartItem.findOne({ where: { id: req.params.itemId, cartId: cart.id } });
    if (!item) return res.status(404).json({ success: false, message: 'Cart item not found.' });

    await item.destroy();

    // If cart is now empty, clear storeId
    const remaining = await CartItem.count({ where: { cartId: cart.id } });
    if (remaining === 0) await cart.update({ storeId: null });

    return getCart(req, res);
  } catch (err) {
    console.error('[removeFromCart]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};

// ─── Clear Cart ───────────────────────────────────────────────────────────────
export const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ where: { userId: req.user.id } });
    if (!cart) return res.status(200).json({ success: true, message: 'Cart is already empty.' });

    await CartItem.destroy({ where: { cartId: cart.id } });
    await cart.update({ storeId: null });

    return res.status(200).json({ success: true, message: 'Cart cleared.' });
  } catch (err) {
    console.error('[clearCart]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};
