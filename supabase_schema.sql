-- Run this query in your Supabase SQL Editor to set up the database schema

-- 1. Create the videos table (target_player column removed)
CREATE TABLE videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  youtube_id TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create the ratings table referencing the videos table
CREATE TABLE ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  "consistencyScore" INT NOT NULL CHECK ("consistencyScore" >= 1 AND "consistencyScore" <= 10),
  "anticipationScore" INT NOT NULL CHECK ("anticipationScore" >= 1 AND "anticipationScore" <= 10),
  "decisionMakingScore" INT NOT NULL CHECK ("decisionMakingScore" >= 1 AND "decisionMakingScore" <= 10),
  "mobilityScore" INT NOT NULL CHECK ("mobilityScore" >= 1 AND "mobilityScore" <= 10),
  "handSpeedScore" INT NOT NULL CHECK ("handSpeedScore" >= 1 AND "handSpeedScore" <= 10),
  "powerScore" INT NOT NULL CHECK ("powerScore" >= 1 AND "powerScore" <= 10),
  "varietyScore" INT NOT NULL CHECK ("varietyScore" >= 1 AND "varietyScore" <= 10),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies for videos table
CREATE POLICY "Allow public select on videos" ON videos FOR SELECT TO anon USING (true);
CREATE POLICY "Allow public insert on videos" ON videos FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow public update on videos" ON videos FOR UPDATE TO anon USING (true) WITH CHECK (true);

-- 5. RLS Policies for ratings table
CREATE POLICY "Allow public select on ratings" ON ratings FOR SELECT TO anon USING (true);
CREATE POLICY "Allow public insert on ratings" ON ratings FOR INSERT TO anon WITH CHECK (true);
