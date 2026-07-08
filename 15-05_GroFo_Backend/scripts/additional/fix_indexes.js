import fs from 'fs';
import path from 'path';

const dirs = [
    'c:/GroFo/backend/src/shared/models',
    'c:/GroFo/backend/src/modules/grocery/models',
    'c:/GroFo/backend/src/modules/farmers/models',
    'c:/GroFo/backend/src/modules/restaurants/models'
];

dirs.forEach(dir => {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir);

    files.forEach(file => {
        if (file.endsWith('.js')) {
            const filePath = path.join(dir, file);
            let content = fs.readFileSync(filePath, 'utf8');
            
            if (content.includes('underscored: true') && content.includes('indexes: [')) {
                // Find fields like ['userId'] or ['createdAt'] and convert to snake_case
                content = content.replace(/fields: \['(.*?)'\]/g, (match, field) => {
                    const snake = field.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
                    return `fields: ['${snake}']`;
                });
                fs.writeFileSync(filePath, content);
                console.log(`Fixed indexes in ${file}`);
            }
        }
    });
});
