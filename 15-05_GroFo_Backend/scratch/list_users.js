
import { User } from '../src/models/index.model.js';

async function listAllUsers() {
  try {
    const users = await User.findAll({
      attributes: ['name', 'phone', 'role']
    });

    console.log('--- All Users and Roles ---');
    users.forEach(user => {
      console.log(`${user.name} (${user.role}): ${user.phone || 'No phone number'}`);
    });
    process.exit(0);
  } catch (error) {
    console.error('Error fetching users:', error);
    process.exit(1);
  }
}

listAllUsers();
