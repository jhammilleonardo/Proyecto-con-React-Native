/**
 * Home/Browse Screen
 * 
 * Displays latest products in the marketplace with VPP verification badges
 * Organized by categories and sections
 */

import React, { useState, useMemo } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, ActivityIndicator, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Searchbar, Chip, Surface } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import ProductCard from '../../components/ProductCard';
import { useProducts } from '../../hooks/useProducts';

const CATEGORIES = ['Todos', 'Electrónica', 'Ropa', 'Hogar', 'Vehículos', 'Servicios'];

export default function HomeScreen() {
    const router = useRouter();
    const { products, loading, error, refresh } = useProducts();
    const [refreshing, setRefreshing] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState('Todos');
    const [searchQuery, setSearchQuery] = useState('');

    const handleRefresh = async () => {
        setRefreshing(true);
        await refresh();
        setRefreshing(false);
    };

    const handleProductPress = (productId: string) => {
        router.push(`/product/${productId}`);
    };

    // Filter products based on search and category
    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                p.description.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesCategory = selectedCategory === 'Todos' || p.category === selectedCategory;
            return matchesSearch && matchesCategory;
        });
    }, [products, searchQuery, selectedCategory]);

    // Group products for sections (only if showing "Todos")
    const sections = useMemo(() => {
        if (selectedCategory !== 'Todos' || searchQuery) return null;

        const verified = products.filter(p => p.verification_status === 'verified').slice(0, 5);
        const recent = [...products].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 10);

        return { verified, recent };
    }, [products, selectedCategory, searchQuery]);

    if (loading && !refreshing && products.length === 0) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#6200ee" />
                <Text style={styles.loadingText}>Cargando marketplace...</Text>
            </View>
        );
    }

    const renderHeader = () => (
        <View style={styles.headerContainer}>
            <View style={styles.searchContainer}>
                <Searchbar
                    placeholder="Buscar productos..."
                    onChangeText={setSearchQuery}
                    value={searchQuery}
                    style={styles.searchbar}
                    inputStyle={styles.searchInput}
                />
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoriesContainer}
            >
                {CATEGORIES.map(cat => (
                    <Chip
                        key={cat}
                        selected={selectedCategory === cat}
                        onPress={() => setSelectedCategory(cat)}
                        style={[styles.categoryChip, selectedCategory === cat && styles.selectedChip]}
                        textStyle={selectedCategory === cat ? styles.selectedChipText : styles.chipText}
                        mode="outlined"
                    >
                        {cat}
                    </Chip>
                ))}
            </ScrollView>

            {sections && sections.verified.length > 0 && (
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Verificados con VPP</Text>
                        <Ionicons name="shield-checkmark" size={20} color="#2196F3" />
                    </View>
                    <FlatList
                        horizontal
                        data={sections.verified}
                        renderItem={({ item }) => (
                            <View style={styles.horizontalCard}>
                                <ProductCard product={item} onPress={() => handleProductPress(item.id)} compact />
                            </View>
                        )}
                        keyExtractor={item => `ver-${item.id}`}
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.horizontalList}
                    />
                </View>
            )}

            <Text style={styles.sectionTitle}>
                {selectedCategory === 'Todos' && !searchQuery ? 'Recientes' : 'Resultados'}
            </Text>
        </View>
    );

    return (
        <View style={styles.container}>
            <FlatList
                data={sections ? sections.recent : filteredProducts}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <ProductCard
                        product={item}
                        onPress={() => handleProductPress(item.id)}
                    />
                )}
                contentContainerStyle={styles.list}
                ListHeaderComponent={renderHeader}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="search-outline" size={48} color="#ccc" />
                        <Text style={styles.emptyText}>No se encontraron productos</Text>
                    </View>
                }
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        colors={['#6200ee']}
                    />
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
    },
    loadingText: {
        marginTop: 10,
        color: '#666',
    },
    list: {
        padding: 16,
        paddingTop: 0,
    },
    headerContainer: {
        marginBottom: 16,
        paddingTop: 16,
    },
    searchContainer: {
        marginBottom: 12,
    },
    searchbar: {
        elevation: 2,
        backgroundColor: '#fff',
        borderRadius: 12,
    },
    searchInput: {
        fontSize: 14,
    },
    categoriesContainer: {
        paddingBottom: 8,
        gap: 8,
    },
    categoryChip: {
        backgroundColor: '#fff',
        borderColor: '#ddd',
    },
    selectedChip: {
        backgroundColor: '#e8def8',
        borderColor: '#6200ee',
    },
    chipText: {
        color: '#666',
    },
    selectedChipText: {
        color: '#6200ee',
        fontWeight: 'bold',
    },
    section: {
        marginVertical: 16,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 8,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 8,
    },
    horizontalList: {
        paddingRight: 16,
    },
    horizontalCard: {
        width: 200,
        marginRight: 12,
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 40,
    },
    emptyText: {
        marginTop: 12,
        color: '#888',
        fontSize: 16,
    },
});
