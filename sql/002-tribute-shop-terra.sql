-- Run in Neon BEFORE deploying the updated application.
-- This migration extends the existing, working Shop API tables.
-- It does not replace the older subscription tables from 001-tribute.sql.
BEGIN;

ALTER TABLE aw_tribute_shop_sessions
    ADD COLUMN IF NOT EXISTS product_code text NOT NULL DEFAULT 'aero-ea';

-- Every pre-migration Shop API order was restricted to Aero.
-- New application code explicitly supplies the product for every new order.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'aw_tribute_shop_sessions'::regclass
          AND conname = 'aw_tribute_shop_sessions_product_code_check'
    ) THEN
        ALTER TABLE aw_tribute_shop_sessions
            ADD CONSTRAINT aw_tribute_shop_sessions_product_code_check
            CHECK (product_code IN ('aero-ea', 'terra-ea'));
    END IF;
END $$;

COMMIT;
