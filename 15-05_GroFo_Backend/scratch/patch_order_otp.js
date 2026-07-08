import Order from '../src/shared/models/order.model.js';

async function patchOrder() {
  try {
    const order = await Order.findOne({ where: { orderNumber: 'ORD-MOSNHVWD' } });
    if (order) {
      await order.update({
        pickup_otp: '1234',
        driver_pickup_otp: '5678'
      });
      console.log('Order ORD-MOSNHVWD patched with OTPs: Pickup=1234, Driver=5678');
    } else {
      console.log('Order not found');
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    process.exit();
  }
}

patchOrder();
