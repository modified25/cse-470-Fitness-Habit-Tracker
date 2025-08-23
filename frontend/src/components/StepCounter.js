import React, { useState, useEffect } from 'react';

const StepCounter = () => {
  const [stepData, setStepData] = useState({
    targetSteps: 10000,
    currentSteps: 0,
    completed: false,
    currentStreak: 0,
    totalCompletedDays: 0,
    longestStreak: 0,
    completionPercentage: 0
  });
  const [isEditing, setIsEditing] = useState(false);
  const [tempTarget, setTempTarget] = useState(10000);
  const [tempSteps, setTempSteps] = useState(0);
  const [loading, setLoading] = useState(true);
  const [justCompleted, setJustCompleted] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchTodaySteps();
  }, []);

  const fetchTodaySteps = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/steps/today', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStepData(data.data);
        setTempTarget(data.data.targetSteps);
        setTempSteps(data.data.currentSteps);
      }
    } catch (error) {
      console.error('Error fetching step data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/steps/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching step stats:', error);
    }
  };

  const updateSteps = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/steps/update', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ steps: parseInt(tempSteps) }),
      });

      if (response.ok) {
        const data = await response.json();
        setStepData(data.data);
        if (data.data.justCompleted) {
          setJustCompleted(true);
          setTimeout(() => setJustCompleted(false), 3000);
        }
      }
    } catch (error) {
      console.error('Error updating steps:', error);
    }
  };

  const updateTarget = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/steps/target', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ targetSteps: parseInt(tempTarget) }),
      });

      if (response.ok) {
        const data = await response.json();
        setStepData(data.data);
        setIsEditing(false);
      }
    } catch (error) {
      console.error('Error updating target:', error);
    }
  };

  const handleStatsToggle = () => {
    if (!showStats && !stats) {
      fetchStats();
    }
    setShowStats(!showStats);
  };

  if (loading) {
    return (
      <div className="glass-card p-6 rounded-2xl animate-pulse">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-8 h-8 bg-gradient-to-r from-purple-300 to-pink-300 rounded-full"></div>
          <div className="h-6 bg-gray-300 rounded w-32"></div>
        </div>
        <div className="space-y-3">
          <div className="h-4 bg-gray-300 rounded w-full"></div>
          <div className="h-4 bg-gray-300 rounded w-3/4"></div>
          <div className="h-10 bg-gray-300 rounded w-full"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-6 rounded-2xl relative overflow-hidden group">
      {/* Background Animation */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-pink-500/5 to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
      
      {/* Completion Celebration */}
      {justCompleted && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-sm z-10 animate-pulse">
          <div className="text-center">
            <div className="text-4xl animate-bounce">🎉</div>
            <div className="text-white font-bold text-lg mt-2">Goal Completed!</div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6 relative z-10">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl shadow-lg transform group-hover:scale-110 transition-transform duration-300">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800 group-hover:text-purple-600 transition-colors duration-300">
              Daily Steps
            </h3>
            <p className="text-sm text-gray-600">Track your daily movement</p>
          </div>
        </div>

        <div className="flex space-x-2">
          <button
            onClick={handleStatsToggle}
            className="p-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-lg hover:from-indigo-600 hover:to-purple-600 transform hover:scale-105 transition-all duration-300 shadow-lg"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </button>
          
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="p-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg hover:from-gray-600 hover:to-gray-700 transform hover:scale-105 transition-all duration-300 shadow-lg"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Progress Circle */}
      <div className="flex items-center justify-center mb-6 relative">
        <div className="relative w-32 h-32">
          <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 100 100">
            {/* Background Circle */}
            <circle
              cx="50"
              cy="50"
              r="40"
              stroke="currentColor"
              strokeWidth="8"
              fill="transparent"
              className="text-gray-200"
            />
            {/* Progress Circle */}
            <circle
              cx="50"
              cy="50"
              r="40"
              stroke="url(#stepGradient)"
              strokeWidth="8"
              fill="transparent"
              strokeDasharray={`${stepData.completionPercentage * 2.51} 251`}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
              style={{
                filter: stepData.completed ? 'drop-shadow(0 0 10px rgba(147, 51, 234, 0.5))' : 'none'
              }}
            />
            {/* Gradient Definition */}
            <defs>
              <linearGradient id="stepGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style={{ stopColor: '#8b5cf6', stopOpacity: 1 }} />
                <stop offset="50%" style={{ stopColor: '#ec4899', stopOpacity: 1 }} />
                <stop offset="100%" style={{ stopColor: '#6366f1', stopOpacity: 1 }} />
              </linearGradient>
            </defs>
          </svg>
          
          {/* Center Content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-2xl font-bold text-gray-800">
              {stepData.completionPercentage}%
            </div>
            <div className="text-xs text-gray-600 text-center">
              {stepData.completed ? 'Completed!' : 'Progress'}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Display */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="text-center p-3 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl border border-purple-100 hover:border-purple-200 transition-colors duration-300">
          <div className="text-lg font-bold text-purple-600">
            {stepData.currentSteps.toLocaleString()}
          </div>
          <div className="text-xs text-gray-600">Current Steps</div>
        </div>
        
        <div className="text-center p-3 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl border border-indigo-100 hover:border-indigo-200 transition-colors duration-300">
          <div className="text-lg font-bold text-indigo-600">
            {stepData.currentStreak || 0}
          </div>
          <div className="text-xs text-gray-600">Streak</div>
        </div>
        
        <div className="text-center p-3 bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl border border-emerald-100 hover:border-emerald-200 transition-colors duration-300">
          <div className="text-lg font-bold text-emerald-600">
            {stepData.totalCompletedDays || 0}
          </div>
          <div className="text-xs text-gray-600">Total Days</div>
        </div>
      </div>

      {/* Target Display/Edit */}
      <div className="mb-4">
        <div className="text-sm text-gray-600 mb-2">Daily Target</div>
        {isEditing ? (
          <div className="space-y-3">
            <input
              type="number"
              value={tempTarget}
              onChange={(e) => setTempTarget(e.target.value)}
              className="input w-full text-center"
              min="1000"
              max="50000"
              step="500"
            />
            <div className="flex space-x-2">
              <button
                onClick={updateTarget}
                className="btn-primary flex-1 py-2 text-sm"
              >
                Save Target
              </button>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setTempTarget(stepData.targetSteps);
                }}
                className="btn-secondary flex-1 py-2 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center p-3 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border border-gray-200">
            <div className="text-lg font-bold text-gray-800">
              {stepData.targetSteps.toLocaleString()} steps
            </div>
          </div>
        )}
      </div>

      {/* Step Input */}
      <div className="space-y-3">
        <div className="text-sm text-gray-600">Update Steps</div>
        <div className="flex space-x-2">
          <input
            type="number"
            value={tempSteps}
            onChange={(e) => setTempSteps(e.target.value)}
            className="input flex-1"
            placeholder="Enter steps..."
            min="0"
            max="100000"
          />
          <button
            onClick={updateSteps}
            className="btn-primary px-6 whitespace-nowrap"
          >
            Update
          </button>
        </div>
        
        {/* Quick Add Buttons */}
        <div className="flex space-x-2">
          {[1000, 2500, 5000].map((amount) => (
            <button
              key={amount}
              onClick={() => setTempSteps(parseInt(tempSteps) + amount)}
              className="btn-secondary flex-1 text-xs py-2"
            >
              +{amount.toLocaleString()}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Panel */}
      {showStats && stats && (
        <div className="mt-6 p-4 bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 rounded-xl border border-indigo-200 animate-slideDown">
          <h4 className="font-bold text-gray-800 mb-3 flex items-center">
            <svg className="w-4 h-4 mr-2 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Weekly Stats
          </h4>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="text-center p-2 bg-white/60 rounded-lg">
              <div className="font-bold text-purple-600">{stats.weeklyTotalSteps.toLocaleString()}</div>
              <div className="text-gray-600 text-xs">Total Steps</div>
            </div>
            <div className="text-center p-2 bg-white/60 rounded-lg">
              <div className="font-bold text-pink-600">{stats.weeklyAverageSteps.toLocaleString()}</div>
              <div className="text-gray-600 text-xs">Avg/Day</div>
            </div>
            <div className="text-center p-2 bg-white/60 rounded-lg">
              <div className="font-bold text-indigo-600">{stats.weeklyCompletedDays}/7</div>
              <div className="text-gray-600 text-xs">Goals Met</div>
            </div>
            <div className="text-center p-2 bg-white/60 rounded-lg">
              <div className="font-bold text-green-600">{stats.bestDaySteps.toLocaleString()}</div>
              <div className="text-gray-600 text-xs">Best Day</div>
            </div>
          </div>
        </div>
      )}

      {/* Completion Badge */}
      {stepData.completed && (
        <div className="absolute top-4 right-4">
          <div className="bg-gradient-to-r from-emerald-500 to-green-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg animate-pulse">
            ✓ Completed
          </div>
        </div>
      )}
    </div>
  );
};

export default StepCounter;
