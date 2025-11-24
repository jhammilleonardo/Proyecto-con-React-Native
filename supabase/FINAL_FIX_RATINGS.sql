-- ============================================================================
-- COMPLETE DATABASE FIX FOR QUAMTUM MARKETPLACE
-- ============================================================================
-- This script fixes product ratings to be individual per product,
-- not shared across all products
-- ============================================================================

-- 1. Add product rating columns (if not exists)
ALTER TABLE products ADD COLUMN IF NOT EXISTS average_rating NUMERIC DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS total_reviews INTEGER DEFAULT 0;

-- 2. Create or replace the rating update function
CREATE OR REPLACE FUNCTION public.update_ratings()
RETURNS trigger AS $$
DECLARE
  target_seller_id UUID;
  target_product_id UUID;
BEGIN
  -- Get the IDs we need to update
  IF (TG_OP = 'DELETE') THEN
    target_seller_id := OLD.seller_id;
    target_product_id := OLD.product_id;
  ELSE
    target_seller_id := NEW.seller_id;
    target_product_id := NEW.product_id;
  END IF;

  -- Update SELLER reputation (average of ALL their reviews)
  UPDATE public.profiles
  SET 
    reputation_score = (
      SELECT COALESCE(AVG(rating), 0)
      FROM public.reviews
      WHERE seller_id = target_seller_id
    ),
    total_reviews = (
      SELECT COUNT(*)
      FROM public.reviews
      WHERE seller_id = target_seller_id
    )
  WHERE id = target_seller_id;

  -- Update PRODUCT rating (average of reviews for THIS specific product only)
  IF target_product_id IS NOT NULL THEN
    UPDATE public.products
    SET 
      average_rating = (
        SELECT COALESCE(AVG(rating), 0)
        FROM public.reviews
        WHERE product_id = target_product_id
      ),
      total_reviews = (
        SELECT COUNT(*)
        FROM public.reviews
        WHERE product_id = target_product_id
      )
    WHERE id = target_product_id;
  END IF;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Recreate the trigger
DROP TRIGGER IF EXISTS on_review_change ON public.reviews;

CREATE TRIGGER on_review_change
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE PROCEDURE public.update_ratings();

-- ============================================================================
-- VERIFICATION: Check if everything is set up correctly
-- ============================================================================

-- You can run these queries to verify:
-- SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'products' AND column_name IN ('average_rating', 'total_reviews');
-- SELECT * FROM products LIMIT 1;
