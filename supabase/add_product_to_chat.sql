-- Add product_id to messages table to support product-specific chats
ALTER TABLE messages ADD COLUMN IF NOT EXISTS product_id UUID REFERENCES products(id) ON DELETE SET NULL;

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_messages_product_id ON messages(product_id);

-- Update RLS policies if necessary (usually existing ones cover it if they are based on sender/receiver)
-- But let's ensure we can read messages with product_id
-- (Existing policies likely check sender_id or receiver_id, which is still valid)
