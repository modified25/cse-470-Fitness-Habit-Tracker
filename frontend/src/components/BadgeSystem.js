import React, { useState, useEffect } from 'react';

const BadgeSystem = () => {
  const [badgeData, setBadgeData] = useState(null);
  const [availableBadges, setAvailableBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('earned');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    fetchBadgeData();
  }, []);

  const fetchBadgeData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      };

      // Fetch earned badges
      const badgeResponse = await fetch('http://localhost:5000/api/badges', {
        headers
      });

      // Fetch available badges
      const availableResponse = await fetch('http://localhost:5000/api/badges/available', {
        headers
      });

      if (badgeResponse.ok && availableResponse.ok) {
        const badgeData = await badgeResponse.json();
        const availableData = await availableResponse.json();
        
        setBadgeData(badgeData.data);
        setAvailableBadges(availableData.data);
      } else {
        throw new Error('Failed to fetch badge data');
      }
    } catch (error) {
      console.error('Error fetching badge data:', error);
      setError('Failed to load badges');
    } finally {
      setLoading(false);
    }
  };

  const getRarityColor = (rarity) => {
    switch (rarity) {
      case 'common': return 'from-gray-400 to-gray-600';
      case 'rare': return 'from-blue-400 to-blue-600';
      case 'epic': return 'from-purple-400 to-purple-600';
      case 'legendary': return 'from-yellow-400 to-yellow-600';
      default: return 'from-gray-400 to-gray-600';
    }
  };

  const getRarityTextColor = (rarity) => {
    switch (rarity) {
      case 'common': return 'text-gray-600';
      case 'rare': return 'text-blue-600';
      case 'epic': return 'text-purple-600';
      case 'legendary': return 'text-yellow-600';
      default: return 'text-gray-600';
    }
  };

  const categoryNames = {
    all: 'All Categories',
    login: 'Login Achievements',
    water: 'Hydration Heroes',
    steps: 'Step Masters',
    habits: 'Habit Champions',
    challenge: 'Challenge Warriors',
    special: 'Special Achievements'
  };

  const categoryIcons = {
    all: '🏆',
    login: '👋',
    water: '💧',
    steps: '👟',
    habits: '⭐',
    challenge: '🚀',
    special: '✨'
  };

  const getFilteredBadges = (badges) => {
    if (selectedCategory === 'all') {
      return Object.values(badges).flat();
    }
    return badges[selectedCategory] || [];
  };

  const getFilteredAvailableBadges = () => {
    if (selectedCategory === 'all') {
      return availableBadges;
    }
    return availableBadges.filter(badge => badge.category === selectedCategory);
  };

  const BadgeCard = ({ badge, isEarned = true }) => (
    <div className={`relative group ${isEarned ? 'transform hover:scale-105' : 'opacity-75'} transition-all duration-300`}>
      <div className={`relative p-4 rounded-2xl ${isEarned ? 'bg-white shadow-lg' : 'bg-gray-100 border-2 border-dashed border-gray-300'} overflow-hidden`}>
        {/* Rarity gradient background */}
        {isEarned && (
          <div className={`absolute inset-0 bg-gradient-to-br ${getRarityColor(badge.rarity)} opacity-10 rounded-2xl`}></div>
        )}
        
        {/* Badge content */}
        <div className="relative z-10">
          <div className="text-center">
            {/* Badge icon */}
            <div className={`text-4xl mb-2 ${isEarned ? '' : 'grayscale'}`}>
              {badge.icon}
            </div>
            
            {/* Badge title */}
            <h3 className={`font-bold text-sm mb-1 ${isEarned ? 'text-gray-800' : 'text-gray-500'}`}>
              {badge.title}
            </h3>
            
            {/* Badge description */}
            <p className={`text-xs mb-2 ${isEarned ? 'text-gray-600' : 'text-gray-400'}`}>
              {badge.description}
            </p>
            
            {/* Rarity badge */}
            <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
              isEarned ? getRarityTextColor(badge.rarity) : 'text-gray-400'
            } ${isEarned ? 'bg-white/50' : 'bg-gray-200'}`}>
              {badge.rarity.charAt(0).toUpperCase() + badge.rarity.slice(1)}
            </div>
            
            {/* Earned date for earned badges */}
            {isEarned && badge.earnedAt && (
              <div className="text-xs text-gray-500 mt-2">
                Earned: {new Date(badge.earnedAt).toLocaleDateString()}
              </div>
            )}
          </div>
        </div>
        
        {/* Shimmer effect for earned badges */}
        {isEarned && (
          <div className="absolute inset-0 -top-2 -left-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 animate-pulse"></div>
          </div>
        )}
        
        {/* Lock icon for unearned badges */}
        {!isEarned && (
          <div className="absolute top-2 right-2 text-gray-400 text-lg">
            🔒
          </div>
        )}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-6">
        <div className="flex items-center justify-center h-48">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
            <div className="text-gray-600">Loading your achievements...</div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-6">
        <div className="text-center text-red-600">
          <div className="text-4xl mb-4">⚠️</div>
          <div className="text-lg font-semibold mb-2">Failed to Load Badges</div>
          <div className="text-sm">{error}</div>
          <button
            onClick={fetchBadgeData}
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl p-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2 flex items-center">
          🏆 Achievement Badges
        </h2>
        <p className="text-gray-600 text-sm">
          Earn badges by completing various fitness and wellness goals
        </p>
      </div>

      {/* Stats Overview */}
      {badgeData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{badgeData.stats.total}</div>
            <div className="text-sm text-blue-600">Total Badges</div>
          </div>
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold text-purple-600">{badgeData.stats.byRarity.legendary}</div>
            <div className="text-sm text-purple-600">Legendary</div>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{badgeData.stats.byRarity.epic}</div>
            <div className="text-sm text-green-600">Epic</div>
          </div>
          <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold text-yellow-600">{badgeData.stats.byRarity.rare}</div>
            <div className="text-sm text-yellow-600">Rare</div>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex mb-6 bg-gray-100 rounded-xl p-1">
        <button
          onClick={() => setActiveTab('earned')}
          className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'earned'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          Earned ({badgeData?.stats.total || 0})
        </button>
        <button
          onClick={() => setActiveTab('available')}
          className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'available'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          Available ({availableBadges.length})
        </button>
      </div>

      {/* Category Filter */}
      <div className="mb-6">
        <div className="flex flex-wrap gap-2">
          {Object.entries(categoryNames).map(([key, name]) => (
            <button
              key={key}
              onClick={() => setSelectedCategory(key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedCategory === key
                  ? 'bg-blue-500 text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <span className="mr-1">{categoryIcons[key]}</span>
              {name}
            </button>
          ))}
        </div>
      </div>

      {/* Badge Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {activeTab === 'earned' && badgeData ? (
          getFilteredBadges(badgeData.badges).length > 0 ? (
            getFilteredBadges(badgeData.badges).map((badge) => (
              <BadgeCard key={badge._id} badge={badge} isEarned={true} />
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <div className="text-6xl mb-4">🎯</div>
              <div className="text-xl font-semibold text-gray-600 mb-2">No badges in this category yet</div>
              <div className="text-gray-500">Complete activities to earn your first badge!</div>
            </div>
          )
        ) : (
          getFilteredAvailableBadges().length > 0 ? (
            getFilteredAvailableBadges().map((badge, index) => (
              <BadgeCard key={`available-${badge.badgeType}-${index}`} badge={badge} isEarned={false} />
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <div className="text-6xl mb-4">🎉</div>
              <div className="text-xl font-semibold text-gray-600 mb-2">All badges earned!</div>
              <div className="text-gray-500">You've collected all badges in this category!</div>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default BadgeSystem;
