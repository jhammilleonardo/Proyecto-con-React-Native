/**
 * Review Item Component
 * 
 * Displays a single review with rating, comment, and reviewer info
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Avatar, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ReviewWithProfiles } from '../types/database.types';

interface ReviewItemProps {
    review: ReviewWithProfiles;
}

export default function ReviewItem({ review }: ReviewItemProps) {
    const renderStars = (rating: number) => {
        return (
            <View style={styles.stars}>
                {[1, 2, 3, 4, 5].map((star) => (
                    <MaterialCommunityIcons
                        key={star}
                        name={star <= rating ? 'star' : 'star-outline'}
                        size={16}
                        color={star <= rating ? '#ffc107' : '#ccc'}
                    />
                ))}
            </View>
        );
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('es-BO', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    const reviewerName = review.reviewer?.full_name || 'Usuario';
    const reviewerInitials = reviewerName.substring(0, 2).toUpperCase();

    return (
        <Card style={styles.card}>
            <Card.Content>
                <View style={styles.header}>
                    <Avatar.Text size={40} label={reviewerInitials} />
                    <View style={styles.headerText}>
                        <Text style={styles.reviewerName}>{reviewerName}</Text>
                        {renderStars(review.rating)}
                    </View>
                    <Text style={styles.date}>{formatDate(review.created_at)}</Text>
                </View>

                {review.comment && (
                    <Text style={styles.comment}>{review.comment}</Text>
                )}
            </Card.Content>
        </Card>
    );
}

const styles = StyleSheet.create({
    card: {
        marginBottom: 12,
        elevation: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    headerText: {
        flex: 1,
        marginLeft: 12,
    },
    reviewerName: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 4,
    },
    stars: {
        flexDirection: 'row',
    },
    date: {
        fontSize: 12,
        color: '#666',
    },
    comment: {
        fontSize: 14,
        lineHeight: 20,
        color: '#333',
    },
});
