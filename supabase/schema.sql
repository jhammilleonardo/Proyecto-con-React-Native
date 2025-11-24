-- ============================================================================
-- QUAMTUM MARKETPLACE - DATABASE SCHEMA
-- ============================================================================
-- Digital marketplace for Cochabamba with Verification of Possession (VPP)
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. PROFILES TABLE
-- ============================================================================
-- Linked to auth.users, stores user metadata and reputation
-- ============================================================================

CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT,
    avatar_url TEXT,
    phone TEXT,
    location TEXT, -- City/neighborhood in Cochabamba
    bio TEXT,
    reputation_score DECIMAL(3, 2) DEFAULT 0.00 CHECK (reputation_score >= 0 AND reputation_score <= 5.00),
    total_reviews INTEGER DEFAULT 0,
    member_since TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster lookups
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_location ON profiles(location);

-- ============================================================================
-- 2. PRODUCTS TABLE
-- ============================================================================
-- Core marketplace items with VPP integration
-- ============================================================================

CREATE TYPE product_status AS ENUM ('active', 'sold', 'archived');
CREATE TYPE verification_status AS ENUM ('unverified', 'pending', 'verified', 'rejected');

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    seller_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    
    -- Product Details
    title TEXT NOT NULL CHECK (length(title) >= 5 AND length(title) <= 200),
    description TEXT NOT NULL CHECK (length(description) >= 20),
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0), -- MUST be visible, no hidden prices
    currency TEXT DEFAULT 'BOB' CHECK (currency IN ('BOB', 'USD')), -- Bolivianos or USD
    
    -- Categorization
    category TEXT NOT NULL,
    subcategory TEXT,
    location TEXT NOT NULL, -- Specific location in Cochabamba
    
    -- Media
    images JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of image URLs from Supabase Storage
    
    -- Status
    status product_status DEFAULT 'active',
    verification_status verification_status DEFAULT 'unverified',
    
    -- Metadata
    views INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_products_seller ON products(seller_id);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_location ON products(location);
CREATE INDEX idx_products_status ON products(status);
CREATE INDEX idx_products_verification ON products(verification_status);
CREATE INDEX idx_products_created ON products(created_at DESC);
CREATE INDEX idx_products_price ON products(price);

-- Full-text search index for title and description
CREATE INDEX idx_products_search ON products USING GIN (
    to_tsvector('spanish', coalesce(title, '') || ' ' || coalesce(description, ''))
);

-- ============================================================================
-- 3. VERIFICATION REQUESTS TABLE
-- ============================================================================
-- VPP (Verification of Possession) system
-- ============================================================================

CREATE TYPE verification_request_status AS ENUM ('pending', 'approved', 'rejected');

CREATE TABLE verification_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    
    -- VPP Challenge
    challenge_code TEXT NOT NULL UNIQUE, -- e.g., "VPP-L8X9KM2-A7F3"
    code_expires_at TIMESTAMPTZ NOT NULL,
    
    -- Proof Media
    proof_media_url TEXT NOT NULL, -- URL to video/photo in Supabase Storage
    media_type TEXT NOT NULL CHECK (media_type IN ('photo', 'video')),
    
    -- Verification Status
    status verification_request_status DEFAULT 'pending',
    verified_by UUID REFERENCES profiles(id), -- Admin who verified
    verified_at TIMESTAMPTZ,
    admin_notes TEXT, -- Reason for rejection or approval notes
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_verification_product ON verification_requests(product_id);
CREATE INDEX idx_verification_seller ON verification_requests(seller_id);
CREATE INDEX idx_verification_status ON verification_requests(status);
CREATE INDEX idx_verification_code ON verification_requests(challenge_code);

-- Ensure only one pending request per product at a time
CREATE UNIQUE INDEX idx_unique_pending_verification 
ON verification_requests(product_id) 
WHERE status = 'pending';

-- ============================================================================
-- 4. REVIEWS TABLE
-- ============================================================================
-- Seller reputation system
-- ============================================================================

CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Parties
    seller_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE SET NULL, -- Optional: which product was reviewed
    
    -- Review Content
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Prevent duplicate reviews
    CONSTRAINT unique_review UNIQUE (seller_id, reviewer_id, product_id)
);

-- Indexes
CREATE INDEX idx_reviews_seller ON reviews(seller_id);
CREATE INDEX idx_reviews_reviewer ON reviews(reviewer_id);
CREATE INDEX idx_reviews_rating ON reviews(rating);
CREATE INDEX idx_reviews_created ON reviews(created_at DESC);

-- ============================================================================
-- 5. TRIGGERS
-- ============================================================================
-- Automatic updates and business logic
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_verification_updated_at BEFORE UPDATE ON verification_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON reviews
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to update seller reputation when review is added/updated/deleted
CREATE OR REPLACE FUNCTION update_seller_reputation()
RETURNS TRIGGER AS $$
BEGIN
    -- Update reputation for the affected seller
    UPDATE profiles
    SET 
        reputation_score = (
            SELECT COALESCE(AVG(rating), 0)::DECIMAL(3,2)
            FROM reviews
            WHERE seller_id = COALESCE(NEW.seller_id, OLD.seller_id)
        ),
        total_reviews = (
            SELECT COUNT(*)
            FROM reviews
            WHERE seller_id = COALESCE(NEW.seller_id, OLD.seller_id)
        )
    WHERE id = COALESCE(NEW.seller_id, OLD.seller_id);
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_reputation_on_review_insert AFTER INSERT ON reviews
    FOR EACH ROW EXECUTE FUNCTION update_seller_reputation();

CREATE TRIGGER update_reputation_on_review_update AFTER UPDATE ON reviews
    FOR EACH ROW EXECUTE FUNCTION update_seller_reputation();

CREATE TRIGGER update_reputation_on_review_delete AFTER DELETE ON reviews
    FOR EACH ROW EXECUTE FUNCTION update_seller_reputation();

-- Function to update product verification status when verification is approved
CREATE OR REPLACE FUNCTION update_product_verification()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
        UPDATE products
        SET verification_status = 'verified'
        WHERE id = NEW.product_id;
    ELSIF NEW.status = 'rejected' AND OLD.status != 'rejected' THEN
        UPDATE products
        SET verification_status = 'rejected'
        WHERE id = NEW.product_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_product_on_verification AFTER UPDATE ON verification_requests
    FOR EACH ROW EXECUTE FUNCTION update_product_verification();

-- Function to automatically create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', '')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile automatically when user signs up
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- PROFILES POLICIES
-- ----------------------------------------------------------------------------

-- Anyone can view profiles (for seller info)
CREATE POLICY "Public profiles are viewable by everyone"
    ON profiles FOR SELECT
    USING (true);

-- Users can insert their own profile (triggered on signup)
CREATE POLICY "Users can insert their own profile"
    ON profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Users can delete their own profile
CREATE POLICY "Users can delete own profile"
    ON profiles FOR DELETE
    USING (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- PRODUCTS POLICIES
-- ----------------------------------------------------------------------------

-- Anyone can view active products
CREATE POLICY "Active products are viewable by everyone"
    ON products FOR SELECT
    USING (status = 'active' OR seller_id = auth.uid());

-- Authenticated users can create products
CREATE POLICY "Authenticated users can create products"
    ON products FOR INSERT
    WITH CHECK (auth.uid() = seller_id);

-- Sellers can update their own products
CREATE POLICY "Sellers can update own products"
    ON products FOR UPDATE
    USING (auth.uid() = seller_id)
    WITH CHECK (auth.uid() = seller_id);

-- Sellers can delete their own products
CREATE POLICY "Sellers can delete own products"
    ON products FOR DELETE
    USING (auth.uid() = seller_id);

-- ----------------------------------------------------------------------------
-- VERIFICATION REQUESTS POLICIES
-- ----------------------------------------------------------------------------

-- Sellers can view their own verification requests
-- Admins can view all (handled in application logic with service role)
CREATE POLICY "Users can view own verification requests"
    ON verification_requests FOR SELECT
    USING (auth.uid() = seller_id);

-- Sellers can create verification requests for their products
CREATE POLICY "Sellers can create verification requests"
    ON verification_requests FOR INSERT
    WITH CHECK (
        auth.uid() = seller_id AND
        EXISTS (
            SELECT 1 FROM products
            WHERE id = product_id AND seller_id = auth.uid()
        )
    );

-- Only admins can update verification requests (handled via service role key)
-- No public UPDATE policy - prevents users from approving their own verifications

-- ----------------------------------------------------------------------------
-- REVIEWS POLICIES
-- ----------------------------------------------------------------------------

-- Anyone can view reviews
CREATE POLICY "Reviews are viewable by everyone"
    ON reviews FOR SELECT
    USING (true);

-- Authenticated users can create reviews
CREATE POLICY "Authenticated users can create reviews"
    ON reviews FOR INSERT
    WITH CHECK (
        auth.uid() = reviewer_id AND
        auth.uid() != seller_id -- Can't review yourself
    );

-- Reviewers can update their own reviews
CREATE POLICY "Reviewers can update own reviews"
    ON reviews FOR UPDATE
    USING (auth.uid() = reviewer_id)
    WITH CHECK (auth.uid() = reviewer_id);

-- Reviewers can delete their own reviews
CREATE POLICY "Reviewers can delete own reviews"
    ON reviews FOR DELETE
    USING (auth.uid() = reviewer_id);

-- ============================================================================
-- 7. STORAGE BUCKETS (Execute these in Supabase Dashboard or via API)
-- ============================================================================

-- Create storage buckets (run these via Supabase dashboard or SDK):
-- 
-- Bucket 1: product-images (public)
-- - Max file size: 5MB
-- - Allowed types: image/jpeg, image/png, image/webp
--
-- Bucket 2: verification-media (private, only accessible by owner and admins)
-- - Max file size: 50MB
-- - Allowed types: image/jpeg, image/png, video/mp4, video/quicktime
--
-- Bucket 3: avatars (public)
-- - Max file size: 2MB
-- - Allowed types: image/jpeg, image/png, image/webp

-- ============================================================================
-- 8. SEED DATA (Optional - for development/testing)
-- ============================================================================

-- Insert some sample categories (you can adjust these)
-- This is optional; categories can be handled in the app constants

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================
 
 - -   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 - -   6 .   S T O R A G E   B U C K E T S  
 - -   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 - -   S e t   u p   s t o r a g e   f o r   p r o d u c t   i m a g e s  
 - -   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
  
 - -   C r e a t e   a   n e w   b u c k e t   f o r   p r o d u c t   i m a g e s   i f   i t   d o e s n ' t   e x i s t  
 I N S E R T   I N T O   s t o r a g e . b u c k e t s   ( i d ,   n a m e ,   p u b l i c )  
 V A L U E S   ( ' p r o d u c t - i m a g e s ' ,   ' p r o d u c t - i m a g e s ' ,   t r u e )  
 O N   C O N F L I C T   ( i d )   D O   N O T H I N G ;  
  
 - -   P o l i c y :   A n y o n e   c a n   v i e w   i m a g e s  
 C R E A T E   P O L I C Y   " P u b l i c   A c c e s s "  
 O N   s t o r a g e . o b j e c t s   F O R   S E L E C T  
 U S I N G   (   b u c k e t _ i d   =   ' p r o d u c t - i m a g e s '   ) ;  
  
 - -   P o l i c y :   A u t h e n t i c a t e d   u s e r s   c a n   u p l o a d   i m a g e s  
 C R E A T E   P O L I C Y   " A u t h e n t i c a t e d   u s e r s   c a n   u p l o a d   i m a g e s "  
 O N   s t o r a g e . o b j e c t s   F O R   I N S E R T  
 W I T H   C H E C K   (  
         b u c k e t _ i d   =   ' p r o d u c t - i m a g e s '    
         A N D   a u t h . r o l e ( )   =   ' a u t h e n t i c a t e d '  
 ) ;  
  
 - -   P o l i c y :   U s e r s   c a n   u p d a t e   t h e i r   o w n   i m a g e s  
 C R E A T E   P O L I C Y   " U s e r s   c a n   u p d a t e   o w n   i m a g e s "  
 O N   s t o r a g e . o b j e c t s   F O R   U P D A T E  
 U S I N G   (  
         b u c k e t _ i d   =   ' p r o d u c t - i m a g e s '    
         A N D   a u t h . u i d ( )   =   o w n e r  
 ) ;  
  
 - -   P o l i c y :   U s e r s   c a n   d e l e t e   t h e i r   o w n   i m a g e s  
 C R E A T E   P O L I C Y   " U s e r s   c a n   d e l e t e   o w n   i m a g e s "  
 O N   s t o r a g e . o b j e c t s   F O R   D E L E T E  
 U S I N G   (  
         b u c k e t _ i d   =   ' p r o d u c t - i m a g e s '    
         A N D   a u t h . u i d ( )   =   o w n e r  
 ) ;  
  
 - -   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 - -   7 .   M E S S A G E S   T A B L E  
 - -   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 - -   R e a l - t i m e   c h a t   s y s t e m  
 - -   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
  
 C R E A T E   T A B L E   m e s s a g e s   (  
         i d   U U I D   P R I M A R Y   K E Y   D E F A U L T   u u i d _ g e n e r a t e _ v 4 ( ) ,  
         s e n d e r _ i d   U U I D   N O T   N U L L   R E F E R E N C E S   p r o f i l e s ( i d )   O N   D E L E T E   C A S C A D E ,  
         r e c e i v e r _ i d   U U I D   N O T   N U L L   R E F E R E N C E S   p r o f i l e s ( i d )   O N   D E L E T E   C A S C A D E ,  
         p r o d u c t _ i d   U U I D   R E F E R E N C E S   p r o d u c t s ( i d )   O N   D E L E T E   S E T   N U L L ,   - -   O p t i o n a l   c o n t e x t  
         c o n t e n t   T E X T   N O T   N U L L   C H E C K   ( l e n g t h ( c o n t e n t )   >   0 ) ,  
         i s _ r e a d   B O O L E A N   D E F A U L T   F A L S E ,  
         c r e a t e d _ a t   T I M E S T A M P T Z   D E F A U L T   N O W ( )  
 ) ;  
  
 - -   I n d e x e s  
 C R E A T E   I N D E X   i d x _ m e s s a g e s _ s e n d e r   O N   m e s s a g e s ( s e n d e r _ i d ) ;  
 C R E A T E   I N D E X   i d x _ m e s s a g e s _ r e c e i v e r   O N   m e s s a g e s ( r e c e i v e r _ i d ) ;  
 C R E A T E   I N D E X   i d x _ m e s s a g e s _ p r o d u c t   O N   m e s s a g e s ( p r o d u c t _ i d ) ;  
 C R E A T E   I N D E X   i d x _ m e s s a g e s _ c r e a t e d   O N   m e s s a g e s ( c r e a t e d _ a t   D E S C ) ;  
  
 - -   R L S   P o l i c i e s  
 A L T E R   T A B L E   m e s s a g e s   E N A B L E   R O W   L E V E L   S E C U R I T Y ;  
  
 - -   U s e r s   c a n   v i e w   m e s s a g e s   t h e y   s e n t   o r   r e c e i v e d  
 C R E A T E   P O L I C Y   " U s e r s   c a n   v i e w   o w n   m e s s a g e s "  
 O N   m e s s a g e s   F O R   S E L E C T  
 U S I N G   (  
         a u t h . u i d ( )   =   s e n d e r _ i d   O R   a u t h . u i d ( )   =   r e c e i v e r _ i d  
 ) ;  
  
 - -   U s e r s   c a n   s e n d   m e s s a g e s  
 C R E A T E   P O L I C Y   " U s e r s   c a n   i n s e r t   m e s s a g e s "  
 O N   m e s s a g e s   F O R   I N S E R T  
 W I T H   C H E C K   (  
         a u t h . u i d ( )   =   s e n d e r _ i d  
 ) ;  
  
 - -   U s e r s   c a n   u p d a t e   m e s s a g e   s t a t u s   ( m a r k   a s   r e a d )   i f   t h e y   a r e   t h e   r e c e i v e r  
 C R E A T E   P O L I C Y   " R e c e i v e r s   c a n   u p d a t e   m e s s a g e   s t a t u s "  
 O N   m e s s a g e s   F O R   U P D A T E  
 U S I N G   (  
         a u t h . u i d ( )   =   r e c e i v e r _ i d  
 ) ;  
 