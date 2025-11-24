/**
 * Products Service
 * 
 * Handles all product-related operations with Supabase
 */

import { supabase, uploadFile, STORAGE_BUCKETS } from './supabase';
import { Product, ProductWithSeller } from '../types/database.types';

// ============================================================================
// Product CRUD Operations
// ============================================================================

/**
 * Fetch all active products with seller information
 */
export const getAllProducts = async (): Promise<ProductWithSeller[]> => {
    const { data, error } = await supabase
        .from('products')
        .select(`
      *,
      seller:profiles(*)
    `)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching products:', error);
        return [];
    }

    return data as ProductWithSeller[];
};

/**
 * Fetch products by category
 */
export const getProductsByCategory = async (
    category: string
): Promise<ProductWithSeller[]> => {
    const { data, error } = await supabase
        .from('products')
        .select(`
      *,
      seller:profiles(*)
    `)
        .eq('status', 'active')
        .eq('category', category)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching products by category:', error);
        return [];
    }

    return data as ProductWithSeller[];
};

/**
 * Search products by title or description
 */
export const searchProducts = async (
    query: string
): Promise<ProductWithSeller[]> => {
    const { data, error } = await supabase
        .from('products')
        .select(`
      *,
      seller:profiles(*)
    `)
        .eq('status', 'active')
        .textSearch('title', query, {
            type: 'websearch',
            config: 'spanish',
        })
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error searching products:', error);
        return [];
    }

    return data as ProductWithSeller[];
};

/**
 * Get a single product by ID with seller info
 */
export const getProductById = async (
    id: string
): Promise<ProductWithSeller | null> => {
    const { data, error } = await supabase
        .from('products')
        .select(`
      *,
      seller:profiles(*)
    `)
        .eq('id', id)
        .single();

    if (error) {
        console.error('Error fetching product:', error);
        return null;
    }

    // Increment view count
    await supabase
        .from('products')
        .update({ views: (data.views || 0) + 1 })
        .eq('id', id);

    return data as ProductWithSeller;
};

/**
 * Get products by seller ID
 */
export const getProductsBySeller = async (
    sellerId: string
): Promise<Product[]> => {
    const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('seller_id', sellerId)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching seller products:', error);
        return [];
    }

    return data;
};

// ============================================================================
// Create Product
// ============================================================================

export interface CreateProductData {
    title: string;
    description: string;
    price: number;
    currency?: string;
    category: string;
    subcategory?: string;
    location: string;
    imageUris: string[]; // Local file URIs
}

/**
 * Create a new product with image uploads
 */
export const createProduct = async (
    data: CreateProductData,
    sellerId: string
): Promise<{ product: Product | null; error: Error | null }> => {
    try {
        // Upload images first
        const imageUrls: string[] = [];

        for (let i = 0; i < data.imageUris.length; i++) {
            const uri = data.imageUris[i];

            // Convert URI to blob (React Native specific)
            const response = await fetch(uri);
            const blob = await response.blob();

            // Generate unique filename
            const filename = `${sellerId}/${Date.now()}_${i}.jpg`;

            // Upload to Supabase Storage
            const url = await uploadFile(
                STORAGE_BUCKETS.PRODUCT_IMAGES,
                filename,
                blob,
                'image/jpeg'
            );

            if (url) {
                imageUrls.push(url);
            }
        }

        if (imageUrls.length === 0) {
            return { product: null, error: new Error('Failed to upload images') };
        }

        // Create product record
        const { data: product, error } = await supabase
            .from('products')
            .insert({
                seller_id: sellerId,
                title: data.title,
                description: data.description,
                price: data.price,
                currency: data.currency || 'BOB',
                category: data.category,
                subcategory: data.subcategory,
                location: data.location,
                images: imageUrls,
                status: 'active',
                verification_status: 'unverified',
            })
            .select()
            .single();

        if (error) {
            return { product: null, error };
        }

        return { product, error: null };
    } catch (error) {
        return { product: null, error: error as Error };
    }
};

// ============================================================================
// Update Product
// ============================================================================

/**
 * Update an existing product
 */
export const updateProduct = async (
    productId: string,
    updates: Partial<Product>
): Promise<{ error: Error | null }> => {
    const { error } = await supabase
        .from('products')
        .update(updates)
        .eq('id', productId);

    if (error) {
        return { error };
    }

    return { error: null };
};

/**
 * Mark product as sold
 */
export const markProductAsSold = async (
    productId: string
): Promise<{ error: Error | null }> => {
    return updateProduct(productId, { status: 'sold' });
};

/**
 * Delete product (archive)
 */
export const deleteProduct = async (
    productId: string
): Promise<{ error: Error | null }> => {
    return updateProduct(productId, { status: 'archived' });
};

export default {
    getAllProducts,
    getProductsByCategory,
    searchProducts,
    getProductById,
    getProductsBySeller,
    createProduct,
    updateProduct,
    markProductAsSold,
    deleteProduct,
};
