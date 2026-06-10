import React, { useState, useEffect, useRef } from 'react';
import { fetchPlaylistVideos } from './services/youtube';
import { getRankings, syncVideosWithPlaylist, isSupabaseConfigured } from './lib/supabase';
import VideoCard from './components/VideoCard';
import { Award, Database, RefreshCw, Tv, Play, ChevronRight, ListVideo } from 'lucide-react';

export default function App() {
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [rankings, setRankings] = useState([]);
  const [locallyRatedIds, setLocallyRatedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbConfigured, setDbConfigured] = useState(false);
  const [showPlaylist, setShowPlaylist] = useState(false);

  const statsRef = useRef(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const isConfigured = isSupabaseConfigured();
      setDbConfigured(isConfigured);

      // Load locally rated flags from localStorage
      const localFlags = JSON.parse(localStorage.getItem('brighter_rated_videos') || '[]');
      setLocallyRatedIds(localFlags);

      // 1. Fetch from YouTube
      const playlistVideos = await fetchPlaylistVideos();

      // 2. Sync with videos table in database
      const syncedVideos = await syncVideosWithPlaylist(playlistVideos);
      setVideos(syncedVideos);

      if (syncedVideos.length > 0) {
        setSelectedVideo(syncedVideos[0]);
      }
      
      // 3. Load all ratings
      const rankingList = await getRankings();
      setRankings(rankingList);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRankingSubmitted = async (videoId) => {
    // Save to locallyRatedIds and localStorage
    const updatedFlags = [...locallyRatedIds, videoId];
    setLocallyRatedIds(updatedFlags);
    localStorage.setItem('brighter_rated_videos', JSON.stringify(updatedFlags));

    try {
      const rankingList = await getRankings();
      setRankings(rankingList);
    } catch (err) {
      console.error('Error refreshing rankings:', err);
    }

    // Scroll to stats smoothly
    setTimeout(() => {
      statsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 150);
  };

  const selectNextVideo = () => {
    if (!selectedVideo || videos.length === 0) return;
    
    // Find next unrated video first
    const nextUnrated = videos.find(
      v => v.id !== selectedVideo.id && !locallyRatedIds.includes(v.id)
    );
    if (nextUnrated) {
      setSelectedVideo(nextUnrated);
      return;
    }

    // Otherwise, select the next chronological video in the list
    const currentIndex = videos.findIndex(v => v.id === selectedVideo.id);
    if (currentIndex !== -1 && currentIndex < videos.length - 1) {
      setSelectedVideo(videos[currentIndex + 1]);
    } else {
      // Loop back to the first video
      setSelectedVideo(videos[0]);
    }
  };

  // Calculate statistics for the selected video by database UUID
  const getVideoStats = (videoId) => {
    const videoRankings = rankings.filter(r => r.video_id === videoId);
    if (videoRankings.length === 0) return null;

    const count = videoRankings.length;
    const totals = videoRankings.reduce((acc, curr) => {
      acc.consistency += curr.consistencyScore;
      acc.anticipation += curr.anticipationScore;
      acc.decisionMaking += curr.decisionMakingScore;
      acc.mobility += curr.mobilityScore;
      acc.handSpeed += curr.handSpeedScore;
      acc.power += curr.powerScore;
      acc.variety += curr.varietyScore;
      return acc;
    }, {
      consistency: 0,
      anticipation: 0,
      decisionMaking: 0,
      mobility: 0,
      handSpeed: 0,
      power: 0,
      variety: 0
    });

    const averages = {
      consistency: (totals.consistency / count).toFixed(1),
      anticipation: (totals.anticipation / count).toFixed(1),
      decisionMaking: (totals.decisionMaking / count).toFixed(1),
      mobility: (totals.mobility / count).toFixed(1),
      handSpeed: (totals.handSpeed / count).toFixed(1),
      power: (totals.power / count).toFixed(1),
      variety: (totals.variety / count).toFixed(1)
    };

    // Calculate total score out of 100 using formula: (decisionMaking*2) + (consistency*2) + (anticipation*2) + mobility + handSpeed + power + variety
    const totalScore = (
      (parseFloat(averages.decisionMaking) * 2) +
      (parseFloat(averages.consistency) * 2) +
      (parseFloat(averages.anticipation) * 2) +
      parseFloat(averages.mobility) +
      parseFloat(averages.handSpeed) +
      parseFloat(averages.power) +
      parseFloat(averages.variety)
    );

    return {
      count,
      averages,
      totalScore: totalScore.toFixed(1)
    };
  };

  const currentStats = selectedVideo ? getVideoStats(selectedVideo.id) : null;

  // Split videos into unrated and rated lists using local flags
  const unratedVideos = videos.filter(video => !locallyRatedIds.includes(video.id));
  const ratedVideos = videos.filter(video => locallyRatedIds.includes(video.id));

  if (loading) {
    return (
      <div className="loader-container">
        <RefreshCw className="spinner animate-spin" size={48} />
        <p>Loading database and playlist data...</p>
      </div>
    );
  }

  return (
    <div className="app-layout">
      {/* Top Banner/Navigation */}
      <header className="app-header">
        <div className="header-brand">
          <Tv className="logo-icon text-yellow-500" size={32} />
          <h1>Brighter Shorts <span className="subtitle">Ranking Console</span></h1>
        </div>

        <div className="header-status">
          <button 
            className="playlist-toggle-btn"
            onClick={() => setShowPlaylist(prev => !prev)}
          >
            <ListVideo size={16} /> Playlist
          </button>
        </div>
      </header>

      <main className="main-content">
        {/* Left Column: Playlist/Grid */}
        <section className={`playlist-sidebar ${showPlaylist ? 'mobile-show' : ''}`}>
          <div className="sidebar-section">
            <h2>Playlist Videos ({unratedVideos.length})</h2>
            <div className="playlist-scroll unrated-scroll">
              {unratedVideos.map((video) => {
                const isActive = selectedVideo?.id === video.id;
                
                return (
                  <div
                    key={video.id}
                    onClick={() => {
                      setSelectedVideo(video);
                      setShowPlaylist(false);
                    }}
                    className={`playlist-item ${isActive ? 'active' : ''}`}
                  >
                    <div className="thumbnail-mock">
                      <Play size={18} />
                    </div>
                    <div className="item-meta">
                      <p className="item-title">{video.title}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="sidebar-section border-t">
            <h2>Already Rated ({ratedVideos.length})</h2>
            <div className="playlist-scroll rated-scroll">
              {ratedVideos.map((video) => {
                const isActive = selectedVideo?.id === video.id;
                
                return (
                  <div
                    key={video.id}
                    onClick={() => {
                      setSelectedVideo(video);
                      setShowPlaylist(false);
                    }}
                    className={`playlist-item ${isActive ? 'active' : ''}`}
                  >
                    <div className="thumbnail-mock">
                      <Play size={18} />
                    </div>
                    <div className="item-meta">
                      <p className="item-title">{video.title}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Center/Right Columns: Active Video and Rankings */}
        <section className="detail-area">
          {selectedVideo ? (
            <div className="workspace">
              {/* Primary Video Card */}
              <VideoCard
                video={selectedVideo}
                onRankingSubmitted={handleRankingSubmitted}
              />

              {/* Statistics Panel */}
              <div className="stats-dashboard" ref={statsRef}>
                <div className="stats-header">
                  <div className="stats-title-row">
                    <Award size={20} className="text-yellow-400" />
                    <h3>Community Stats</h3>
                  </div>
                  <button onClick={selectNextVideo} className="btn-next-video">
                    Next Video <ChevronRight size={16} />
                  </button>
                </div>
                
                {currentStats ? (
                  <div className="stats-body">
                    <div className="stats-meta-row">
                      <p className="stats-summary">
                        Based on <strong>{currentStats.count}</strong> user submissions
                      </p>
                      <div className="total-score-badge">
                        <span className="total-score-label">Total Score</span>
                        <span className="total-score-value">{currentStats.totalScore}</span>
                      </div>
                    </div>
                    <div className="stats-grid">
                      {Object.entries(currentStats.averages).map(([key, val]) => (
                        <div key={key} className="stat-pill">
                          <span className="stat-label">
                            {key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}
                          </span>
                          <span className="stat-value">{val}/10</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="stats-empty">
                    No rankings yet for this video. Be the first to rate it!
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="workspace-empty">
              <p>Select a video from the sidebar to begin ranking</p>
            </div>
          )}
        </section>
      </main>

      <footer className="app-footer">
        {dbConfigured ? (
          <span className="status-pill status-connected">
            <Database size={14} /> Supabase Active
          </span>
        ) : (
          <span className="status-pill status-local">
            <Database size={14} /> Local Mode
          </span>
        )}
      </footer>
    </div>
  );
}
