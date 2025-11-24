/**
 * Product-related TypeScript types
 */

import { Database } from './database.types';

// Extract types from Supabase schema
export type Product = Database['public']['Tables']['products']['Row'] & {
    profiles?: {
        full_name: string;
        reputation_score: number;
        total_reviews: number;
    } | null;
    average_rating?: number;
    total_reviews?: number;
};
export type ProductInsert = Database['public']['Tables']['products']['Insert'];
export type ProductUpdate = Database['public']['Tables']['products']['Update'];

// Subscription tiers
export enum SubscriptionTier {
    FREE = 'free',
    PREMIUM = 'premium',
}

// Product display card props
export interface ProductCardData {
    id: string;
    title: string;
    price: number;
    currency: string;
    location: string;
    images: string[];
    verification_status: 'unverified' | 'pending' | 'verified' | 'rejected';
    seller_id: string;
}

// VPP Code format: Q-XXX (3 alphanumeric characters)
export type VPPCode = `Q-${string}`;
