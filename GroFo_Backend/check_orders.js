import { Order, OrderItem, User, Store } from './src/models/index.model.js';
import { sequelize } from './src/config/database.js';

async function checkOrders() {
  try {
    await sequelize.authenticate();
    const orders = await Order.findAll({
      include: [
        { model: OrderItem, as: 'items' },
        { model: Store, as: 'store' }
      ]
    });
    console.log('--- ORDERS CHECK ---');
    console.log('Total Orders Found:', orders.length);
    orders.forEach((o, i) => {
      console.log(`ORDER #${i+1}: ${o.orderNumber}`);
      console.log(`  Store: ${o.store?.name}`);
      console.log(`  Status: ${o.status}`);
      console.log(`  Items: ${o.items?.length}`);
    });
    console.log('--------------------');
  } catch (err) {
    console.error('DB ERROR:', err);
  } finally {
    process.exit();
  }
}

checkOrders();
