import fs from 'fs';
import path from 'path';

const dir = 'c:/GroFo/backend/src/modules/restaurants/models';
const files = fs.readdirSync(dir);

files.forEach(file => {
    if (file.endsWith('.js')) {
        const filePath = path.join(dir, file);
        let content = fs.readFileSync(filePath, 'utf8');
        
        // Add underscored: true to model options if not present
        if (content.includes('tableName:') && !content.includes('underscored: true')) {
            content = content.replace(/tableName: '(.*)'/g, "tableName: '$1',\n    underscored: true");
        } else if (content.includes('}, {') && !content.includes('underscored: true')) {
             content = content.replace(/\}, \{/g, "}, {\n    underscored: true,");
        }
        
        fs.writeFileSync(filePath, content);
        console.log(`Updated ${file} to use underscored naming`);
    }
});
