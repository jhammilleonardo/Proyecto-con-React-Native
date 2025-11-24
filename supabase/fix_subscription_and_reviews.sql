-- Fix missing subscription_tier column and duplicate review constraints
-- Run this in Supabase SQL Editor

-- 1. Add subscription_tier to profiles if missing
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS subscription_tier TEXT DEFAULT 'FREE' CHECK (subscription_tier IN ('FREE', 'PREMIUM'));

-- 2. Fix the unique review constraint to allow one review per user per product
-- Drop old constraint if exists
ALTER TABLE reviews DROP CONSTRAINT IF EXISTS unique_review;

-- Add new constraint: one review per reviewer per product (allows reviewing different products)
ALTER TABLE reviews ADD CONSTRAINT unique_review_per_product 
  UNIQUE (reviewer_id, product_id);
