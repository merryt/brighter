import React, { useState, useEffect } from 'react';
import { submitRanking } from '../lib/supabase';
import { Flame, Activity, ShieldAlert, Zap, Compass, RefreshCw, Star } from 'lucide-react';

const CATEGORIES = [
  { key: 'consistencyScore', label: 'Consistency', icon: Star, color: 'text-yellow-400' },
  { key: 'anticipationScore', label: 'Anticipation', icon: Compass, color: 'text-blue-400' },
  { key: 'decisionMakingScore', label: 'Decision Making', icon: ShieldAlert, color: 'text-purple-400' },
  { key: 'mobilityScore', label: 'Mobility', icon: Activity, color: 'text-green-400' },
  { key: 'handSpeedScore', label: 'Hand Speed', icon: Zap, color: 'text-orange-400' },
  { key: 'powerScore', label: 'Power', icon: Flame, color: 'text-red-500' },
  { key: 'varietyScore', label: 'Variety', icon: RefreshCw, color: 'text-teal-400' }
];

export default function VideoCard({ video, onRankingSubmitted }) {
  const [scores, setScores] = useState({
    consistencyScore: 5,
    anticipationScore: 5,
    decisionMakingScore: 5,
    mobilityScore: 5,
    handSpeedScore: 5,
    powerScore: 5,
    varietyScore: 5
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  // Sync state if video changes
  useEffect(() => {
    setSuccess(false);
    setError(null);
  }, [video]);

  const handleSliderChange = (categoryKey, value) => {
    setScores(prev => ({
      ...prev,
      [categoryKey]: parseInt(value, 10)
    }));
    setSuccess(false);
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      const payload = {
        video_id: video.id, // Linking to UUID key in videos table
        ...scores
      };

      await submitRanking(payload);
      setSuccess(true);
      if (onRankingSubmitted) {
        onRankingSubmitted(video.id);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'An error occurred while submitting.');
    } finally {
      setSubmitting(false);
    }
  };

  const embedUrl = `https://www.youtube.com/embed/${video.youtube_id}`;

  return (
    <div className="video-card-container">
      {/* Video Preview */}
      <div className="video-player-wrapper">
        <iframe
          src={embedUrl}
          title={video.title}
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="shorts-iframe"
        ></iframe>
      </div>

      {/* Ranking Form */}
      <div className="ranking-panel">
        <div>
          <h3 className="video-title">{video.title}</h3>
        </div>
        
        <form onSubmit={handleSubmit} className="ranking-form">
          <div className="sliders-grid">
            {CATEGORIES.map(({ key, label, icon: Icon, color }) => (
              <div key={key} className="slider-control">
                <div className="slider-label-row">
                  <span className="slider-name">
                    <Icon className={`category-icon ${color}`} size={16} />
                    {label}
                  </span>
                  <span className="slider-value badge">{scores[key]}/10</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={scores[key]}
                  onChange={(e) => handleSliderChange(key, e.target.value)}
                  className="modern-range"
                />
              </div>
            ))}
          </div>

          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">Ranking saved successfully!</div>}

          <button type="submit" disabled={submitting} className="btn submit-btn">
            {submitting ? 'Submitting...' : 'Submit Ratings'}
          </button>
        </form>
      </div>
    </div>
  );
}
