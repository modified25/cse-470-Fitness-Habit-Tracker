import React, { useState, useEffect } from 'react';
import axios from 'axios';

const SevenDayChallenge = () => {
  const [currentChallenge, setCurrentChallenge] = useState(null);
  const [challengeStats, setChallengeStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const token = localStorage.getItem('token');
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    fetchChallengeData();
  }, []);

  const fetchChallengeData = async () => {
    setLoading(true);
    try {
      const [challengeRes, statsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/challenge/current', authHeader),
        axios.get('http://localhost:5000/api/challenge/stats', authHeader)
      ]);
      
      setCurrentChallenge(challengeRes.data);
      setChallengeStats(statsRes.data);
    } catch (err) {
      setError('Failed to load challenge data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const startNewChallenge = async () => {
    try {
      await axios.post('http://localhost:5000/api/challenge/start-new', {}, authHeader);
      await fetchChallengeData();
      alert('🚀 New 7-day challenge started! Good luck!');
    } catch (err) {
      alert('Failed to start new challenge');
      console.error(err);
    }
  };

  // Helper function to get day name for challenge day
  const getChallengeDay = (dayNumber) => {
    const dayNames = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    return dayNames[dayNumber - 1] || '';
  };

  // Helper function to get full week date display
  const getWeekDisplay = () => {
    if (!currentChallenge?.challenge?.startDate) return '';
    
    const startDate = new Date(currentChallenge.challenge.startDate);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);
    
    const formatDate = (date) => {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      });
    };
    
    return `${formatDate(startDate)} - ${formatDate(endDate)}`;
  };

  const getDayStatus = (day) => {
    if (!currentChallenge?.challenge?.dailyProgress) return 'upcoming';
    
    const dayProgress = currentChallenge.challenge.dailyProgress.find(p => p.day === day);
    if (!dayProgress) return 'upcoming';
    
    if (dayProgress.allGoalsCompleted) return 'completed';
    if (day <= currentChallenge.summary.currentDay) return 'failed';
    return 'upcoming';
  };

  const getDayColor = (day) => {
    const status = getDayStatus(day);
    switch (status) {
      case 'completed': return 'bg-green-500 text-white';
      case 'failed': return 'bg-red-500 text-white';
      case 'upcoming': return 'bg-gray-300 text-gray-600';
      default: return 'bg-gray-200 text-gray-500';
    }
  };

  const getGoalIcon = (goalName, completed) => {
    const icons = {
      dailyLogin: '🔑',
      waterIntake: '💧',
      stepCount: '👟',
      habitCompletion: '✅'
    };
    
    return (
      <span className={`text-lg ${completed ? 'opacity-100' : 'opacity-30'}`}>
        {icons[goalName]}
      </span>
    );
  };

  const getStatusMessage = () => {
    if (!currentChallenge?.summary) return '';
    
    const { status, currentDay, completedDays } = currentChallenge.summary;
    
    if (status === 'completed') {
      return `🎉 Challenge completed! You did it!`;
    } else if (status === 'failed') {
      return `😔 Challenge failed. Don't give up - start a new one!`;
    } else {
      return `💪 Day ${currentDay} of 7 - ${completedDays} days completed`;
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-200">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-300 rounded mb-4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-6 border border-red-200">
        <p className="text-red-600 font-semibold">❌ {error}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-200">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            🏆 7-Day Habit Challenge
          </h2>
          <p className="text-gray-600 text-sm">
            Complete all daily goals for 7 consecutive days (Saturday - Friday)
          </p>
          {currentChallenge?.challenge?.startDate && (
            <p className="text-indigo-600 text-sm font-medium mt-1">
              📅 {getWeekDisplay()}
            </p>
          )}
        </div>
        
        {/* Stats Badge */}
        <div className="text-center bg-gradient-to-br from-purple-500 to-indigo-600 text-white rounded-lg p-3 shadow-lg">
          <div className="text-2xl font-bold">
            {challengeStats?.completedChallenges || 0}
          </div>
          <div className="text-purple-100 text-xs">
            Completed
          </div>
        </div>
      </div>

      {/* Status Message */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 mb-6 border border-blue-200">
        <p className="text-gray-800 font-semibold text-center">
          {getStatusMessage()}
        </p>
        {currentChallenge?.summary?.status === 'active' && (
          <div className="mt-2">
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className="bg-gradient-to-r from-green-400 to-blue-500 h-3 rounded-full transition-all duration-500"
                style={{ width: `${currentChallenge.summary.progressPercentage}%` }}
              ></div>
            </div>
            <p className="text-gray-600 text-xs text-center mt-1">
              {currentChallenge.summary.progressPercentage}% Complete
            </p>
          </div>
        )}
      </div>

      {/* 7-Day Progress Grid */}
      <div className="grid grid-cols-7 gap-2 mb-6">
        {[1, 2, 3, 4, 5, 6, 7].map(day => {
          const dayProgress = currentChallenge?.challenge?.dailyProgress?.find(p => p.day === day);
          const dayName = getChallengeDay(day);
          
          return (
            <div key={day} className="text-center">
              <div className="text-xs font-medium text-gray-600 mb-1">
                {dayName}
              </div>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold mb-2 transition-all duration-300 ${getDayColor(day)}`}>
                {day}
              </div>
              
              {/* Goals for this day */}
              {dayProgress && (
                <div className="flex justify-center space-x-1">
                  {getGoalIcon('dailyLogin', dayProgress.goals.dailyLogin)}
                  {getGoalIcon('waterIntake', dayProgress.goals.waterIntake)}
                  {getGoalIcon('stepCount', dayProgress.goals.stepCount)}
                  {getGoalIcon('habitCompletion', dayProgress.goals.habitCompletion)}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Goal Legend */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6 border border-gray-200">
        <h3 className="text-gray-800 font-semibold mb-3">Daily Goals:</h3>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center space-x-2 text-gray-700">
            <span>🔑</span>
            <span>Daily Login</span>
          </div>
          <div className="flex items-center space-x-2 text-gray-700">
            <span>💧</span>
            <span>Water Goal</span>
          </div>
          <div className="flex items-center space-x-2 text-gray-700">
            <span>👟</span>
            <span>Step Goal</span>
          </div>
          <div className="flex items-center space-x-2 text-gray-700">
            <span>✅</span>
            <span>3+ Habits</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center space-x-4">
        {currentChallenge?.summary?.status !== 'active' && (
          <button
            onClick={startNewChallenge}
            className="bg-gradient-to-r from-green-500 to-blue-500 text-white px-6 py-3 rounded-lg font-semibold hover:from-green-600 hover:to-blue-600 transition-all duration-300 transform hover:scale-105 shadow-lg"
          >
            🚀 Start New Challenge
          </button>
        )}
        
        <button
          onClick={fetchChallengeData}
          className="bg-gray-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-gray-600 transition-all duration-300 shadow-lg"
        >
          🔄 Refresh
        </button>
      </div>

      {/* Challenge Statistics */}
      {challengeStats && (
        <div className="mt-6 grid grid-cols-3 gap-4 text-center">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="text-lg font-bold text-blue-700">
              {challengeStats.totalChallenges}
            </div>
            <div className="text-blue-600 text-xs">
              Total Attempts
            </div>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <div className="text-lg font-bold text-green-700">
              {challengeStats.successRate}%
            </div>
            <div className="text-green-600 text-xs">
              Success Rate
            </div>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="text-lg font-bold text-red-700">
              {challengeStats.failedChallenges}
            </div>
            <div className="text-red-600 text-xs">
              Failed
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SevenDayChallenge;
