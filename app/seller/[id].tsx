/**
 * Seller Profile Screen
 * 
 * Public profile view for a seller.
 * Displays seller stats, active listings, and reviews.
 */

import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, FlatList, Dimensions, ActivityIndicator } from 'react-native';
import { Text, Avatar, Surface, Button, Divider, SegmentedButtons } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../services/supabase';
import { Product, Profile, ReviewWithProfiles } from '../../types/database.types';
import ProductCard from '../../components/ProductCard';
import StarRating from '../../components/StarRating';
import { formatPrice } from '../../utils/vppCodeGenerator';

export default function SellerProfileScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();

    const [seller, setSeller] = useState<Profile | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [reviews, setReviews] = useState<ReviewWithProfiles[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('products'); // 'products' | 'reviews'

    useEffect(() => {
        if (id) {
            fetchSellerData();
        }
    }, [id]);

    const fetchSellerData = async () => {
        try {
            setLoading(true);

            // 1. Fetch Seller Profile
            const { data: profileData, error: profileError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', id)
                .single();

            if (profileError) throw profileError;
            setSeller(profileData);

            // 2. Fetch Seller's Products
            const { data: productsData, error: productsError } = await supabase
                .from('products')
                .select('*')
                .eq('seller_id', id)
                .eq('status', 'active')
                .order('created_at', { ascending: false });

            if (productsError) throw productsError;
            setProducts(productsData || []);

            // 3. Fetch Seller's Reviews
            const { data: reviewsData, error: reviewsError } = await supabase
                .from('reviews')
                .select(`
                    *,
                    reviewer:reviewer_id(*)
                `)
                .eq('seller_id', id) // Corrected: reviews FOR this seller
                .order('created_at', { ascending: false });

            if (reviewsError) throw reviewsError;
            setReviews(reviewsData as any || []);

        } catch (error) {
            console.error('Error fetching seller data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleProductPress = (productId: string) => {
        router.push(`/product/${productId}`);
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#6200ee" />
            </View>
        );
    }

    if (!seller) {
        return (
            <View style={styles.errorContainer}>
                <Text>Vendedor no encontrado</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Header Section */}
            <Surface style={styles.header} elevation={2}>
                <View style={styles.headerTop}>
                    <Avatar.Text
                        size={80}
                        label={seller.full_name?.substring(0, 2).toUpperCase() || 'U'}
                        style={styles.avatar}
                    />
                    <View style={styles.headerInfo}>
                        <Text style={styles.name}>{seller.full_name}</Text>
                        <View style={styles.ratingRow}>
                            <StarRating rating={seller.reputation_score} size={20} />
                            <Text style={styles.ratingText}>
                                {seller.reputation_score.toFixed(1)} ({seller.total_reviews} reseñas)
                            </Text>
                        </View>
                        <Text style={styles.memberSince}>
                            Miembro desde {new Date(seller.member_since).getFullYear()}
                        </Text>
                    </View>
                </View>

                {seller.subscription_tier === 'PREMIUM' && (
                    <View style={styles.premiumBadge}>
                        <Ionicons name="star" size={12} color="#000" />
                        <Text style={styles.premiumText}>Vendedor Premium</Text>
                    </View>
                )}

                <View style={styles.statsRow}>
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{products.length}</Text>
                        <Text style={styles.statLabel}>Publicaciones</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{seller.total_reviews}</Text>
                        <Text style={styles.statLabel}>Ventas</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>98%</Text>
                        <Text style={styles.statLabel}>Recomendado</Text>
                    </View>
                </View>

                <Button
                    mode="contained"
                    onPress={() => router.push(`/chat/${seller.id}`)}
                    style={styles.contactButton}
                    icon="chat"
                >
                    Contactar Vendedor
                </Button>
            </Surface>

            {/* Tabs */}
            <View style={styles.tabsContainer}>
                <SegmentedButtons
                    value={activeTab}
                    onValueChange={setActiveTab}
                    buttons={[
                        {
                            value: 'products',
                            label: `Productos (${products.length})`,
                            icon: 'store',
                        },
                        {
                            value: 'reviews',
                            label: `Reseñas (${reviews.length})`,
                            icon: 'star',
                        },
                    ]}
                    style={styles.tabs}
                />
            </View>

            {/* Content */}
            {activeTab === 'products' ? (
                <FlatList
                    data={products}
                    renderItem={({ item }) => (
                        <ProductCard
                            product={item}
                            onPress={() => handleProductPress(item.id)}
                        />
                    )}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Text>Este vendedor no tiene productos activos.</Text>
                        </View>
                    }
                />
            ) : (
                <FlatList
                    data={reviews}
                    renderItem={({ item }) => (
                        <Surface style={styles.reviewCard} elevation={1}>
                            <View style={styles.reviewHeader}>
                                <Avatar.Text
                                    size={32}
                                    label={item.reviewer?.full_name?.substring(0, 2).toUpperCase() || 'U'}
                                />
                                <View style={styles.reviewerInfo}>
                                    <Text style={styles.reviewerName}>{item.reviewer?.full_name || 'Usuario'}</Text>
                                    <StarRating rating={item.rating} size={14} />
                                </View>
                                <Text style={styles.reviewDate}>
                                    {new Date(item.created_at).toLocaleDateString()}
                                </Text>
                            </View>
                            {item.comment && (
                                <Text style={styles.reviewComment}>{item.comment}</Text>
                            )}
                        </Surface>
                    )}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Text>Aún no hay reseñas.</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        backgroundColor: '#fff',
        padding: 20,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        marginBottom: 16,
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    avatar: {
        backgroundColor: '#6200ee',
    },
    headerInfo: {
        marginLeft: 16,
        flex: 1,
    },
    name: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 4,
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 4,
    },
    ratingText: {
        color: '#666',
        fontSize: 14,
    },
    memberSince: {
        color: '#999',
        fontSize: 12,
    },
    premiumBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFD700',
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
        marginBottom: 16,
        gap: 4,
    },
    premiumText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#000',
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 20,
        backgroundColor: '#f9f9f9',
        padding: 12,
        borderRadius: 12,
    },
    statItem: {
        alignItems: 'center',
    },
    statValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    statLabel: {
        fontSize: 12,
        color: '#666',
    },
    statDivider: {
        width: 1,
        backgroundColor: '#ddd',
    },
    contactButton: {
        borderRadius: 8,
    },
    tabsContainer: {
        paddingHorizontal: 16,
        marginBottom: 8,
    },
    tabs: {
        backgroundColor: '#fff',
    },
    listContent: {
        padding: 16,
        paddingTop: 8,
    },
    emptyState: {
        padding: 32,
        alignItems: 'center',
    },
    reviewCard: {
        padding: 16,
        backgroundColor: '#fff',
        borderRadius: 12,
        marginBottom: 12,
    },
    reviewHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    reviewerInfo: {
        marginLeft: 12,
        flex: 1,
    },
    reviewerName: {
        fontWeight: 'bold',
        color: '#333',
        fontSize: 14,
    },
    reviewDate: {
        fontSize: 12,
        color: '#999',
    },
    reviewComment: {
        color: '#444',
        lineHeight: 20,
    },
});
