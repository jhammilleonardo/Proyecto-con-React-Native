/**
 * Custom hook to fetch user's own products
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Product } from '../types/product.types';

interface UseUserProductsReturn {
    products: Product[];
    loading: boolean;
    error: string | null;
    refresh: () => Promise<void>;
    deleteProduct: (productId: string) => Promise<boolean>;
}

export function useUserProducts(): UseUserProductsReturn {
    const { user } = useAuth();
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchUserProducts = useCallback(async () => {
        if (!user) {
            setProducts([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const { data, error: fetchError } = await supabase
                .from('products')
                .select('*')
                .eq('seller_id', user.id)
                .order('created_at', { ascending: false });

            if (fetchError) {
                throw fetchError;
            }

            setProducts(data || []);
        } catch (err) {
            console.error('Error fetching user products:', err);
            setError(err instanceof Error ? err.message : 'Error desconocido');
        } finally {
            setLoading(false);
        }
    }, [user]);

    const deleteProduct = async (productId: string): Promise<boolean> => {
        try {
            const { error: deleteError } = await supabase
                .from('products')
                .delete()
                .eq('id', productId);

            if (deleteError) {
                console.error('Error deleting product:', deleteError);
                return false;
            }

            // Remove from local state
            setProducts(prev => prev.filter(p => p.id !== productId));
            return true;
        } catch (err) {
            console.error('Exception deleting product:', err);
            return false;
        }
    };

    useEffect(() => {
        fetchUserProducts();
    }, [fetchUserProducts]);

    return {
        products,
        loading,
        error,
        refresh: fetchUserProducts,
        deleteProduct,
    };
}
