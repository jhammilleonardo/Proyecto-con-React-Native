/**
 * Sell Screen
 * 
 * Create a new product listing with VPP verification and freemium limits
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, ActivityIndicator, Image, TouchableOpacity } from 'react-native';
import { Text, TextInput, Button, Card, Menu, IconButton } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { MediaTypeOptions } from 'expo-image-picker'; // Fallback
import * as FileSystem from 'expo-file-system';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../hooks/useSubscription';
import { supabase } from '../../services/supabase';
import { generateVPPCode } from '../../utils/vppCodeGenerator';
import FreemiumLimitScreen from '../../components/FreemiumLimitScreen';

// Predefined categories
const CATEGORIES = [
    'Electrónicos',
    'Vehículos',
    'Muebles y Hogar',
    'Ropa y Accesorios',
    'Deportes',
    'Libros',
    'Juguetes',
    'Inmuebles',
    'Servicios',
    'Otros',
];

export default function SellScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const { canPost, activeCount, maxProducts, loading: subscriptionLoading } = useSubscription();

    // Form state
    const [title, setTitle] = useState('');
    const [price, setPrice] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('');
    const [location, setLocation] = useState('Cochabamba');
    const [images, setImages] = useState<string[]>([]);

    // Category menu state
    const [categoryMenuVisible, setCategoryMenuVisible] = useState(false);

    // VPP Code
    const [vppCode, setVppCode] = useState('');

    // Loading state
    const [submitting, setSubmitting] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);

    // Generate VPP code on mount
    useEffect(() => {
        setVppCode(generateVPPCode());
    }, []);

    const pickImage = async () => {
        // Request permission
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permiso denegado', 'Necesitamos acceso a tu galería para subir fotos.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false,
            allowsMultipleSelection: true,
            quality: 0.7,
        });

        if (!result.canceled) {
            const selectedImages = result.assets ? result.assets.map(asset => asset.uri) : [];
            setImages(prevImages => [...prevImages, ...selectedImages].slice(0, 5));
        }
    };

    const removeImage = (index: number) => {
        const newImages = [...images];
        newImages.splice(index, 1);
        setImages(newImages);
    };

    const uploadImagesToSupabase = async (): Promise<string[]> => {
        const uploadedUrls: string[] = [];

        for (const uri of images) {
            try {
                const ext = uri.substring(uri.lastIndexOf('.') + 1);
                const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;
                const filePath = `${user?.id}/${fileName}`;

                // Create FormData
                const formData = new FormData();
                formData.append('file', {
                    uri: uri,
                    name: fileName,
                    type: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
                } as any);

                const { data, error } = await supabase.storage
                    .from('product-images')
                    .upload(filePath, formData);

                if (error) throw error;

                // Get public URL
                const { data: { publicUrl } } = supabase.storage
                    .from('product-images')
                    .getPublicUrl(filePath);

                uploadedUrls.push(publicUrl);
            } catch (error) {
                console.error('Error uploading image:', error);
                throw new Error('Falló la subida de imágenes');
            }
        }

        return uploadedUrls;
    };

    const handleSubmit = async () => {
        // Validation
        if (!title.trim() || !price.trim() || !description.trim() || !category.trim()) {
            Alert.alert('Error', 'Por favor completa todos los campos');
            return;
        }

        // Check title length (min 5, max 200 characters - matches DB constraint)
        if (title.trim().length < 5 || title.trim().length > 200) {
            Alert.alert('Error', 'El título debe tener entre 5 y 200 caracteres');
            return;
        }

        // Check description length (min 20 characters - matches DB constraint)
        if (description.trim().length < 20) {
            Alert.alert('Error', 'La descripción debe tener al menos 20 caracteres');
            return;
        }

        const priceNum = parseFloat(price);
        if (isNaN(priceNum) || priceNum <= 0) {
            Alert.alert('Error', 'Ingresa un precio válido');
            return;
        }

        if (!user) {
            Alert.alert('Error', 'Debes iniciar sesión para publicar');
            return;
        }

        setSubmitting(true);

        try {
            // Upload images first
            let imageUrls: string[] = [];
            if (images.length > 0) {
                imageUrls = await uploadImagesToSupabase();
            }

            const { data, error } = await supabase
                .from('products')
                .insert([{
                    seller_id: user.id,
                    title: title.trim(),
                    price: priceNum,
                    currency: 'BOB',
                    description: description.trim(),
                    category: category.trim(),
                    location: location.trim(),
                    images: JSON.stringify(imageUrls), // Store as JSON string
                    status: 'active',
                    verification_status: 'unverified',
                }])
                .select()
                .single();

            if (error) {
                throw error;
            }

            Alert.alert(
                'Éxito',
                'Tu producto ha sido publicado.',
                [{
                    text: 'OK',
                    onPress: () => {
                        setTitle('');
                        setPrice('');
                        setDescription('');
                        setCategory('');
                        setImages([]);
                        setVppCode(generateVPPCode());
                        router.replace('/');
                    },
                }]
            );
        } catch (error) {
            console.error('Error creating product:', error);
            Alert.alert('Error', 'No se pudo publicar el producto. Intenta de nuevo.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleVideoUpload = () => {
        Alert.alert(
            'Verificación VPP',
            `Graba un video mostrando tu producto con el código "${vppCode}" visible. Esta función estará disponible próximamente.`
        );
    };

    if (subscriptionLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#6200ee" />
                <Text style={styles.loadingText}>Verificando límites...</Text>
            </View>
        );
    }

    if (!canPost) {
        return <FreemiumLimitScreen activeCount={activeCount} maxProducts={maxProducts} />;
    }

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
            <View style={styles.headerRow}>
                <Text style={styles.screenTitle}>Publicar Producto</Text>
                <View style={styles.planBadge}>
                    <Text style={styles.planText}>Plan: Gratuito ({activeCount}/{maxProducts})</Text>
                </View>
            </View>

            <Card style={styles.vppCard}>
                <Card.Content>
                    <View style={styles.vppHeader}>
                        <Ionicons name="shield-checkmark-outline" size={24} color="#2196F3" />
                        <Text style={styles.vppTitle}>Código de Verificación VPP</Text>
                    </View>

                    <View style={styles.vppCodeContainer}>
                        <Text style={styles.vppCode}>{vppCode}</Text>
                    </View>

                    <Text style={styles.vppHint}>
                        Usa este código en tu video de verificación para aumentar la confiabilidad de tu producto
                    </Text>

                    <Button
                        mode="outlined"
                        icon="video"
                        onPress={handleVideoUpload}
                        style={styles.videoButton}
                    >
                        Subir Video de Prueba
                    </Button>
                </Card.Content>
            </Card>

            <Card style={styles.formCard}>
                <Card.Content>
                    <Text style={styles.sectionTitle}>Información del Producto</Text>

                    {/* Image Picker Section */}
                    <View style={styles.imageSection}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageList}>
                            <TouchableOpacity style={styles.addImageButton} onPress={pickImage}>
                                <Ionicons name="camera-outline" size={32} color="#6200ee" />
                                <Text style={styles.addImageText}>Agregar Foto</Text>
                            </TouchableOpacity>

                            {images.map((uri, index) => (
                                <View key={index} style={styles.imagePreviewContainer}>
                                    <Image source={{ uri }} style={styles.imagePreview} />
                                    <TouchableOpacity
                                        style={styles.removeImageButton}
                                        onPress={() => removeImage(index)}
                                    >
                                        <Ionicons name="close-circle" size={24} color="red" />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </ScrollView>
                    </View>

                    <TextInput
                        label="Título"
                        value={title}
                        onChangeText={setTitle}
                        mode="outlined"
                        style={styles.input}
                        placeholder="Ej: iPhone 13 Pro Max 256GB"
                    />

                    <TextInput
                        label="Precio (Bs.)"
                        value={price}
                        onChangeText={setPrice}
                        mode="outlined"
                        keyboardType="numeric"
                        style={styles.input}
                        placeholder="Ej: 5000"
                    />

                    <Text style={styles.label}>Categoría</Text>
                    <Menu
                        visible={categoryMenuVisible}
                        onDismiss={() => setCategoryMenuVisible(false)}
                        anchor={
                            <Button
                                mode="outlined"
                                onPress={() => setCategoryMenuVisible(true)}
                                style={styles.categoryButton}
                                contentStyle={styles.categoryButtonContent}
                            >
                                {category || 'Selecciona una categoría'}
                            </Button>
                        }
                    >
                        {CATEGORIES.map((cat) => (
                            <Menu.Item
                                key={cat}
                                onPress={() => {
                                    setCategory(cat);
                                    setCategoryMenuVisible(false);
                                }}
                                title={cat}
                            />
                        ))}
                    </Menu>

                    <TextInput
                        label="Ubicación"
                        value={location}
                        onChangeText={setLocation}
                        mode="outlined"
                        style={styles.input}
                        placeholder="Ej: Cochabamba, Cercado"
                    />

                    <TextInput
                        label="Descripción (mínimo 10 caracteres)"
                        value={description}
                        onChangeText={setDescription}
                        mode="outlined"
                        multiline
                        numberOfLines={4}
                        style={styles.input}
                        placeholder="Describe tu producto en detalle..."
                    />
                </Card.Content>
            </Card>

            <Button
                mode="contained"
                onPress={handleSubmit}
                loading={submitting}
                disabled={submitting}
                style={styles.submitButton}
                icon="rocket"
            >
                {submitting ? 'Publicando...' : 'Publicar Producto'}
            </Button>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    contentContainer: {
        padding: 16,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: '#666',
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    screenTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
    },
    planBadge: {
        backgroundColor: '#E0E0E0',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    planText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#666',
    },
    vppCard: {
        marginBottom: 16,
        elevation: 2,
    },
    vppHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 8,
    },
    vppTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#333',
    },
    vppCodeContainer: {
        backgroundColor: '#E3F2FD',
        borderRadius: 12,
        padding: 20,
        alignItems: 'center',
        marginBottom: 12,
        borderWidth: 2,
        borderColor: '#2196F3',
        borderStyle: 'dashed',
    },
    vppCode: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#2196F3',
        letterSpacing: 4,
    },
    vppHint: {
        fontSize: 13,
        color: '#666',
        textAlign: 'center',
        marginBottom: 16,
        lineHeight: 18,
    },
    videoButton: {
        borderColor: '#2196F3',
    },
    formCard: {
        marginBottom: 16,
        elevation: 2,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#333',
        marginBottom: 16,
    },
    imageSection: {
        marginBottom: 16,
    },
    imageList: {
        flexDirection: 'row',
    },
    addImageButton: {
        width: 100,
        height: 100,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#ccc',
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        backgroundColor: '#fafafa',
    },
    addImageText: {
        fontSize: 12,
        color: '#6200ee',
        marginTop: 4,
    },
    imagePreviewContainer: {
        position: 'relative',
        marginRight: 12,
    },
    imagePreview: {
        width: 100,
        height: 100,
        borderRadius: 8,
    },
    removeImageButton: {
        position: 'absolute',
        top: -8,
        right: -8,
        backgroundColor: 'white',
        borderRadius: 12,
    },
    label: {
        fontSize: 12,
        color: '#666',
        marginBottom: 4,
        marginTop: 8,
    },
    input: {
        marginBottom: 12,
    },
    categoryButton: {
        marginBottom: 12,
        justifyContent: 'flex-start',
    },
    categoryButtonContent: {
        justifyContent: 'flex-start',
    },
    submitButton: {
        marginTop: 8,
        marginBottom: 24,
        paddingVertical: 6,
    },
});
