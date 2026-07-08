import { Order, Restaurant, User, Address, OrderItem } from '../src/models/index.model.js';

async function checkOrder() {
  try {
    const order = await Order.findOne({
      where: { orderNumber: 'ORD-MOSNHVVWD' },
      include: [
        { model: Restaurant, as: 'restaurant' },
        { model: User, as: 'user' },
        { model: Address, as: 'deliveryAddress' },
        { model: OrderItem, as: 'orderItems' }
      ]
    });

    if (!order) {
      console.log('Order not found');
      return;
    }

    console.log('Order Details:', JSON.stringify(order.toJSON(), null, 2));
  } catch (error) {
    console.error('Error:', error);
  } finally {
    process.exit();
  }
}

checkOrder();
