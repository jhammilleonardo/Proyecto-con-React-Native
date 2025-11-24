/**
 * Subscription Badge Component
 * Shows user's subscription tier (FREE or PREMIUM)
 */

import React from 'react';
import { StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';
import { SubscriptionTier } from '../types/product.types';

interface SubscriptionBadgeProps {
    tier: SubscriptionTier;
}

export default function SubscriptionBadge({ tier }: SubscriptionBadgeProps) {
    const isPremium = tier === SubscriptionTier.PREMIUM;

    return (
        <Chip
            icon={isPremium ? 'star' : 'account'}
            style={[
                styles.badge,
                isPremium ? styles.premium : styles.free
            ]}
            textStyle={styles.text}
        >
            {isPremium ? 'Premium' : 'Plan Gratuito'}
        </Chip>
    );
}

const styles = StyleSheet.create({
    badge: {
        alignSelf: 'flex-start',
    },
    free: {
        backgroundColor: '#E0E0E0',
    },
    premium: {
        backgroundColor: '#FFD700',
    },
    text: {
        fontSize: 12,
        fontWeight: '600',
    },
});
