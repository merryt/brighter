import { createClient } from '@supabase/supabase-js';

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Clean up URL if it contains /rest/v1/ or trailing slashes (common configuration mistake)
const supabaseUrl = rawSupabaseUrl 
  ? rawSupabaseUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '')
  : null;

export const supabase = (supabaseUrl && supabaseAnonKey && supabaseUrl !== 'your_supabase_project_url')
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const isSupabaseConfigured = () => !!supabase;

const LOCAL_VIDEOS_KEY = 'brighter_videos_fallback';
const LOCAL_RATINGS_KEY = 'brighter_ratings_fallback';

// Sync playlist items with Database videos table
export async function syncVideosWithPlaylist(playlistVideos) {
  if (!isSupabaseConfigured()) {
    let localVideos = JSON.parse(localStorage.getItem(LOCAL_VIDEOS_KEY) || '[]');
    
    playlistVideos.forEach(pv => {
      if (!localVideos.some(lv => lv.youtube_id === pv.id)) {
        localVideos.push({
          id: `local-${pv.id}`,
          youtube_id: pv.id,
          title: pv.title,
          url: pv.url,
          created_at: new Date().toISOString()
        });
      }
    });
    localStorage.setItem(LOCAL_VIDEOS_KEY, JSON.stringify(localVideos));
    return localVideos;
  }

  // Get existing videos from Supabase
  const { data: existingVideos, error: fetchError } = await supabase
    .from('videos')
    .select('*');

  if (fetchError) throw fetchError;

  // Filter missing playlist videos
  const missingVideos = playlistVideos.filter(
    pv => !existingVideos.some(ev => ev.youtube_id === pv.id)
  );

  if (missingVideos.length > 0) {
    const insertPayloads = missingVideos.map(pv => ({
      youtube_id: pv.id,
      title: pv.title,
      url: pv.url
    }));

    const { data: inserted, error: insertError } = await supabase
      .from('videos')
      .insert(insertPayloads)
      .select();

    if (insertError) throw insertError;
    return [...existingVideos, ...inserted];
  }

  return existingVideos;
}

// Submit score rating
export async function submitRanking(rankingData) {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase
      .from('ratings')
      .insert([rankingData])
      .select();

    if (error) throw error;
    return data;
  } else {
    const current = JSON.parse(localStorage.getItem(LOCAL_RATINGS_KEY) || '[]');
    const newRecord = {
      id: Math.random().toString(36).substr(2, 9),
      ...rankingData,
      created_at: new Date().toISOString()
    };
    current.push(newRecord);
    localStorage.setItem(LOCAL_RATINGS_KEY, JSON.stringify(current));
    return [newRecord];
  }
}

// Fetch all ratings
export async function getRankings() {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase
      .from('ratings')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  } else {
    return JSON.parse(localStorage.getItem(LOCAL_RATINGS_KEY) || '[]');
  }
}
