import fs from 'fs';
import path from 'path';

const dir = 'c:/GroFo/backend/src/modules/restaurants/models';
const files = fs.readdirSync(dir);

files.forEach(file => {
    if (file.endsWith('.js')) {
        const filePath = path.join(dir, file);
        let content = fs.readFileSync(filePath, 'utf8');
        
        // Convert require to import
        content = content.replace(/const \{ (.*) \} = require\('sequelize'\);/g, "import { $1 } from 'sequelize';");
        content = content.replace(/const sequelize = require\('\.\.\/config\/database'\);/g, "import { sequelize } from '../../../../config/database.js';");
        
        // Convert module.exports to export default
        const modelMatch = content.match(/module\.exports = (.*);/);
        if (modelMatch) {
            const modelName = modelMatch[1];
            content = content.replace(/module\.exports = (.*);/g, `export default ${modelName};`);
        }
        
        fs.writeFileSync(filePath, content);
        console.log(`Converted ${file} to ESM`);
    }
});
