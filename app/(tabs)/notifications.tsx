/**
 * Notifications/Messages Screen
 * 
 * Shows active chat conversations with latest message preview
 */

import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { Text, Avatar, Surface, Badge, ActivityIndicator } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../services/supabase';

interface Conversation {
    id: string;
    productId?: string;
    productTitle?: string;
    productImage?: string;
    otherUser: {
        id: string;
        full_name: string;
        avatar_url?: string;
    };
    lastMessage: {
        content: string;
        created_at: string;
        sender_id: string;
    };
    unreadCount: number;
}

export default function NotificationsScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        if (user) {
            fetchConversations();
            subscribeToNewMessages();
        }
    }, [user]);

    const fetchConversations = async () => {
        if (!user) return;

        try {
            // Get all messages where user is involved
            const { data: messages, error } = await supabase
                .from('messages')
                .select('*')
                .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Group by conversation partner AND product
            const conversationMap = new Map<string, any>();

            for (const msg of messages || []) {
                const otherUserId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
                const msgProductId = msg.product_id || 'general';
                const key = `${otherUserId}_${msgProductId}`;

                if (!conversationMap.has(key)) {
                    conversationMap.set(key, {
                        id: otherUserId,
                        productId: msg.product_id,
                        lastMessage: msg,
                        unreadCount: 0,
                    });
                }

                // Count unread (messages TO me that are not read)
                if (msg.receiver_id === user.id && !msg.is_read) {
                    conversationMap.get(key).unreadCount++;
                }
            }

            // Fetch user details AND product details
            const conversationKeys = Array.from(conversationMap.keys());
            if (conversationKeys.length > 0) {
                const userIds = Array.from(new Set(Array.from(conversationMap.values()).map(c => c.id)));
                const productIds = Array.from(new Set(Array.from(conversationMap.values()).map(c => c.productId).filter(id => id)));

                const { data: profiles } = await supabase
                    .from('profiles')
                    .select('id, full_name, avatar_url')
                    .in('id', userIds);

                let products: any[] = [];
                if (productIds.length > 0) {
                    const { data: productsData } = await supabase
                        .from('products')
                        .select('id, title, images')
                        .in('id', productIds);
                    products = productsData || [];
                }

                const conversationsData: Conversation[] = conversationKeys.map(key => {
                    const conv = conversationMap.get(key);
                    const profile = profiles?.find(p => p.id === conv.id);
                    const product = products?.find(p => p.id === conv.productId);

                    return {
                        id: conv.id, // User ID
                        productId: conv.productId,
                        productTitle: product?.title,
                        productImage: product?.images ? JSON.parse(product.images)[0] : null,
                        otherUser: profile || { id: conv.id, full_name: 'Usuario' },
                        lastMessage: conv.lastMessage,
                        unreadCount: conv.unreadCount,
                    };
                });

                setConversations(conversationsData);
            } else {
                setConversations([]);
            }
        } catch (error) {
            console.error('Error fetching conversations:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const subscribeToNewMessages = () => {
        const channel = supabase
            .channel('notifications')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'messages',
                    filter: `receiver_id=eq.${user?.id}`,
                },
                () => {
                    fetchConversations();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    };

    const handleRefresh = () => {
        setRefreshing(true);
        fetchConversations();
    };

    const renderConversation = ({ item }: { item: Conversation }) => {
        const isUnread = item.unreadCount > 0;
        const isFromMe = item.lastMessage.sender_id === user?.id;
        const timeAgo = getTimeAgo(item.lastMessage.created_at);

        const handlePress = () => {
            let url = `/chat/${item.id}`;
            if (item.productId) {
                url += `?productId=${item.productId}&productTitle=${encodeURIComponent(item.productTitle || '')}`;
            }
            router.push(url as any);
        };

        return (
            <TouchableOpacity onPress={handlePress}>
                <Surface style={styles.conversationItem} elevation={isUnread ? 2 : 0}>
                    <Avatar.Text
                        size={50}
                        label={item.otherUser.full_name?.substring(0, 2).toUpperCase() || 'U'}
                        style={styles.avatar}
                    />
                    <View style={styles.conversationContent}>
                        <View style={styles.conversationHeader}>
                            <Text style={[styles.userName, isUnread && styles.unreadText]}>
                                {item.otherUser.full_name}
                            </Text>
                            <Text style={styles.time}>{timeAgo}</Text>
                        </View>

                        {item.productTitle && (
                            <View style={styles.productBadge}>
                                <Ionicons name="pricetag-outline" size={12} color="#6200ee" />
                                <Text style={styles.productBadgeText} numberOfLines={1}>
                                    {item.productTitle}
                                </Text>
                            </View>
                        )}

                        <View style={styles.messageRow}>
                            <Text style={[styles.lastMessage, isUnread && styles.unreadText]} numberOfLines={1}>
                                {isFromMe && 'Tú: '}
                                {item.lastMessage.content}
                            </Text>
                            {isUnread && (
                                <Badge style={styles.badge}>{item.unreadCount}</Badge>
                            )}
                        </View>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#ccc" />
                </Surface>
            </TouchableOpacity>
        );
    };

    const getTimeAgo = (timestamp: string) => {
        const now = new Date();
        const then = new Date(timestamp);
        const diffMs = now.getTime() - then.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Ahora';
        if (diffMins < 60) return `${diffMins}m`;
        if (diffHours < 24) return `${diffHours}h`;
        if (diffDays < 7) return `${diffDays}d`;
        return then.toLocaleDateString();
    };

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#6200ee" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <FlatList
                data={conversations}
                renderItem={renderConversation}
                keyExtractor={(item) => item.id}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="chatbubbles-outline" size={64} color="#ccc" />
                        <Text style={styles.emptyText}>No tienes conversaciones</Text>
                        <Text style={styles.emptyHint}>
                            Contacta a un vendedor desde los productos
                        </Text>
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
    },
    conversationItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    avatar: {
        backgroundColor: '#6200ee',
        marginRight: 12,
    },
    conversationContent: {
        flex: 1,
    },
    conversationHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    userName: {
        fontSize: 16,
        color: '#333',
        fontWeight: '500',
    },
    unreadText: {
        fontWeight: 'bold',
        color: '#000',
    },
    time: {
        fontSize: 12,
        color: '#999',
    },
    productBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f0e7ff',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        alignSelf: 'flex-start',
        marginBottom: 4,
        gap: 4,
    },
    productBadgeText: {
        fontSize: 12,
        color: '#6200ee',
        fontWeight: '500',
    },
    messageRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    lastMessage: {
        fontSize: 14,
        color: '#666',
        flex: 1,
    },
    badge: {
        backgroundColor: '#6200ee',
        marginLeft: 8,
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 100,
        paddingHorizontal: 40,
    },
    emptyText: {
        fontSize: 18,
        color: '#666',
        marginTop: 16,
        fontWeight: '500',
    },
    emptyHint: {
        fontSize: 14,
        color: '#999',
        marginTop: 8,
        textAlign: 'center',
    },
});
