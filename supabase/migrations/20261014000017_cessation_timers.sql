CREATE TABLE IF NOT EXISTS cessation_timers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  icon_name TEXT,
  unit_label TEXT NOT NULL DEFAULT 'units' CHECK (char_length(unit_label) BETWEEN 1 AND 30),
  daily_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (daily_amount >= 0),
  cost_per_unit NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (cost_per_unit >= 0),
  currency_symbol TEXT NOT NULL DEFAULT '£' CHECK (char_length(currency_symbol) BETWEEN 1 AND 3),
  quit_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cessation_timers_user ON cessation_timers(user_id, status, sort_order);

ALTER TABLE cessation_timers ENABLE ROW LEVEL SECURITY;

CREATE POLICY cessation_timers_policy ON cessation_timers
  FOR ALL USING (auth.uid() = user_id);
