/**
 * Rate Seller Modal
 * 
 * Modal to submit a rating for a seller
 */

import React, { useState } from 'react';
import { View, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { Text, Button, TextInput, Surface, ActivityIndicator } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabase';

interface RateModalProps {
    visible: boolean;
    onDismiss: () => void;
    sellerId: string;
    sellerName: string;
    productId?: string; // Optional product ID
    onSuccess: () => void;
}

export default function RateModal({ visible, onDismiss, sellerId, sellerName, productId, onSuccess }: RateModalProps) {
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (rating === 0) return;

        setSubmitting(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('No user logged in');

            const payload: any = {
                seller_id: sellerId,
                reviewer_id: user.id,
                rating: rating,
                comment: comment.trim(),
            };

            if (productId) {
                payload.product_id = productId;
            }

            const { error } = await supabase
                .from('reviews')
                .insert([payload]);

            if (error) {
                if (error.code === '23505') {
                    throw new Error('Ya has calificado este producto anteriormente');
                }
                throw error;
            }

            onSuccess();
            onDismiss();
            setRating(0);
            setComment('');
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Error al enviar la calificación';
            alert(message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onDismiss}
        >
            <View style={styles.overlay}>
                <Surface style={styles.container}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Calificar a {sellerName}</Text>
                        <TouchableOpacity onPress={onDismiss}>
                            <Ionicons name="close" size={24} color="#666" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.starsContainer}>
                        {[1, 2, 3, 4, 5].map((star) => (
                            <TouchableOpacity
                                key={star}
                                onPress={() => setRating(star)}
                                style={styles.starButton}
                            >
                                <Ionicons
                                    name={star <= rating ? "star" : "star-outline"}
                                    size={32}
                                    color="#FFB300"
                                />
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Text style={styles.ratingLabel}>
                        {rating > 0 ? `${rating} estrellas` : 'Toca para calificar'}
                    </Text>

                    <TextInput
                        mode="outlined"
                        label="Comentario (opcional)"
                        value={comment}
                        onChangeText={setComment}
                        multiline
                        numberOfLines={3}
                        style={styles.input}
                    />

                    <Button
                        mode="contained"
                        onPress={handleSubmit}
                        loading={submitting}
                        disabled={rating === 0 || submitting}
                        style={styles.submitButton}
                    >
                        Enviar Calificación
                    </Button>
                </Surface>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        padding: 20,
    },
    container: {
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 20,
        elevation: 5,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
    },
    starsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 8,
    },
    starButton: {
        padding: 4,
    },
    ratingLabel: {
        textAlign: 'center',
        color: '#666',
        marginBottom: 20,
        fontSize: 14,
    },
    input: {
        marginBottom: 20,
        backgroundColor: '#fff',
    },
    submitButton: {
        paddingVertical: 6,
    },
});
