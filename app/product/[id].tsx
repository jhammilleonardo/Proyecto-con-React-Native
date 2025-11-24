/**
 * Product Details Screen
 * 
 * Full product view with seller info and rating functionality
 */

import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, Image, Dimensions, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import { Text, Button, Avatar, Surface, Divider } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../services/supabase';
import { Product } from '../../types/product.types';
import { formatPrice } from '../../utils/vppCodeGenerator';
import StarRating from '../../components/StarRating';
import RateSellerModal from '../../components/RateSellerModal';
import ImageViewer from '../../components/ImageViewer';
import { useAuth } from '../../contexts/AuthContext';

const { width } = Dimensions.get('window');

export default function ProductDetailsScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useAuth();

    const [product, setProduct] = useState<Product | null>(null);
    const [seller, setSeller] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [ratingModalVisible, setRatingModalVisible] = useState(false);
    const [imageViewerVisible, setImageViewerVisible] = useState(false);

    useEffect(() => {
        fetchProductDetails();
    }, [id]);

    const fetchProductDetails = async () => {
        try {
            // Fetch product
            const { data: productData, error: productError } = await supabase
                .from('products')
                .select('*')
                .eq('id', id)
                .single();

            if (productError) throw productError;
            setProduct(productData as Product);

            // Fetch seller details
            if ((productData as Product)?.seller_id) {
                const { data: sellerData, error: sellerError } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', (productData as Product).seller_id)
                    .single();

                if (sellerError) throw sellerError;
                setSeller(sellerData);
            }
        } catch (error) {
            console.error('Error fetching details:', error);
            Alert.alert('Error', 'No se pudo cargar la información del producto');
            router.back();
        } finally {
            setLoading(false);
        }
    };

    const handleContact = () => {
        if (!user) {
            Alert.alert('Error', 'Debes iniciar sesión para contactar al vendedor');
            return;
        }
        if (product?.seller_id) {
            // Pass product info as query params
            router.push(`/chat/${product.seller_id}?productId=${product.id}&productTitle=${encodeURIComponent(product.title)}`);
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#6200ee" />
            </View>
        );
    }

    if (!product) return null;

    // Parse images
    let images: string[] = [];
    try {
        images = typeof product.images === 'string'
            ? JSON.parse(product.images)
            : product.images;
    } catch (e) {
        images = [];
    }
    const primaryImage = images && images.length > 0 ? images[0] : null;

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Image Header */}
                <TouchableOpacity
                    style={styles.imageContainer}
                    onPress={() => images.length > 0 && setImageViewerVisible(true)}
                    activeOpacity={images.length > 0 ? 0.9 : 1}
                >
                    {primaryImage ? (
                        <Image source={{ uri: primaryImage }} style={styles.image} resizeMode="cover" />
                    ) : (
                        <View style={styles.placeholder}>
                            <Ionicons name="image-outline" size={64} color="#ccc" />
                        </View>
                    )}

                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => router.back()}
                    >
                        <Ionicons name="arrow-back" size={24} color="#333" />
                    </TouchableOpacity>

                    {product.verification_status === 'verified' && (
                        <View style={styles.verifiedBadge}>
                            <Ionicons name="shield-checkmark" size={16} color="#fff" />
                            <Text style={styles.verifiedText}>Verificado con VPP</Text>
                        </View>
                    )}

                    {images.length > 1 && (
                        <View style={styles.imageCountBadge}>
                            <Ionicons name="images" size={16} color="#fff" />
                            <Text style={styles.imageCountText}>{images.length}</Text>
                        </View>
                    )}
                </TouchableOpacity>

                <View style={styles.content}>
                    {/* Title & Price */}
                    <Text style={styles.price}>{formatPrice(product.price)}</Text>
                    <Text style={styles.title}>{product.title}</Text>

                    <View style={styles.productRatingContainer}>
                        <Ionicons name="star" size={18} color="#FFB300" />
                        <Text style={styles.productRatingText}>
                            {product.average_rating ? Number(product.average_rating).toFixed(1) : 'Sin calificaciones'}
                            {' '}({product.total_reviews || 0} reseñas)
                        </Text>
                    </View>

                    <View style={styles.locationRow}>
                        <Ionicons name="location" size={16} color="#666" />
                        <Text style={styles.location}>{product.location}</Text>
                    </View>

                    <Divider style={styles.divider} />

                    {/* Description */}
                    <Text style={styles.sectionTitle}>Descripción</Text>
                    <Text style={styles.description}>{product.description}</Text>

                    <Divider style={styles.divider} />

                    {/* Seller Info */}
                    <Text style={styles.sectionTitle}>Vendedor</Text>
                    <TouchableOpacity onPress={() => router.push(`/seller/${product.seller_id}`)}>
                        <Surface style={styles.sellerCard} elevation={1}>
                            <View style={styles.sellerHeader}>
                                <Avatar.Text
                                    size={50}
                                    label={seller?.full_name?.substring(0, 2).toUpperCase() || 'U'}
                                    style={styles.avatar}
                                />
                                <View style={styles.sellerInfo}>
                                    <Text style={styles.sellerName}>{seller?.full_name || 'Usuario'}</Text>
                                    <View style={styles.ratingRow}>
                                        <StarRating rating={seller?.reputation_score || 0} size={16} />
                                        <Text style={styles.ratingCount}>
                                            ({seller?.total_reviews || 0} reseñas)
                                        </Text>
                                    </View>
                                </View>
                                <Ionicons name="chevron-forward" size={24} color="#ccc" />
                            </View>
                        </Surface>
                    </TouchableOpacity>

                    <Button
                        mode="contained"
                        onPress={() => setRatingModalVisible(true)}
                        style={{ marginTop: 16 }}
                        disabled={user?.id === product.seller_id}
                        icon="star"
                    >
                        Calificar este Producto
                    </Button>
                </View>
            </ScrollView>

            {/* Bottom Action Bar */}
            <Surface style={styles.actionBar} elevation={4}>
                <Button
                    mode="contained"
                    onPress={handleContact}
                    style={styles.contactButton}
                    icon="chat"
                >
                    Contactar Vendedor
                </Button>
            </Surface>

            {/* Rating Modal */}
            <RateSellerModal
                visible={ratingModalVisible}
                onDismiss={() => setRatingModalVisible(false)}
                sellerId={product.seller_id}
                sellerName={seller?.full_name || 'Vendedor'}
                productId={product.id}
                onSuccess={() => {
                    Alert.alert('Éxito', 'Gracias por tu calificación del producto');
                    fetchProductDetails(); // Refresh to show updated rating
                }}
            />

            {/* Image Viewer */}
            <ImageViewer
                visible={imageViewerVisible}
                images={images}
                onClose={() => setImageViewerVisible(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContent: {
        paddingBottom: 100,
    },
    imageContainer: {
        height: 300,
        width: '100%',
        position: 'relative',
        backgroundColor: '#f0f0f0',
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
    backButton: {
        position: 'absolute',
        top: 40,
        left: 16,
        backgroundColor: 'rgba(255,255,255,0.9)',
        borderRadius: 20,
        padding: 8,
        elevation: 2,
    },
    verifiedBadge: {
        position: 'absolute',
        bottom: 16,
        right: 16,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#2196F3',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 6,
        elevation: 4,
    },
    verifiedText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 12,
    },
    imageCountBadge: {
        position: 'absolute',
        bottom: 16,
        left: 16,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 16,
        gap: 4,
    },
    imageCountText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '500',
    },
    content: {
        padding: 20,
    },
    price: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#6200ee',
        marginBottom: 8,
    },
    title: {
        fontSize: 22,
        fontWeight: '600',
        color: '#1a1a1a',
        marginBottom: 8,
        lineHeight: 28,
    },
    productRatingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 6,
    },
    productRatingText: {
        fontSize: 16,
        color: '#444',
        fontWeight: '500',
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 16,
    },
    location: {
        fontSize: 16,
        color: '#666',
    },
    divider: {
        marginVertical: 20,
        height: 1,
        backgroundColor: '#eee',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 12,
    },
    description: {
        fontSize: 16,
        color: '#444',
        lineHeight: 24,
    },
    sellerCard: {
        padding: 16,
        borderRadius: 12,
        backgroundColor: '#f9f9f9',
    },
    sellerHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    avatar: {
        backgroundColor: '#6200ee',
    },
    sellerInfo: {
        marginLeft: 16,
        flex: 1,
    },
    sellerName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
        gap: 8,
    },
    ratingCount: {
        fontSize: 14,
        color: '#666',
    },
    rateButton: {
        borderColor: '#6200ee',
    },
    actionBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 16,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#eee',
    },
    contactButton: {
        paddingVertical: 6,
        borderRadius: 8,
    },
});
