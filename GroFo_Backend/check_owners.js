import { User, Store } from './src/models/index.model.js';
import { sequelize } from './src/config/database.js';

async function checkUsers() {
  try {
    await sequelize.authenticate();
    const owners = await User.findAll({ where: { role: 'OWNER' } });
    console.log('--- OWNER USERS CHECK ---');
    console.log('Total Owners Found:', owners.length);
    for (const u of owners) {
      const store = await Store.findOne({ where: { ownerId: u.id } });
      console.log(`USER: "${u.name}" (${u.email})`);
      console.log(`  Phone: ${u.phone}`);
      console.log(`  Role: ${u.role}`);
      console.log(`  Store: ${store ? store.name : 'NONE'}`);
    }
    console.log('-------------------------');
  } catch (err) {
    console.error('DB ERROR:', err);
  } finally {
    process.exit();
  }
}

checkUsers();
