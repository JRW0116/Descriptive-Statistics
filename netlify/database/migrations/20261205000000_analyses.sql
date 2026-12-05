CREATE TABLE analyses (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, owner_id text NOT NULL, owner_email text NOT NULL, data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX analyses_owner_created ON analyses (owner_id,created_at DESC);
