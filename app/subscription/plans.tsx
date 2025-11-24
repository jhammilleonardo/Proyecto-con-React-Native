/**
 * Subscription Plans Screen
 * 
 * Display Free vs Premium plans and handle upgrade
 */

import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Button, Card, Surface, ActivityIndicator } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../services/supabase';
import { SubscriptionTier } from '../../types/product.types';

export default function SubscriptionPlansScreen() {
    const router = useRouter();
    const { user, profile } = useAuth();
    const [upgrading, setUpgrading] = useState(false);

    const currentTier = profile?.subscription_tier || SubscriptionTier.FREE;
    const isPremium = currentTier === SubscriptionTier.PREMIUM;

    const handleUpgrade = async () => {
        if (!user) return;

        setUpgrading(true);
        try {
            // Simulate payment processing
            await new Promise(resolve => setTimeout(resolve, 2000));

            // Update profile
            const { error } = await supabase
                .from('profiles')
                .update({ subscription_tier: 'PREMIUM' } as any)
                .eq('id', user.id);

            if (error) throw error;

            Alert.alert(
                '¡Felicidades!',
                'Ahora eres miembro Premium. Disfruta de publicaciones ilimitadas.',
                [{ text: 'OK', onPress: () => router.back() }]
            );
        } catch (error) {
            console.error('Error upgrading:', error);
            Alert.alert('Error', 'No se pudo procesar la suscripción. Intenta de nuevo.');
        } finally {
            setUpgrading(false);
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Text style={styles.headerTitle}>Elige tu Plan</Text>
            <Text style={styles.headerSubtitle}>Desbloquea todo el potencial de tu negocio</Text>

            {/* FREE PLAN */}
            <Surface style={[styles.card, styles.freeCard]} elevation={2}>
                <View style={styles.cardHeader}>
                    <Text style={styles.planName}>Gratuito</Text>
                    <Text style={styles.price}>Bs. 0<Text style={styles.period}>/mes</Text></Text>
                </View>

                <View style={styles.features}>
                    <FeatureItem text="Máximo 3 productos activos" active />
                    <FeatureItem text="Verificación VPP básica" active />
                    <FeatureItem text="Soporte por email" active />
                    <FeatureItem text="Destacado en inicio" active={false} />
                    <FeatureItem text="Estadísticas avanzadas" active={false} />
                </View>

                {isPremium ? (
                    <Button mode="outlined" disabled style={styles.button}>
                        Plan Anterior
                    </Button>
                ) : (
                    <Button mode="outlined" disabled style={styles.button}>
                        Plan Actual
                    </Button>
                )}
            </Surface>

            {/* PREMIUM PLAN */}
            <Surface style={[styles.card, styles.premiumCard]} elevation={4}>
                <View style={styles.premiumBadge}>
                    <Text style={styles.premiumBadgeText}>RECOMENDADO</Text>
                </View>

                <View style={styles.cardHeader}>
                    <Text style={[styles.planName, styles.premiumText]}>Premium</Text>
                    <Text style={[styles.price, styles.premiumText]}>Bs. 50<Text style={[styles.period, styles.premiumText]}>/mes</Text></Text>
                </View>

                <View style={styles.features}>
                    <FeatureItem text="Publicaciones ILIMITADAS" active premium />
                    <FeatureItem text="Insignia de Vendedor Verificado" active premium />
                    <FeatureItem text="Prioridad en búsquedas" active premium />
                    <FeatureItem text="Soporte prioritario 24/7" active premium />
                    <FeatureItem text="Acceso a estadísticas" active premium />
                </View>

                {isPremium ? (
                    <Button mode="contained" disabled style={[styles.button, styles.activeButton]}>
                        Plan Activo
                    </Button>
                ) : (
                    <Button
                        mode="contained"
                        onPress={handleUpgrade}
                        loading={upgrading}
                        style={styles.upgradeButton}
                        labelStyle={styles.upgradeButtonLabel}
                    >
                        Suscribirse Ahora
                    </Button>
                )}
            </Surface>
        </ScrollView>
    );
}

function FeatureItem({ text, active, premium }: { text: string; active: boolean; premium?: boolean }) {
    return (
        <View style={styles.featureItem}>
            <Ionicons
                name={active ? "checkmark-circle" : "close-circle-outline"}
                size={20}
                color={active ? (premium ? "#FFD700" : "#4CAF50") : "#ccc"}
            />
            <Text style={[styles.featureText, !active && styles.disabledText, premium && styles.premiumFeatureText]}>
                {text}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    content: {
        padding: 20,
        paddingBottom: 40,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        textAlign: 'center',
        color: '#333',
        marginBottom: 8,
    },
    headerSubtitle: {
        fontSize: 16,
        textAlign: 'center',
        color: '#666',
        marginBottom: 24,
    },
    card: {
        borderRadius: 16,
        padding: 24,
        marginBottom: 20,
        backgroundColor: '#fff',
        position: 'relative',
    },
    freeCard: {
        borderWidth: 1,
        borderColor: '#eee',
    },
    premiumCard: {
        backgroundColor: '#1a1a1a', // Dark theme for premium
        transform: [{ scale: 1.02 }],
    },
    premiumBadge: {
        position: 'absolute',
        top: -12,
        alignSelf: 'center',
        backgroundColor: '#FFD700',
        paddingHorizontal: 16,
        paddingVertical: 4,
        borderRadius: 12,
    },
    premiumBadgeText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#000',
    },
    cardHeader: {
        alignItems: 'center',
        marginBottom: 24,
    },
    planName: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 8,
    },
    premiumText: {
        color: '#fff',
    },
    price: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#333',
    },
    period: {
        fontSize: 16,
        color: '#666',
        fontWeight: 'normal',
    },
    features: {
        marginBottom: 24,
        gap: 12,
    },
    featureItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    featureText: {
        fontSize: 15,
        color: '#444',
    },
    premiumFeatureText: {
        color: '#eee',
    },
    disabledText: {
        color: '#ccc',
        textDecorationLine: 'line-through',
    },
    button: {
        borderRadius: 8,
    },
    upgradeButton: {
        backgroundColor: '#FFD700',
        borderRadius: 8,
    },
    upgradeButtonLabel: {
        color: '#000',
        fontWeight: 'bold',
    },
    activeButton: {
        backgroundColor: '#4CAF50',
    },
});
