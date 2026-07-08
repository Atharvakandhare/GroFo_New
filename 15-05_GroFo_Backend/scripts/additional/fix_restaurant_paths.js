import fs from 'fs';
import path from 'path';

const dir = 'c:/GroFo/backend/src/modules/restaurants/models';
const files = fs.readdirSync(dir);

files.forEach(file => {
    if (file.endsWith('.js')) {
        const filePath = path.join(dir, file);
        let content = fs.readFileSync(filePath, 'utf8');
        
        content = content.replace(/\.\.\/\.\.\/\.\.\/\.\.\/config\/database\.js/g, '../../../config/database.js');
        
        fs.writeFileSync(filePath, content);
        console.log(`Fixed path in ${file}`);
    }
});
