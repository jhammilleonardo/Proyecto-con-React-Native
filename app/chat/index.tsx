/**
 * Chat List Screen
 * 
 * Displays a list of active conversations
 */

import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text, Avatar, Surface, Divider } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../services/supabase';
import { Ionicons } from '@expo/vector-icons';

interface Conversation {
    userId: string;
    userName: string;
    userAvatar: string | null;
    lastMessage: string;
    timestamp: string;
    unreadCount: number;
}

export default function ChatListScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) {
            fetchConversations();
        }
    }, [user]);

    const fetchConversations = async () => {
        try {
            // Fetch all messages where user is sender or receiver
            const { data: messages, error } = await supabase
                .from('messages')
                .select(`
                    *,
                    sender:sender_id(full_name, avatar_url),
                    receiver:receiver_id(full_name, avatar_url)
                `)
                .or(`sender_id.eq.${user?.id},receiver_id.eq.${user?.id}`)
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Process messages to group by conversation
            const conversationMap = new Map<string, Conversation>();

            messages?.forEach((msg: any) => {
                const isMe = msg.sender_id === user?.id;
                const otherId = isMe ? msg.receiver_id : msg.sender_id;
                const otherUser = isMe ? msg.receiver : msg.sender;

                if (!conversationMap.has(otherId)) {
                    conversationMap.set(otherId, {
                        userId: otherId,
                        userName: otherUser?.full_name || 'Usuario',
                        userAvatar: otherUser?.avatar_url,
                        lastMessage: msg.content,
                        timestamp: msg.created_at,
                        unreadCount: !isMe && !msg.is_read ? 1 : 0,
                    });
                } else {
                    // Update unread count if needed
                    if (!isMe && !msg.is_read) {
                        const conv = conversationMap.get(otherId)!;
                        conv.unreadCount += 1;
                        conversationMap.set(otherId, conv);
                    }
                }
            });

            setConversations(Array.from(conversationMap.values()));
        } catch (error) {
            console.error('Error fetching conversations:', error);
        } finally {
            setLoading(false);
        }
    };

    const renderItem = ({ item }: { item: Conversation }) => (
        <TouchableOpacity onPress={() => router.push(`/chat/${item.userId}`)}>
            <Surface style={styles.item} elevation={1}>
                <Avatar.Text
                    size={50}
                    label={item.userName.substring(0, 2).toUpperCase()}
                    style={styles.avatar}
                />
                <View style={styles.info}>
                    <View style={styles.header}>
                        <Text style={styles.name}>{item.userName}</Text>
                        <Text style={styles.time}>
                            {new Date(item.timestamp).toLocaleDateString()}
                        </Text>
                    </View>
                    <View style={styles.footer}>
                        <Text style={styles.message} numberOfLines={1}>
                            {item.lastMessage}
                        </Text>
                        {item.unreadCount > 0 && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{item.unreadCount}</Text>
                            </View>
                        )}
                    </View>
                </View>
            </Surface>
        </TouchableOpacity>
    );

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#6200ee" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.screenTitle}>Mensajes</Text>
            {conversations.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Ionicons name="chatbubbles-outline" size={64} color="#ccc" />
                    <Text style={styles.emptyText}>No tienes mensajes aún</Text>
                </View>
            ) : (
                <FlatList
                    data={conversations}
                    renderItem={renderItem}
                    keyExtractor={(item) => item.userId}
                    contentContainerStyle={styles.listContent}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        padding: 16,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    screenTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 16,
    },
    listContent: {
        paddingBottom: 20,
    },
    item: {
        flexDirection: 'row',
        padding: 16,
        backgroundColor: '#fff',
        borderRadius: 12,
        marginBottom: 12,
        alignItems: 'center',
    },
    avatar: {
        backgroundColor: '#6200ee',
    },
    info: {
        flex: 1,
        marginLeft: 16,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    name: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
    time: {
        fontSize: 12,
        color: '#888',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    message: {
        fontSize: 14,
        color: '#666',
        flex: 1,
        marginRight: 8,
    },
    badge: {
        backgroundColor: '#ff9800',
        borderRadius: 10,
        minWidth: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 6,
    },
    badgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 100,
    },
    emptyText: {
        marginTop: 16,
        fontSize: 16,
        color: '#888',
    },
});
