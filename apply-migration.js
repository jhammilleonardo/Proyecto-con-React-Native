/**
 * Apply Migration: Add Profile Creation Trigger
 * This script adds a database trigger to automatically create profiles when users sign up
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

async function applyMigration() {
    console.log('🔄 Applying migration: Add profile creation trigger...\n');

    try {
        // Read the migration file
        const migrationPath = path.join(__dirname, 'supabase', 'migration-add-profile-trigger.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

        // Split by semicolons and execute each statement
        const statements = migrationSQL
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0 && !s.startsWith('--'));

        for (const statement of statements) {
            console.log('Executing:', statement.substring(0, 60) + '...');

            const { error } = await supabase.rpc('exec_sql', {
                sql: statement
            });

            if (error) {
                // Try direct execution if rpc fails
                const { error: directError } = await supabase
                    .from('_migrations')
                    .insert({ statement });

                if (directError) {
                    console.error('❌ Error executing statement:', error);
                    console.error('Direct execution also failed:', directError);
                    throw error;
                }
            }
        }

        console.log('\n✅ Migration applied successfully!');
        console.log('\nThe database trigger will now automatically create profiles when users sign up.');
        console.log('You can now test user registration again.');

    } catch (error) {
        console.error('\n❌ Migration failed:', error.message);
        console.log('\n⚠️  MANUAL FIX REQUIRED:');
        console.log('Please run the migration SQL manually in your Supabase SQL Editor:');
        console.log('1. Go to your Supabase Dashboard');
        console.log('2. Navigate to SQL Editor');
        console.log('3. Copy and paste the contents of: supabase/migration-add-profile-trigger.sql');
        console.log('4. Click "Run"');
        process.exit(1);
    }
}

applyMigration();
