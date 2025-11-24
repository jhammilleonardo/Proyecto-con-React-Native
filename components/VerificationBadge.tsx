/**
 * Verification Badge Component
 * 
 * Displays verification status with icon and color coding
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Chip, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { VerificationStatus } from '../types/database.types';

interface VerificationBadgeProps {
    status: VerificationStatus;
    size?: 'small' | 'medium' | 'large';
    showLabel?: boolean;
}

export default function VerificationBadge({
    status,
    size = 'medium',
    showLabel = true,
}: VerificationBadgeProps) {
    const getConfig = () => {
        switch (status) {
            case 'verified':
                return {
                    icon: 'check-circle',
                    color: '#4caf50',
                    label: 'Verificado',
                    backgroundColor: '#e8f5e9',
                };
            case 'pending':
                return {
                    icon: 'clock-outline',
                    color: '#ff9800',
                    label: 'En revisión',
                    backgroundColor: '#fff3e0',
                };
            case 'rejected':
                return {
                    icon: 'close-circle',
                    color: '#f44336',
                    label: 'Rechazado',
                    backgroundColor: '#ffebee',
                };
            case 'unverified':
            default:
                return {
                    icon: 'alert-circle-outline',
                    color: '#9e9e9e',
                    label: 'Sin verificar',
                    backgroundColor: '#f5f5f5',
                };
        }
    };

    const config = getConfig();
    const iconSize = size === 'small' ? 16 : size === 'medium' ? 20 : 24;
    const fontSize = size === 'small' ? 10 : size === 'medium' ? 12 : 14;

    if (!showLabel) {
        return (
            <MaterialCommunityIcons
                name={config.icon as any}
                size={iconSize}
                color={config.color}
            />
        );
    }

    return (
        <View style={styles.container}>
            <Chip
                icon={() => (
                    <MaterialCommunityIcons
                        name={config.icon as any}
                        size={iconSize}
                        color={config.color}
                    />
                )}
                style={[
                    styles.chip,
                    { backgroundColor: config.backgroundColor },
                    size === 'small' && styles.chipSmall,
                ]}
                textStyle={[
                    { color: config.color, fontSize },
                    size === 'small' && styles.textSmall,
                ]}
                compact={size === 'small'}
            >
                {config.label}
            </Chip>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'flex-start',
    },
    chip: {
        borderWidth: 0,
    },
    chipSmall: {
        height: 24,
    },
    textSmall: {
        fontSize: 10,
    },
});
