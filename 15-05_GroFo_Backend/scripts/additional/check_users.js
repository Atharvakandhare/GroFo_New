import { sequelize } from '../../src/models/index.model.js';

async function checkUsers() {
  try {
    const cols = await sequelize.query("SELECT column_name FROM information_schema.columns WHERE table_name='users'", { type: sequelize.QueryTypes.SELECT });
    console.log('Columns for users:', cols.map(c => c.column_name));

    const [rows] = await sequelize.query('SELECT * FROM "users" LIMIT 1');
    console.log('Sample row:', rows[0]);
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit();
  }
}

checkUsers();
