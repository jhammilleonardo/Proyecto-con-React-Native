-- Add columns for product rating
ALTER TABLE products ADD COLUMN IF NOT EXISTS average_rating NUMERIC DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS total_reviews INTEGER DEFAULT 0;

-- Function to calculate and update ratings (Product AND Seller)
CREATE OR REPLACE FUNCTION public.update_ratings()
RETURNS trigger AS $$
BEGIN
  DECLARE
    target_seller_id UUID;
    target_product_id UUID;
  BEGIN
    IF (TG_OP = 'DELETE') THEN
      target_seller_id := OLD.seller_id;
      target_product_id := OLD.product_id;
    ELSE
      target_seller_id := NEW.seller_id;
      target_product_id := NEW.product_id;
    END IF;

    -- Update Seller Reputation (Aggregate of all their reviews)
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

    -- Update Product Rating (Specific to product)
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
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger
DROP TRIGGER IF EXISTS on_review_change ON public.reviews;

CREATE TRIGGER on_review_change
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE PROCEDURE public.update_ratings();
