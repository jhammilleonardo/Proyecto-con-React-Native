/**
 * Supabase Client Configuration
 * 
 * This file initializes and exports the Supabase client for the Quamtum marketplace.
 * Uses secure storage for auth tokens and configures TypeScript types.
 */

import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Database } from '../types/database.types';

// Environment variables - Make sure these are set in .env.local
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

// Validate environment variables
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. Please check your .env.local file.'
  );
}

/**
 * Supabase Client Instance
 * 
 * Configured with:
 * - AsyncStorage for secure auth token persistence
 * - Auto-refresh for session tokens
 * - TypeScript types from database schema
 */
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // Not needed for mobile
    // FOR DEVELOPMENT: Allow login without email confirmation
    // Remove this in production!
    storageKey: 'supabase.auth.token',
  },
});

/**
 * Helper function to get the current user's ID
 * @returns User ID or null if not authenticated
 */
export const getCurrentUserId = async (): Promise<string | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id ?? null;
};

/**
 * Helper function to check if user is authenticated
 * @returns true if user is signed in
 */
export const isAuthenticated = async (): Promise<boolean> => {
  const { data: { session } } = await supabase.auth.getSession();
  return !!session;
};

/**
 * Storage bucket names
 */
export const STORAGE_BUCKETS = {
  PRODUCT_IMAGES: 'product-images',
  VERIFICATION_MEDIA: 'verification-media',
  AVATARS: 'avatars',
} as const;

/**
 * Upload file to Supabase Storage
 * 
 * @param bucket - Storage bucket name
 * @param path - File path in bucket
 * @param file - File to upload (as ArrayBuffer or Blob)
 * @param contentType - MIME type of the file
 * @returns Public URL of uploaded file or null on error
 */
export const uploadFile = async (
  bucket: string,
  path: string,
  file: ArrayBuffer | Blob,
  contentType: string
): Promise<string | null> => {
  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file, {
        contentType,
        upsert: false, // Don't overwrite existing files
      });

    if (error) {
      console.error('Upload error:', error);
      return null;
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path);

    return urlData.publicUrl;
  } catch (error) {
    console.error('Upload exception:', error);
    return null;
  }
};

/**
 * Delete file from Supabase Storage
 * 
 * @param bucket - Storage bucket name
 * @param path - File path in bucket
 * @returns true if successful
 */
export const deleteFile = async (
  bucket: string,
  path: string
): Promise<boolean> => {
  try {
    const { error } = await supabase.storage.from(bucket).remove([path]);

    if (error) {
      console.error('Delete error:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Delete exception:', error);
    return false;
  }
};

export default supabase;
