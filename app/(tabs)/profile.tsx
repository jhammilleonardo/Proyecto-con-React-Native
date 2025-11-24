/**
 * Profile Screen
 * 
 * User profile with ratings, subscription tier, and product management
 */

import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert, FlatList } from 'react-native';
import { Text, Button, Avatar, Card, IconButton, ActivityIndicator } from 'react-native-paper';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import { useUserProducts } from '../../hooks/useUserProducts';
import { useSubscription } from '../../hooks/useSubscription';
import StarRating from '../../components/StarRating';
import SubscriptionBadge from '../../components/SubscriptionBadge';
import { formatPrice } from '../../utils/vppCodeGenerator';

export default function ProfileScreen() {
    const { profile, signOut } = useAuth();
    const router = useRouter();
    const { products, loading, deleteProduct } = useUserProducts();
    const { tier } = useSubscription();
    const [deleting, setDeleting] = useState<string | null>(null);

    const handleSignOut = async () => {
        await signOut();
        router.replace('/(auth)/login');
    };

    const handleDeleteProduct = (productId: string, productTitle: string) => {
        Alert.alert(
            'Eliminar Producto',
            `¿Estás seguro de que deseas eliminar "${productTitle}"?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        setDeleting(productId);
                        const success = await deleteProduct(productId);
                        setDeleting(null);

                        if (success) {
                            Alert.alert('Éxito', 'Producto eliminado correctamente');
                        } else {
                            Alert.alert('Error', 'No se pudo eliminar el producto');
                        }
                    },
                },
            ]
        );
    };

    return (
        <ScrollView style={styles.container}>
            {/* Profile Header Card */}
            <Card style={styles.card}>
                <Card.Content style={styles.profileHeader}>
                    <Avatar.Text
                        size={80}
                        label={profile?.full_name?.substring(0, 2).toUpperCase() || 'U'}
                        style={styles.avatar}
                    />
                    <Text style={styles.name}>{profile?.full_name || 'Usuario'}</Text>
                    <Text style={styles.email}>{profile?.email}</Text>

                    {/* Subscription Badge */}
                    <View style={styles.badgeContainer}>
                        <SubscriptionBadge tier={tier} />
                    </View>

                    {/* Star Rating */}
                    {profile && (
                        <View style={styles.ratingContainer}>
                            <StarRating rating={profile.reputation_score} size={20} />
                            <Text style={styles.ratingText}>
                                {profile.reputation_score.toFixed(1)} ({profile.total_reviews} reseñas)
                            </Text>
                        </View>
                    )}

                    {profile && (
                        <View style={styles.stats}>
                            <View style={styles.stat}>
                                <Text style={styles.statValue}>
                                    {profile.reputation_score.toFixed(1)}
                                </Text>
                                <Text style={styles.statLabel}>Reputación</Text>
                            </View>
                            <View style={styles.stat}>
                                <Text style={styles.statValue}>{profile.total_reviews}</Text>
                                <Text style={styles.statLabel}>Reseñas</Text>
                            </View>
                        </View>
                    )}
                </Card.Content>
            </Card>

            {/* My Listings Section */}
            <Card style={styles.card}>
                <Card.Content>
                    <Text style={styles.sectionTitle}>Mis Publicaciones</Text>

                    {loading ? (
                        <ActivityIndicator size="small" color="#6200ee" style={styles.loader} />
                    ) : products.length === 0 ? (
                        <Text style={styles.emptyText}>No tienes productos publicados</Text>
                    ) : (
                        products.map((product) => (
                            <Card key={product.id} style={styles.productCard}>
                                <Card.Content>
                                    <View style={styles.productHeader}>
                                        <View style={styles.productInfo}>
                                            <Text style={styles.productTitle} numberOfLines={1}>
                                                {product.title}
                                            </Text>
                                            <Text style={styles.productPrice}>
                                                {formatPrice(product.price)}
                                            </Text>
                                            <Text style={styles.productStatus}>
                                                Estado: {product.status === 'active' ? 'Activo' : 'Inactivo'}
                                            </Text>
                                        </View>
                                        <IconButton
                                            icon="delete"
                                            iconColor="#d32f2f"
                                            size={24}
                                            onPress={() => handleDeleteProduct(product.id, product.title)}
                                            disabled={deleting === product.id}
                                        />
                                    </View>
                                </Card.Content>
                            </Card>
                        ))
                    )}
                </Card.Content>
            </Card>

            {/* Sign Out Button */}
            <Button
                mode="outlined"
                onPress={handleSignOut}
                style={styles.button}
                icon="logout"
            >
                Cerrar sesión
            </Button>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    card: {
        margin: 16,
        elevation: 2,
    },
    profileHeader: {
        alignItems: 'center',
        paddingVertical: 24,
    },
    avatar: {
        backgroundColor: '#6200ee',
        marginBottom: 16,
    },
    name: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    email: {
        fontSize: 14,
        color: '#666',
        marginBottom: 16,
    },
    badgeContainer: {
        marginBottom: 16,
    },
    ratingContainer: {
        alignItems: 'center',
        marginBottom: 16,
    },
    ratingText: {
        marginTop: 6,
        fontSize: 14,
        color: '#666',
    },
    stats: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%',
        borderTopWidth: 1,
        borderTopColor: '#eee',
        paddingTop: 16,
    },
    stat: {
        alignItems: 'center',
    },
    statValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#6200ee',
    },
    statLabel: {
        fontSize: 12,
        color: '#666',
        marginTop: 4,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 16,
        color: '#333',
    },
    loader: {
        marginVertical: 20,
    },
    emptyText: {
        textAlign: 'center',
        color: '#999',
        fontSize: 14,
        paddingVertical: 20,
    },
    productCard: {
        marginBottom: 12,
        elevation: 1,
    },
    productHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    productInfo: {
        flex: 1,
    },
    productTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
        color: '#333',
    },
    productPrice: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#6200ee',
        marginBottom: 4,
    },
    productStatus: {
        fontSize: 12,
        color: '#666',
    },
    button: {
        marginHorizontal: 16,
        marginTop: 8,
        marginBottom: 24,
    },
});
