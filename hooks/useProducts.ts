/**
 * Custom hook to fetch products from Supabase
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { Product } from '../types/product.types';

interface UseProductsReturn {
    products: Product[];
    loading: boolean;
    error: string | null;
    refresh: () => Promise<void>;
}

export function useProducts(): UseProductsReturn {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            const { data, error: fetchError } = await supabase
                .from('products')
                .select('*, profiles:seller_id(full_name, reputation_score, total_reviews)')
                .eq('status', 'active')
                .order('created_at', { ascending: false })
                .limit(50);

            if (fetchError) {
                throw fetchError;
            }

            setProducts(data || []);
        } catch (err) {
            console.error('Error fetching products:', err);
            setError(err instanceof Error ? err.message : 'Error desconocido');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    return {
        products,
        loading,
        error,
        refresh: fetchProducts,
    };
}
