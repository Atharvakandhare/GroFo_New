import { User } from '../../src/models/index.model.js';

async function findUsers() {
    try {
        const users = await User.findAll({
            where: {},
            attributes: ['id', 'name', 'phone', 'email', 'role'],
            limit: 20
        });
        console.log(JSON.stringify(users.filter(u => u.phone), null, 2));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

findUsers();
