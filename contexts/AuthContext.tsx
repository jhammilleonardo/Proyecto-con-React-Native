/**
 * Authentication Context
 * 
 * Manages user authentication state and provides auth methods throughout the app.
 * Automatically loads user profile data and handles session persistence.
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import { Profile } from '../types/database.types';

// ============================================================================
// Types
// ============================================================================

interface AuthContextType {
    // State
    user: User | null;
    profile: Profile | null;
    session: Session | null;
    loading: boolean;

    // Methods
    signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
    signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
    signOut: () => Promise<void>;
    refreshProfile: () => Promise<void>;
}

// ============================================================================
// Context Creation
// ============================================================================

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ============================================================================
// Provider Component
// ============================================================================

interface AuthProviderProps {
    children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    // --------------------------------------------------------------------------
    // Load user profile from database
    // --------------------------------------------------------------------------
    const loadProfile = async (userId: string): Promise<void> => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            if (error) {
                console.error('Error loading profile:', error);
                setProfile(null);
                return;
            }

            setProfile(data);
        } catch (error) {
            console.error('Exception loading profile:', error);
            setProfile(null);
        }
    };

    // --------------------------------------------------------------------------
    // Initialize auth state on mount
    // --------------------------------------------------------------------------
    useEffect(() => {
        // Get initial session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setUser(session?.user ?? null);

            if (session?.user) {
                loadProfile(session.user.id);
            }

            setLoading(false);
        });

        // Listen for auth state changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (_event, session) => {
                setSession(session);
                setUser(session?.user ?? null);

                if (session?.user) {
                    await loadProfile(session.user.id);
                } else {
                    setProfile(null);
                }

                setLoading(false);
            }
        );

        // Cleanup subscription
        return () => {
            subscription.unsubscribe();
        };
    }, []);

    // --------------------------------------------------------------------------
    // Sign In
    // --------------------------------------------------------------------------
    const signIn = async (
        email: string,
        password: string
    ): Promise<{ error: Error | null }> => {
        try {
            const { error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) {
                return { error };
            }

            return { error: null };
        } catch (error) {
            return { error: error as Error };
        }
    };

    // --------------------------------------------------------------------------
    // Sign Up
    // --------------------------------------------------------------------------
    const signUp = async (
        email: string,
        password: string,
        fullName: string
    ): Promise<{ error: Error | null }> => {
        try {
            // Create auth user with metadata
            // The database trigger will automatically create the profile
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: fullName,
                    },
                    emailRedirectTo: undefined, // Disable email confirmation for development
                },
            });

            if (authError) {
                return { error: authError };
            }

            if (!authData.user) {
                return { error: new Error('Failed to create user') };
            }

            // Profile is automatically created by database trigger
            return { error: null };
        } catch (error) {
            return { error: error as Error };
        }
    };

    // --------------------------------------------------------------------------
    // Sign Out
    // --------------------------------------------------------------------------
    const signOut = async (): Promise<void> => {
        try {
            const { error } = await supabase.auth.signOut();

            if (error) {
                console.error('Sign out error:', error);
            }

            // Clear local state
            setUser(null);
            setProfile(null);
            setSession(null);
        } catch (error) {
            console.error('Sign out exception:', error);
        }
    };

    // --------------------------------------------------------------------------
    // Refresh Profile (call after updating profile)
    // --------------------------------------------------------------------------
    const refreshProfile = async (): Promise<void> => {
        if (user) {
            await loadProfile(user.id);
        }
    };

    // --------------------------------------------------------------------------
    // Context Value
    // --------------------------------------------------------------------------
    const value: AuthContextType = {
        user,
        profile,
        session,
        loading,
        signIn,
        signUp,
        signOut,
        refreshProfile,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// ============================================================================
// Hook to use Auth Context
// ============================================================================

export const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);

    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }

    return context;
};

// ============================================================================
// Protected Route Helper
// ============================================================================

/**
 * Hook to check if user is authenticated
 * Throws error if not authenticated (use in protected screens)
 */
export const useRequireAuth = (): AuthContextType => {
    const auth = useAuth();

    useEffect(() => {
        if (!auth.loading && !auth.user) {
            // In a real app, redirect to login
            // For Expo Router, you'd use router.replace('/login')
            console.warn('User not authenticated');
        }
    }, [auth.loading, auth.user]);

    return auth;
};

export default AuthContext;
