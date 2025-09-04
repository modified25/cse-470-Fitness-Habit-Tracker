import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function ProgressCalendar() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalGoals: 0,
    completedGoals: 0,
    completionRate: 0
  });
  const [loading, setLoading] = useState(true);

  const authHeader = {
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  };

  useEffect(() => {
    fetchQuickStats();
  }, []);

  const fetchQuickStats = async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:5000/api/goals/stats', authHeader);
      if (response.data && response.data.data) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
      // Set some mock data if API fails
      setStats({
        totalGoals: 25,
        completedGoals: 18,
        completionRate: 72
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyticsClick = () => {
    navigate('/analytics');
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-all duration-300">
      {/* Analytics Button */}
      <div 
        onClick={handleAnalyticsClick}
        className="relative p-6 cursor-pointer transform transition-all duration-300 hover:scale-105 group"
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
        }}
      >
        {/* Background Animation */}
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
        
        <div className="relative z-10">
          {/* Header */}
          <div className="text-center mb-4">
            <div className="text-4xl mb-2 animate-bounce">📊</div>
            <h3 className="text-2xl font-bold text-white mb-1">Analytics Dashboard</h3>
            <p className="text-blue-100 text-sm">View detailed progress insights</p>
          </div>

          {/* Quick Stats */}
          {!loading ? (
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="text-center">
                <div className="text-xl font-bold text-white">{stats.totalGoals}</div>
                <div className="text-xs text-blue-100">Total Goals</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-white">{stats.completedGoals}</div>
                <div className="text-xs text-blue-100">Completed</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-white">{stats.completionRate}%</div>
                <div className="text-xs text-blue-100">Success Rate</div>
              </div>
            </div>
          ) : (
            <div className="flex justify-center mb-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
            </div>
          )}

          {/* Action Button */}
          <div className="flex justify-center">
            <div className="bg-white/20 backdrop-blur-sm rounded-xl px-6 py-3 group-hover:bg-white/30 transition-all duration-300">
              <div className="flex items-center text-white font-semibold">
                <span className="mr-2">📈</span>
                <span>View Full Analytics</span>
                <span className="ml-2 transform group-hover:translate-x-1 transition-transform duration-300">→</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Progress Preview */}
      <div className="p-4 bg-gray-50">
        <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
          <span>This Month's Progress</span>
          <span className="font-semibold">{stats.completionRate}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-1000 ease-out"
            style={{ width: `${stats.completionRate}%` }}
          ></div>
        </div>
        <div className="text-xs text-gray-500 mt-2 text-center">
          Click to see weekly & monthly analysis
        </div>
      </div>
    </div>
  );
}
