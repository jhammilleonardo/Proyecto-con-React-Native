/**
 * Database Setup Script
 * Executes the schema.sql file in Supabase using the Management API
 */

const fs = require('fs');
const path = require('path');

// Read environment variables
require('dotenv').config({ path: '.env.local' });

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.error('❌ Error: Missing Supabase environment variables');
    process.exit(1);
}

// Read the schema SQL file
const schemaPath = path.join(__dirname, 'supabase', 'schema.sql');
const schemaSql = fs.readFileSync(schemaPath, 'utf8');

console.log('📋 Schema SQL loaded from:', schemaPath);
console.log('📊 Total lines:', schemaSql.split('\n').length);
console.log('');

// Import Supabase client
const { createClient } = require('@supabase/supabase-js');

// Create Supabase client with service role key
// Note: For full admin access, you'd need the service_role key instead of anon key
// But let's try with anon key first
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function setupDatabase() {
    try {
        console.log('🔄 Connecting to Supabase...');
        console.log('🌐 URL:', SUPABASE_URL);
        console.log('');

        // Split the schema into individual statements
        // This is a simple approach - in production you'd use a proper SQL parser
        const statements = schemaSql
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0 && !s.startsWith('--'));

        console.log(`📝 Found ${statements.length} SQL statements to execute`);
        console.log('');

        console.log('⚠️  WARNING: This script uses the anon key which has limited permissions.');
        console.log('⚠️  For creating tables and executing DDL, you need to use the SQL Editor in the Supabase Dashboard.');
        console.log('⚠️  Or use the service_role key (which should NEVER be exposed in a client app).');
        console.log('');

        console.log('📌 RECOMMENDED MANUAL STEPS:');
        console.log('1. Go to: https://app.supabase.com/project/bmenrkfctrvvulydknoc/sql/new');
        console.log('2. Copy the entire contents of supabase/schema.sql');
        console.log('3. Paste it into the SQL Editor');
        console.log('4. Click "Run" to execute');
        console.log('');
        console.log('Note: Supabase Dashboard is under maintenance until Nov 23, 2025 23:00 UTC');
        console.log('      You may experience slow loading or temporary unavailability');

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

setupDatabase();
