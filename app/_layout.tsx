/**
 * Root Layout
 * 
 * Sets up the AuthProvider and Expo Router navigation.
 * Wraps the entire app with necessary providers.
 */

import { Slot } from 'expo-router';
import { AuthProvider } from '../contexts/AuthContext';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
    return (
        <SafeAreaProvider>
            <PaperProvider>
                <AuthProvider>
                    <Slot />
                </AuthProvider>
            </PaperProvider>
        </SafeAreaProvider>
    );
}
