/**
 * Chat Screen
 * 
 * Real-time chat interface
 */

import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, FlatList, KeyboardAvoidingView, Platform, TextInput, TouchableOpacity } from 'react-native';
import { Text, Avatar, Surface, ActivityIndicator } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../services/supabase';

interface Message {
    id: string;
    content: string;
    sender_id: string;
    created_at: string;
    product_id?: string;
}

export default function ChatScreen() {
    const params = useLocalSearchParams();
    const id = params.id as string; // OTHER user's id
    const productId = params.productId as string | undefined;
    const productTitle = params.productTitle as string | undefined;

    const router = useRouter();
    const { user } = useAuth();
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [otherUser, setOtherUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const flatListRef = useRef<FlatList>(null);

    useEffect(() => {
        if (id && user) {
            fetchMessages();
            fetchOtherUser();
            subscribeToMessages();
        }
    }, [id, user]);

    const fetchOtherUser = async () => {
        const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', id)
            .single();
        setOtherUser(data);
    };

    const fetchMessages = async () => {
        let query = supabase
            .from('messages')
            .select('*')
            .or(`and(sender_id.eq.${user?.id},receiver_id.eq.${id}),and(sender_id.eq.${id},receiver_id.eq.${user?.id})`)
            .order('created_at', { ascending: true });

        if (productId) {
            query = query.eq('product_id', productId);
        } else {
            query = query.is('product_id', null);
        }

        const { data } = await query;
        if (data) setMessages(data);
        setLoading(false);
    };

    const subscribeToMessages = () => {
        const channel = supabase
            .channel(`chat:${id}:${productId || 'general'}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'messages',
                    filter: `receiver_id=eq.${user?.id}`,
                },
                (payload) => {
                    const isSameUser = payload.new.sender_id === id;
                    const isSameProduct = (payload.new.product_id === productId) ||
                        (!payload.new.product_id && !productId);

                    if (isSameUser && isSameProduct) {
                        setMessages((prev) => [...prev, payload.new as Message]);
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    };

    const sendMessage = async () => {
        if (!input.trim() || !user) return;

        const content = input.trim();
        setInput('');

        const tempId = Date.now().toString();
        const newMessage = {
            id: tempId,
            content,
            sender_id: user.id,
            receiver_id: id,
            product_id: productId || null,
            created_at: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, newMessage as Message]);

        const { error } = await supabase
            .from('messages')
            .insert([{
                content,
                sender_id: user.id,
                receiver_id: id,
                product_id: productId || null,
            }]);

        if (error) {
            console.error('Error sending message:', error);
            setMessages((prev) => prev.filter(msg => msg.id !== tempId));
        }
    };

    const renderItem = ({ item }: { item: Message }) => {
        const isMe = item.sender_id === user?.id;
        return (
            <View style={[styles.messageBubble, isMe ? styles.myMessage : styles.theirMessage]}>
                <Text style={[styles.messageText, isMe ? styles.myMessageText : styles.theirMessageText]}>
                    {item.content}
                </Text>
                <Text style={[styles.timeText, isMe ? styles.myTimeText : styles.theirTimeText]}>
                    {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
            </View>
        );
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        >
            <Surface style={styles.header} elevation={2}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <Avatar.Text
                    size={40}
                    label={otherUser?.full_name?.substring(0, 2).toUpperCase() || 'U'}
                    style={styles.avatar}
                />
                <Text style={styles.headerTitle}>{otherUser?.full_name || 'Chat'}</Text>
            </Surface>

            {productTitle && (
                <Surface style={styles.productBanner} elevation={1}>
                    <Ionicons name="pricetag-outline" size={16} color="#6200ee" />
                    <Text style={styles.productBannerText} numberOfLines={1}>
                        Consultando sobre: {decodeURIComponent(productTitle)}
                    </Text>
                </Surface>
            )}

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#6200ee" />
                </View>
            ) : (
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    renderItem={renderItem}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.listContent}
                    onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                />
            )}

            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    value={input}
                    onChangeText={setInput}
                    placeholder="Escribe un mensaje..."
                    placeholderTextColor="#999"
                />
                <TouchableOpacity onPress={sendMessage} style={styles.sendButton}>
                    <Ionicons name="send" size={24} color="#6200ee" />
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        paddingTop: 48,
        backgroundColor: '#fff',
        gap: 12,
    },
    avatar: {
        backgroundColor: '#6200ee',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    productBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: '#f0e7ff',
        gap: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#e0d4f7',
    },
    productBannerText: {
        fontSize: 14,
        color: '#6200ee',
        fontWeight: '500',
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: 16,
        paddingBottom: 20,
    },
    messageBubble: {
        maxWidth: '80%',
        padding: 12,
        borderRadius: 16,
        marginBottom: 8,
    },
    myMessage: {
        alignSelf: 'flex-end',
        backgroundColor: '#6200ee',
        borderBottomRightRadius: 4,
    },
    theirMessage: {
        alignSelf: 'flex-start',
        backgroundColor: '#fff',
        borderBottomLeftRadius: 4,
    },
    messageText: {
        fontSize: 16,
    },
    myMessageText: {
        color: '#fff',
    },
    theirMessageText: {
        color: '#333',
    },
    timeText: {
        fontSize: 10,
        marginTop: 4,
        alignSelf: 'flex-end',
    },
    myTimeText: {
        color: 'rgba(255,255,255,0.7)',
    },
    theirTimeText: {
        color: '#999',
    },
    inputContainer: {
        flexDirection: 'row',
        padding: 12,
        backgroundColor: '#fff',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#eee',
    },
    input: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 8,
        marginRight: 12,
        fontSize: 16,
        color: '#333',
    },
    sendButton: {
        padding: 8,
    },
});
