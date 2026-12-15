-- The table was first created by hand on the hosted Neon database, so this is
-- idempotent: it is a no-op there and creates the table everywhere else.
CREATE TABLE IF NOT EXISTS "messages" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "message" TEXT NOT NULL,
    "source" TEXT DEFAULT 'website',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);
