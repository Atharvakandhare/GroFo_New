import fs from 'fs';
import path from 'path';

const dir = 'c:/GroFo/backend/src/controllers';
const files = fs.readdirSync(dir);

files.forEach(file => {
    if (file.endsWith('.js')) {
        const filePath = path.join(dir, file);
        let content = fs.readFileSync(filePath, 'utf8');
        content = content.replace(/\.\.\/services\//g, '../shared/services/');
        fs.writeFileSync(filePath, content);
        console.log(`Fixed ${file}`);
    }
});
