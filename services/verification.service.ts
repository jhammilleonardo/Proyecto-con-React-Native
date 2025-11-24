/**
 * Verification Service
 * 
 * Handles VPP (Verification of Possession) operations
 */

import { supabase, uploadFile, STORAGE_BUCKETS } from './supabase';
import { VerificationRequest, VerificationRequestWithDetails } from '../types/database.types';
import {
    generateVerificationCode,
    getCodeExpirationTime,
    isCodeExpired,
} from '../utils/codeGenerator';

// ============================================================================
// Create Verification Request
// ============================================================================

export interface CreateVerificationData {
    productId: string;
    sellerId: string;
    mediaUri: string; // Local file URI
    mediaType: 'photo' | 'video';
}

/**
 * Create a new verification request
 */
export const createVerificationRequest = async (
    data: CreateVerificationData
): Promise<{ request: VerificationRequest | null; error: Error | null }> => {
    try {
        // Generate unique challenge code
        const challengeCode = generateVerificationCode();
        const expiresAt = getCodeExpirationTime();

        // Upload proof media
        const response = await fetch(data.mediaUri);
        const blob = await response.blob();

        const fileExt = data.mediaType === 'video' ? 'mp4' : 'jpg';
        const filename = `${data.sellerId}/${challengeCode}.${fileExt}`;

        const mediaUrl = await uploadFile(
            STORAGE_BUCKETS.VERIFICATION_MEDIA,
            filename,
            blob,
            data.mediaType === 'video' ? 'video/mp4' : 'image/jpeg'
        );

        if (!mediaUrl) {
            return {
                request: null,
                error: new Error('Failed to upload verification media'),
            };
        }

        // Create verification request
        const { data: request, error } = await supabase
            .from('verification_requests')
            .insert({
                product_id: data.productId,
                seller_id: data.sellerId,
                challenge_code: challengeCode,
                code_expires_at: expiresAt,
                proof_media_url: mediaUrl,
                media_type: data.mediaType,
                status: 'pending',
            })
            .select()
            .single();

        if (error) {
            return { request: null, error };
        }

        // Update product to pending verification
        await supabase
            .from('products')
            .update({ verification_status: 'pending' })
            .eq('id', data.productId);

        return { request, error: null };
    } catch (error) {
        return { request: null, error: error as Error };
    }
};

// ============================================================================
// Generate Verification Code
// ============================================================================

export interface VerificationCode {
    code: string;
    expiresAt: string;
}

/**
 * Generate a new verification code for display
 */
export const generateNewVerificationCode = (): VerificationCode => {
    return {
        code: generateVerificationCode(),
        expiresAt: getCodeExpirationTime(),
    };
};

// ============================================================================
// Fetch Verification Requests
// ============================================================================

/**
 * Get verification requests for a seller
 */
export const getVerificationsBySeller = async (
    sellerId: string
): Promise<VerificationRequest[]> => {
    const { data, error } = await supabase
        .from('verification_requests')
        .select('*')
        .eq('seller_id', sellerId)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching verifications:', error);
        return [];
    }

    return data;
};

/**
 * Get verification request for a specific product
 */
export const getVerificationByProduct = async (
    productId: string
): Promise<VerificationRequest | null> => {
    const { data, error } = await supabase
        .from('verification_requests')
        .select('*')
        .eq('product_id', productId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

    if (error) {
        console.error('Error fetching verification:', error);
        return null;
    }

    return data;
};

/**
 * Check if a product has a pending verification
 */
export const hasPendingVerification = async (
    productId: string
): Promise<boolean> => {
    const { data, error } = await supabase
        .from('verification_requests')
        .select('id')
        .eq('product_id', productId)
        .eq('status', 'pending')
        .single();

    return !error && !!data;
};

// ============================================================================
// Admin Operations (requires service role key)
// ============================================================================

/**
 * Get all pending verification requests (admin only)
 * Note: This should be called with a service role key in production
 */
export const getAllPendingVerifications = async (): Promise<
    VerificationRequestWithDetails[]
> => {
    const { data, error } = await supabase
        .from('verification_requests')
        .select(`
      *,
      product:products(*),
      seller:profiles(*)
    `)
        .eq('status', 'pending')
        .order('created_at', { ascending: true });

    if (error) {
        console.error('Error fetching pending verifications:', error);
        return [];
    }

    return data as VerificationRequestWithDetails[];
};

/**
 * Approve a verification request (admin only)
 */
export const approveVerification = async (
    requestId: string,
    adminId: string,
    notes?: string
): Promise<{ error: Error | null }> => {
    const { error } = await supabase
        .from('verification_requests')
        .update({
            status: 'approved',
            verified_by: adminId,
            verified_at: new Date().toISOString(),
            admin_notes: notes,
        })
        .eq('id', requestId);

    if (error) {
        return { error };
    }

    return { error: null };
};

/**
 * Reject a verification request (admin only)
 */
export const rejectVerification = async (
    requestId: string,
    adminId: string,
    notes: string
): Promise<{ error: Error | null }> => {
    const { error } = await supabase
        .from('verification_requests')
        .update({
            status: 'rejected',
            verified_by: adminId,
            verified_at: new Date().toISOString(),
            admin_notes: notes,
        })
        .eq('id', requestId);

    if (error) {
        return { error };
    }

    return { error: null };
};

export default {
    createVerificationRequest,
    generateNewVerificationCode,
    getVerificationsBySeller,
    getVerificationByProduct,
    hasPendingVerification,
    getAllPendingVerifications,
    approveVerification,
    rejectVerification,
};
