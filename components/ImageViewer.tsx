/**
 * Image Viewer Modal (Simple Version)
 * 
 * Full screen image viewer without gesture libraries
 */

import React, { useState } from 'react';
import {
    View,
    StyleSheet,
    Modal,
    Image,
    Dimensions,
    TouchableOpacity,
    FlatList,
    ScrollView
} from 'react-native';
import { Text } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ImageViewerProps {
    visible: boolean;
    images: string[];
    initialIndex?: number;
    onClose: () => void;
}

export default function ImageViewer({ visible, images, initialIndex = 0, onClose }: ImageViewerProps) {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);

    const renderImage = ({ item, index }: { item: string; index: number }) => {
        return (
            <View style={styles.imageContainer}>
                <ScrollView
                    maximumZoomScale={3}
                    minimumZoomScale={1}
                    showsHorizontalScrollIndicator={false}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContainer}
                >
                    <Image
                        source={{ uri: item }}
                        style={styles.image}
                        resizeMode="contain"
                    />
                </ScrollView>
            </View>
        );
    };

    return (
        <Modal
            visible={visible}
            transparent={false}
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <Ionicons name="close" size={28} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.counter}>
                        {currentIndex + 1} / {images.length}
                    </Text>
                    <View style={{ width: 44 }} />
                </View>

                <FlatList
                    data={images}
                    renderItem={renderImage}
                    keyExtractor={(item, index) => index.toString()}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    initialScrollIndex={initialIndex}
                    onMomentumScrollEnd={(event) => {
                        const newIndex = Math.round(
                            event.nativeEvent.contentOffset.x / SCREEN_WIDTH
                        );
                        setCurrentIndex(newIndex);
                    }}
                    getItemLayout={(data, index) => ({
                        length: SCREEN_WIDTH,
                        offset: SCREEN_WIDTH * index,
                        index,
                    })}
                />

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Pellizca para hacer zoom</Text>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 50,
        paddingBottom: 16,
        backgroundColor: 'rgba(0,0,0,0.7)',
    },
    closeButton: {
        padding: 8,
    },
    counter: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '500',
    },
    imageContainer: {
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT - 200,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    image: {
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT - 200,
    },
    footer: {
        padding: 16,
        backgroundColor: 'rgba(0,0,0,0.7)',
        alignItems: 'center',
    },
    footerText: {
        color: '#fff',
        fontSize: 14,
        opacity: 0.7,
    },
});
