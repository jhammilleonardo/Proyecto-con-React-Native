/**
 * Custom hook to manage user subscription limits
 */

import { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';
import { useAuth } from '../contexts/AuthContext';
import { SubscriptionTier } from '../types/product.types';

interface UseSubscriptionReturn {
    tier: SubscriptionTier;
    canPost: boolean;
    activeCount: number;
    maxProducts: number;
    loading: boolean;
}

const FREE_TIER_LIMIT = 3;
const PREMIUM_TIER_LIMIT = 999; // Unlimited for practical purposes

export function useSubscription(): UseSubscriptionReturn {
    const { user, profile } = useAuth();
    const [activeCount, setActiveCount] = useState(0);
    const [loading, setLoading] = useState(true);

    // Get subscription tier from profile (default to FREE if not set)
    // Note: subscription_tier field may not exist yet in profiles table
    const tier = SubscriptionTier.FREE; // Default to FREE for now
    const maxProducts = tier === SubscriptionTier.PREMIUM ? PREMIUM_TIER_LIMIT : FREE_TIER_LIMIT;

    useEffect(() => {
        async function fetchActiveProducts() {
            if (!user) {
                setLoading(false);
                return;
            }

            try {
                setLoading(true);

                const { count, error } = await supabase
                    .from('products')
                    .select('*', { count: 'exact', head: true })
                    .eq('seller_id', user.id)
                    .eq('status', 'active');

                if (error) {
                    console.error('Error counting products:', error);
                    setActiveCount(0);
                    return;
                }

                setActiveCount(count || 0);
            } catch (err) {
                console.error('Exception counting products:', err);
                setActiveCount(0);
            } finally {
                setLoading(false);
            }
        }

        fetchActiveProducts();
    }, [user]);

    return {
        tier,
        canPost: activeCount < maxProducts,
        activeCount,
        maxProducts,
        loading,
    };
}
