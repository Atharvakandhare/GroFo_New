import { Order } from '../src/models/index.model.js';

async function listOrders() {
  try {
    const orders = await Order.findAll({
      limit: 10,
      order: [['createdAt', 'DESC']],
      attributes: ['orderNumber', 'status', 'driverId', 'restaurantId', 'storeId']
    });

    console.log('Recent Orders:', JSON.stringify(orders, null, 2));
  } catch (error) {
    console.error('Error:', error);
  } finally {
    process.exit();
  }
}

listOrders();
