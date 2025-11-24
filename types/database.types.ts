/**
 * Database Types
 * 
 * TypeScript interfaces matching the Supabase database schema.
 * These provide type safety when working with database queries.
 */

// ============================================================================
// Enums
// ============================================================================

export type ProductStatus = 'active' | 'sold' | 'archived';
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type VerificationRequestStatus = 'pending' | 'approved' | 'rejected';
export type MediaType = 'photo' | 'video';
export type Currency = 'BOB' | 'USD';

// ============================================================================
// Table Interfaces
// ============================================================================

export interface Profile {
    id: string; // UUID, references auth.users
    email: string;
    full_name: string | null;
    avatar_url: string | null;
    phone: string | null;
    location: string | null;
    bio: string | null;
    reputation_score: number; // 0.00 to 5.00
    total_reviews: number;
    subscription_tier: 'FREE' | 'PREMIUM'; // Added subscription tier
    member_since: string; // ISO timestamp
    created_at: string;
    updated_at: string;
}

export interface Product {
    id: string; // UUID
    seller_id: string; // UUID, references profiles

    // Product details
    title: string;
    description: string;
    price: number;
    currency: Currency;

    // Categorization
    category: string;
    subcategory: string | null;
    location: string;

    // Media
    images: string[]; // Array of image URLs

    // Status
    status: ProductStatus;
    verification_status: VerificationStatus;

    // Metadata
    views: number;
    created_at: string;
    updated_at: string;
}

export interface VerificationRequest {
    id: string; // UUID
    product_id: string; // UUID, references products
    seller_id: string; // UUID, references profiles

    // VPP Challenge
    challenge_code: string; // e.g., "VPP-L8X9KM2-A7F3"
    code_expires_at: string; // ISO timestamp

    // Proof media
    proof_media_url: string; // URL to video/photo in storage
    media_type: MediaType;

    // Verification status
    status: VerificationRequestStatus;
    verified_by: string | null; // UUID, references profiles (admin)
    verified_at: string | null;
    admin_notes: string | null;

    // Metadata
    created_at: string;
    updated_at: string;
}

export interface Review {
    id: string; // UUID
    seller_id: string; // UUID, references profiles
    reviewer_id: string; // UUID, references profiles
    product_id: string | null; // UUID, references products (optional)

    // Review content
    rating: number; // 1 to 5
    comment: string | null;

    // Metadata
    created_at: string;
    updated_at: string;
}

// ============================================================================
// Database Type (for Supabase Client)
// ============================================================================

export interface Database {
    public: {
        Tables: {
            profiles: {
                Row: Profile;
                Insert: Omit<Profile, 'created_at' | 'updated_at' | 'member_since'> & {
                    created_at?: string;
                    updated_at?: string;
                    member_since?: string;
                };
                Update: Partial<Omit<Profile, 'id' | 'created_at' | 'member_since'>>;
            };
            products: {
                Row: Product;
                Insert: Omit<Product, 'id' | 'created_at' | 'updated_at' | 'views'> & {
                    id?: string;
                    created_at?: string;
                    updated_at?: string;
                    views?: number;
                };
                Update: Partial<Omit<Product, 'id' | 'seller_id' | 'created_at'>>;
            };
            verification_requests: {
                Row: VerificationRequest;
                Insert: Omit<VerificationRequest, 'id' | 'created_at' | 'updated_at' | 'verified_by' | 'verified_at' | 'admin_notes'> & {
                    id?: string;
                    created_at?: string;
                    updated_at?: string;
                    verified_by?: string | null;
                    verified_at?: string | null;
                    admin_notes?: string | null;
                };
                Update: Partial<Omit<VerificationRequest, 'id' | 'product_id' | 'seller_id' | 'created_at'>>;
            };
            reviews: {
                Row: Review;
                Insert: Omit<Review, 'id' | 'created_at' | 'updated_at'> & {
                    id?: string;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: Partial<Omit<Review, 'id' | 'seller_id' | 'reviewer_id' | 'created_at'>>;
            };
        };
    };
}

// ============================================================================
// Helper Types
// ============================================================================

/**
 * Product with seller profile information
 */
export interface ProductWithSeller extends Product {
    seller: Profile;
}

/**
 * Review with reviewer and seller profiles
 */
export interface ReviewWithProfiles extends Review {
    seller: Profile;
    reviewer: Profile;
}

/**
 * Verification request with product and seller info
 */
export interface VerificationRequestWithDetails extends VerificationRequest {
    product: Product;
    seller: Profile;
}
