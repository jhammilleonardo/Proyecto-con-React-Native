/**
 * Star Rating Component
 * Displays 1-5 stars based on rating score
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface StarRatingProps {
    rating: number; // 0-5
    size?: number;
    color?: string;
}

export default function StarRating({ rating, size = 16, color = '#FFB300' }: StarRatingProps) {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    // Full stars
    for (let i = 0; i < fullStars; i++) {
        stars.push(
            <Ionicons key={`star-${i}`} name="star" size={size} color={color} />
        );
    }

    // Half star
    if (hasHalfStar && fullStars < 5) {
        stars.push(
            <Ionicons key="star-half" name="star-half" size={size} color={color} />
        );
    }

    // Empty stars
    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
        stars.push(
            <Ionicons key={`star-empty-${i}`} name="star-outline" size={size} color={color} />
        );
    }

    return <View style={styles.container}>{stars}</View>;
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        gap: 2,
    },
});
