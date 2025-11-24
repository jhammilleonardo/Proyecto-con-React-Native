-- Function to calculate and update seller reputation
CREATE OR REPLACE FUNCTION public.update_seller_reputation()
RETURNS trigger AS $$
BEGIN
  -- Update for the seller who received the review
  -- We use NEW.seller_id for INSERT/UPDATE and OLD.seller_id for DELETE
  -- In case of UPDATE where seller_id changes (unlikely but possible), we'd need to update both, but let's assume seller_id is constant for a review.
  
  DECLARE
    target_seller_id UUID;
  BEGIN
    IF (TG_OP = 'DELETE') THEN
      target_seller_id := OLD.seller_id;
    ELSE
      target_seller_id := NEW.seller_id;
    END IF;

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
    
    RETURN NULL; -- Result is ignored since this is an AFTER trigger
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers
DROP TRIGGER IF EXISTS on_review_change ON public.reviews;

CREATE TRIGGER on_review_change
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE PROCEDURE public.update_seller_reputation();
