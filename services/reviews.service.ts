/**
 * Reviews Service
 * 
 * Handles seller reviews and reputation management
 */

import { supabase } from './supabase';
import { Review, ReviewWithProfiles } from '../types/database.types';

// ============================================================================
// Create Review
// ============================================================================

export interface CreateReviewData {
    sellerId: string;
    reviewerId: string;
    productId?: string;
    rating: number; // 1-5
    comment?: string;
}

/**
 * Create a new review for a seller
 */
export const createReview = async (
    data: CreateReviewData
): Promise<{ review: Review | null; error: Error | null }> => {
    // Validate rating
    if (data.rating < 1 || data.rating > 5) {
        return {
            review: null,
            error: new Error('Rating must be between 1 and 5'),
        };
    }

    // Prevent self-review
    if (data.sellerId === data.reviewerId) {
        return {
            review: null,
            error: new Error('Cannot review yourself'),
        };
    }

    const { data: review, error } = await supabase
        .from('reviews')
        .insert({
            seller_id: data.sellerId,
            reviewer_id: data.reviewerId,
            product_id: data.productId,
            rating: data.rating,
            comment: data.comment,
        })
        .select()
        .single();

    if (error) {
        return { review: null, error };
    }

    return { review, error: null };
};

// ============================================================================
// Fetch Reviews
// ============================================================================

/**
 * Get all reviews for a seller with reviewer profiles
 */
export const getReviewsForSeller = async (
    sellerId: string
): Promise<ReviewWithProfiles[]> => {
    const { data, error } = await supabase
        .from('reviews')
        .select(`
      *,
      seller:seller_id(full_name, avatar_url),
      reviewer:reviewer_id(full_name, avatar_url)
    `)
        .eq('seller_id', sellerId)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching reviews:', error);
        return [];
    }

    return data as ReviewWithProfiles[];
};

/**
 * Get reviews written by a user
 */
export const getReviewsByReviewer = async (
    reviewerId: string
): Promise<ReviewWithProfiles[]> => {
    const { data, error } = await supabase
        .from('reviews')
        .select(`
      *,
      seller:seller_id(full_name, avatar_url),
      reviewer:reviewer_id(full_name, avatar_url)
    `)
        .eq('reviewer_id', reviewerId)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching reviews:', error);
        return [];
    }

    return data as ReviewWithProfiles[];
};

/**
 * Check if a user has already reviewed a seller for a specific product
 */
export const hasReviewedProduct = async (
    sellerId: string,
    reviewerId: string,
    productId: string
): Promise<boolean> => {
    const { data, error } = await supabase
        .from('reviews')
        .select('id')
        .eq('seller_id', sellerId)
        .eq('reviewer_id', reviewerId)
        .eq('product_id', productId)
        .single();

    return !error && !!data;
};

// ============================================================================
// Update/Delete Review
// ============================================================================

/**
 * Update an existing review
 */
export const updateReview = async (
    reviewId: string,
    updates: { rating?: number; comment?: string }
): Promise<{ error: Error | null }> => {
    // Validate rating if provided
    if (updates.rating && (updates.rating < 1 || updates.rating > 5)) {
        return { error: new Error('Rating must be between 1 and 5') };
    }

    const { error } = await supabase
        .from('reviews')
        .update(updates)
        .eq('id', reviewId);

    if (error) {
        return { error };
    }

    return { error: null };
};

/**
 * Delete a review
 */
export const deleteReview = async (
    reviewId: string
): Promise<{ error: Error | null }> => {
    const { error } = await supabase
        .from('reviews')
        .delete()
        .eq('id', reviewId);

    if (error) {
        return { error };
    }

    return { error: null };
};

// ============================================================================
// Reputation Statistics
// ============================================================================

export interface ReputationStats {
    averageRating: number;
    totalReviews: number;
    ratingDistribution: {
        1: number;
        2: number;
        3: number;
        4: number;
        5: number;
    };
}

/**
 * Get detailed reputation statistics for a seller
 */
export const getReputationStats = async (
    sellerId: string
): Promise<ReputationStats> => {
    const { data: reviews, error } = await supabase
        .from('reviews')
        .select('rating')
        .eq('seller_id', sellerId);

    if (error || !reviews || reviews.length === 0) {
        return {
            averageRating: 0,
            totalReviews: 0,
            ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        };
    }

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;

    reviews.forEach((review) => {
        distribution[review.rating as keyof typeof distribution]++;
        sum += review.rating;
    });

    return {
        averageRating: sum / reviews.length,
        totalReviews: reviews.length,
        ratingDistribution: distribution,
    };
};

export default {
    createReview,
    getReviewsForSeller,
    getReviewsByReviewer,
    hasReviewedProduct,
    updateReview,
    deleteReview,
    getReputationStats,
};
