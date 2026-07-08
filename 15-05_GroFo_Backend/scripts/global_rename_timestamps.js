
import { sequelize } from '../src/config/database.js';

async function globalRenameTimestamps() {
    try {
        const query = `
            DO $$
            DECLARE
                r RECORD;
            BEGIN
                FOR r IN (SELECT table_name, column_name 
                          FROM information_schema.columns 
                          WHERE (column_name = 'created_at' OR column_name = 'updated_at')
                          AND table_schema = 'public')
                LOOP
                    BEGIN
                        EXECUTE format('ALTER TABLE %I RENAME COLUMN %I TO %I', 
                                       r.table_name, 
                                       r.column_name, 
                                       CASE WHEN r.column_name = 'created_at' THEN 'createdAt' ELSE 'updatedAt' END);
                        RAISE NOTICE 'Renamed % in %', r.column_name, r.table_name;
                    EXCEPTION WHEN OTHERS THEN
                        RAISE NOTICE 'Failed to rename % in %: %', r.column_name, r.table_name, SQLERRM;
                    END;
                END LOOP;
            END $$;
        `;
        await sequelize.query(query);
        console.log("Global timestamp rename completed.");
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

globalRenameTimestamps();
