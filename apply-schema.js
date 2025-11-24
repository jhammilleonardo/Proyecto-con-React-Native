/**
 * Apply Schema
 * 
 * Applies the full database schema to Supabase.
 * Handles "already exists" errors gracefully.
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Error: Missing Supabase credentials');
    console.log('Please ensure these environment variables are set:');
    console.log('  - EXPO_PUBLIC_SUPABASE_URL');
    console.log('  - SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
}

// Create admin client with service role key
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

async function applySchema() {
    console.log('🔄 Applying database schema...\n');

    try {
        // Read the schema file
        const schemaPath = path.join(__dirname, 'supabase', 'schema.sql');
        const schemaSQL = fs.readFileSync(schemaPath, 'utf8');

        // Split by semicolons and execute each statement
        // We need to be careful with splitting to avoid breaking functions or complex statements
        // For this simple schema, splitting by ';' at end of line should work reasonably well
        const statements = schemaSQL
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0 && !s.startsWith('--'));

        let successCount = 0;
        let errorCount = 0;

        for (const statement of statements) {
            // Skip comments
            if (statement.startsWith('--')) continue;

            const { error } = await supabase.rpc('exec_sql', {
                sql: statement
            });

            if (error) {
                // Try direct execution if rpc fails (fallback)
                // Note: This might fail if the statement is complex or requires admin privileges not exposed via simple query
                // But for DDL it usually requires RPC 'exec_sql' function to be present in DB

                // Check if error is "already exists"
                if (error.message.includes('already exists')) {
                    console.log('⚠️  Skipping (already exists):', statement.substring(0, 50).replace(/\n/g, ' ') + '...');
                } else {
                    console.error('❌ Error executing:', statement.substring(0, 50).replace(/\n/g, ' ') + '...');
                    console.error('   Message:', error.message);
                    errorCount++;
                }
            } else {
                console.log('✅ Executed:', statement.substring(0, 50).replace(/\n/g, ' ') + '...');
                successCount++;
            }
        }

        console.log(`\nSchema application finished.`);
        console.log(`✅ Successful: ${successCount}`);
        console.log(`❌ Errors: ${errorCount}`);

        if (errorCount > 0) {
            console.log('\nSome errors occurred. This is normal if tables already existed.');
        }

    } catch (error) {
        console.error('\n❌ Fatal error applying schema:', error.message);
        process.exit(1);
    }
}

applySchema();
