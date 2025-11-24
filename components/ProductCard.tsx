/**
 * Product Card Component
 * 
 * Displays product summary with premium styling and VPP verification badge
 */

import React from 'react';
import { View, StyleSheet, Image, TouchableOpacity, Dimensions } from 'react-native';
import { Text, Surface, Avatar } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../types/product.types';
import { formatPrice } from '../utils/vppCodeGenerator';

interface ProductCardProps {
    product: Product;
    onPress: () => void;
    compact?: boolean;
}

const { width } = Dimensions.get('window');

export default function ProductCard({ product, onPress, compact = false }: ProductCardProps) {
    // Parse images if stored as JSON string
    let images: string[] = [];
    try {
        images = typeof product.images === 'string'
            ? JSON.parse(product.images)
            : product.images;
    } catch (e) {
        images = [];
    }

    const primaryImage = images && images.length > 0 ? images[0] : null;
    const isVerified = product.verification_status === 'verified';

    return (
        <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={compact ? styles.compactContainer : null}>
            <Surface style={[styles.card, compact && styles.compactCard]} elevation={2}>
                {/* Image Section */}
                <View style={[styles.imageContainer, compact && styles.compactImageContainer]}>
                    {primaryImage ? (
                        <Image source={{ uri: primaryImage }} style={styles.image} resizeMode="cover" />
                    ) : (
                        <View style={styles.placeholder}>
                            <Ionicons name="image-outline" size={32} color="#ccc" />
                        </View>
                    )}

                    {/* VPP Badge - Prominent Overlay */}
                    {isVerified && (
                        <View style={[styles.verifiedBadge, compact && styles.compactBadge]}>
                            <Ionicons name="shield-checkmark" size={compact ? 10 : 14} color="#fff" />
                            {!compact && <Text style={styles.verifiedText}>VPP</Text>}
                        </View>
                    )}
                </View>

                {/* Content Section */}
                <View style={[styles.content, compact && styles.compactContent]}>
                    <Text style={[styles.price, compact && styles.compactPrice]} numberOfLines={1}>
                        {formatPrice(product.price)}
                    </Text>

                    <Text style={[styles.title, compact && styles.compactTitle]} numberOfLines={2}>
                        {product.title}
                    </Text>

                    {!compact && (
                        <View style={styles.footer}>
                            <View style={styles.locationContainer}>
                                <Ionicons name="location-outline" size={12} color="#888" />
                                <Text style={styles.location} numberOfLines={1}>
                                    {product.location}
                                </Text>
                            </View>

                            {/* Show PRODUCT rating (individual), not seller rating */}
                            {product.average_rating && product.average_rating > 0 ? (
                                <View style={styles.ratingContainer}>
                                    <Ionicons name="star" size={10} color="#FFB300" />
                                    <Text style={styles.rating}>
                                        {product.average_rating.toFixed(1)}
                                    </Text>
                                </View>
                            ) : (
                                <View style={styles.ratingContainer}>
                                    <Ionicons name="star-outline" size={10} color="#ccc" />
                                    <Text style={[styles.rating, { color: '#ccc' }]}>
                                        S/C
                                    </Text>
                                </View>
                            )}
                        </View>
                    )}
                </View>
            </Surface>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 12,
        backgroundColor: '#fff',
        marginBottom: 16,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    compactContainer: {
        width: '100%',
    },
    compactCard: {
        marginBottom: 0,
        marginRight: 0,
        width: '100%',
    },
    imageContainer: {
        height: 160,
        backgroundColor: '#f0f0f0',
        position: 'relative',
    },
    compactImageContainer: {
        height: 120,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    placeholder: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    verifiedBadge: {
        position: 'absolute',
        top: 8,
        right: 8,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#2196F3',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 4,
        elevation: 4,
    },
    compactBadge: {
        paddingHorizontal: 6,
        paddingVertical: 4,
        top: 6,
        right: 6,
    },
    verifiedText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
    },
    content: {
        padding: 12,
    },
    compactContent: {
        padding: 8,
    },
    price: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1a1a1a',
        marginBottom: 4,
    },
    compactPrice: {
        fontSize: 16,
        marginBottom: 2,
    },
    title: {
        fontSize: 14,
        color: '#444',
        marginBottom: 8,
        lineHeight: 20,
        height: 40,
    },
    compactTitle: {
        fontSize: 12,
        lineHeight: 16,
        height: 32,
        marginBottom: 4,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 4,
    },
    locationContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        flex: 1,
    },
    location: {
        fontSize: 11,
        color: '#888',
    },
    ratingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF8E1',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 8,
        gap: 2,
    },
    rating: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#FFB300',
    },
});
