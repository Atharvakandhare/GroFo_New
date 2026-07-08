import { Order, Restaurant, User, Address, OrderItem, Dish, DriverProfile } from '../src/models/index.model.js';
import { Op } from 'sequelize';

async function testGetAvailableTasks() {
  try {
    const driverId = 'b9fad8e8-3cbb-4e97-a935-898470845214'; // Suresh Kumar
    
    const profile = await DriverProfile.findOne({ where: { userId: driverId } });
    console.log('Driver Profile:', JSON.stringify(profile, null, 2));

    // Updated logic check
    if (profile && !profile.isAvailable) {
        console.log('Driver is OFFLINE. Returning empty list.');
        return;
    }

    const orders = await Order.findAll({
      where: { 
        status: { [Op.in]: ['ACCEPTED', 'PREPARING', 'READY'] }, 
        driverId: null 
      },
      include: [
        { model: Restaurant, as: 'restaurant' }, 
        { model: User, as: 'user' },
        { model: Address, as: 'deliveryAddress' },
        { model: OrderItem, as: 'orderItems', include: [{ model: Dish, as: 'dish' }] }
      ],
      order: [['createdAt', 'DESC']]
    });

    console.log('Available Orders Count:', orders.length);
  } catch (error) {
    console.error('Error:', error);
  } finally {
    process.exit();
  }
}

testGetAvailableTasks();
