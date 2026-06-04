const PLAYLIST_ID = 'PLmgWy-WBe_51cNgT6ACZwSx_Jr-BLsKEb';
const FALLBACK_VIDEOS = [
  { id: 'dQw4w9WgXcQ', title: 'Never Gonna Give You Up' },
  { id: 'y6120Q5MgtY', title: 'Epic Trick Shots' },
  { id: 'F4k9_S9c7e0', title: 'Amazing Skills' },
  { id: '9pYyE64z16s', title: 'Satisfying Dominoes' },
  { id: '3pxnQ4_Z5Lg', title: 'Incredible Reaction' },
  { id: '_91hV6MpaZ8', title: 'Miniature Cooking' }
];

export async function fetchPlaylistVideos() {
  const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY;

  if (!apiKey || apiKey === 'your_youtube_api_key' || apiKey.trim() === '') {
    console.warn('VITE_YOUTUBE_API_KEY not set. Using fallback playlist videos.');
    return FALLBACK_VIDEOS.map(v => ({
      id: v.id,
      title: v.title,
      url: `https://www.youtube.com/shorts/${v.id}`,
      embedUrl: `https://www.youtube.com/embed/${v.id}`
    }));
  }

  try {
    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${PLAYLIST_ID}&key=${apiKey}`
    );

    if (!response.ok) {
      throw new Error(`YouTube API returned status: ${response.status}`);
    }

    const data = await response.json();
    return data.items.map(item => {
      const videoId = item.contentDetails?.videoId || item.snippet?.resourceId?.videoId;
      return {
        id: videoId,
        title: item.snippet?.title || 'YouTube Short',
        url: `https://www.youtube.com/shorts/${videoId}`,
        embedUrl: `https://www.youtube.com/embed/${videoId}`
      };
    });
  } catch (error) {
    console.error('Failed to fetch videos from YouTube API. Falling back to local data.', error);
    return FALLBACK_VIDEOS.map(v => ({
      id: v.id,
      title: v.title,
      url: `https://www.youtube.com/shorts/${v.id}`,
      embedUrl: `https://www.youtube.com/embed/${v.id}`
    }));
  }
}
