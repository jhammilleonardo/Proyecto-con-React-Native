/**
 * Freemium Limit Reached Screen
 * Shown when FREE tier users reach their 3-product limit
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button, Card } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

interface FreemiumLimitScreenProps {
    activeCount: number;
    maxProducts: number;
}

export default function FreemiumLimitScreen({ activeCount, maxProducts }: FreemiumLimitScreenProps) {
    const router = useRouter();

    return (
        <View style={styles.container}>
            <Card style={styles.card}>
                <Card.Content style={styles.content}>
                    <View style={styles.iconContainer}>
                        <Ionicons name="lock-closed" size={64} color="#ff9800" />
                    </View>

                    <Text style={styles.title}>Límite Alcanzado</Text>

                    <Text style={styles.count}>
                        {activeCount}/{maxProducts} productos activos
                    </Text>

                    <Text style={styles.description}>
                        Has alcanzado el límite de productos para el plan gratuito.
                    </Text>

                    <Text style={styles.hint}>
                        Elimina un producto desde tu perfil o mejora tu cuenta para publicar más.
                    </Text>

                    <Button
                        mode="contained"
                        style={styles.upgradeButton}
                        onPress={() => router.push('/subscription/plans')}
                        icon="star"
                    >
                        Mejorar a Premium
                    </Button>

                    <Button
                        mode="text"
                        onPress={() => router.push('/(tabs)/profile')}
                        style={styles.manageButton}
                    >
                        Administrar mis productos
                    </Button>
                </Card.Content>
            </Card>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        padding: 16,
        justifyContent: 'center',
    },
    card: {
        elevation: 4,
        borderRadius: 16,
    },
    content: {
        alignItems: 'center',
        padding: 24,
    },
    iconContainer: {
        marginBottom: 16,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 8,
    },
    count: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#ff9800',
        marginBottom: 16,
    },
    description: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        marginBottom: 8,
    },
    hint: {
        fontSize: 14,
        color: '#999',
        textAlign: 'center',
        marginBottom: 24,
    },
    upgradeButton: {
        marginBottom: 12,
        width: '100%',
        backgroundColor: '#FFD700',
    },
    manageButton: {
        width: '100%',
    },
});
