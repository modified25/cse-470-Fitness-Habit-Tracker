import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [userStats, setUserStats] = useState({
    totalLoginDays: 0,
    currentStreak: 0,
    longestStreak: 0,
    missedDays: 0,
    hasLoggedInToday: false
  });
  const [loading, setLoading] = useState(false);

  // Fetch user login stats
  const fetchUserStats = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      setLoading(true);
      const response = await axios.get('http://localhost:5000/api/user-stats/stats', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setUserStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching user stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('user'));
    if (storedUser?.username) {
      setUsername(storedUser.username);
      // Fetch stats when user is logged in and not on auth pages
      if (location.pathname !== '/' && location.pathname !== '/register') {
        fetchUserStats();
      }
    } else {
      setUsername('');
    }
  }, [location]);

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    navigate('/');
  };

  const isAuthPage = location.pathname === '/' || location.pathname === '/register';

  return (
    <nav className="fixed top-0 left-0 w-full backdrop-blur-xl bg-gradient-to-r from-emerald-50/90 via-green-50/90 to-teal-50/90 border-b border-emerald-200/60 shadow-2xl z-50 px-6 py-4 transition-all duration-500">
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-400/10 via-green-400/10 to-teal-400/10 animate-pulse"></div>
      
      {isAuthPage ? (
        <div className="flex justify-center relative z-10">
          <h1 className="text-4xl font-black bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 bg-clip-text text-transparent tracking-wide select-none transform hover:scale-105 transition-all duration-300 cursor-default animate-pulse">
            <span className="inline-block hover:animate-bounce">🏃‍♂️</span>
            <span className="ml-2">Fitness Tracker</span>
          </h1>
        </div>
      ) : (
        <div className="flex justify-between items-center max-w-7xl mx-auto relative z-10">
          <div className="flex items-center gap-6">
            {/* User Greeting */}
            <div className="group">
              <span className="text-slate-700 font-semibold select-none transform group-hover:scale-105 transition-all duration-300 cursor-default">
                <span className="animate-wave inline-block">👋</span> 
                <span className="ml-2">Hello, </span>
                <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent font-bold hover:from-emerald-500 hover:to-teal-500 transition-all duration-300">
                  {username}
                </span>
              </span>
            </div>

            {/* Login Streak Stats */}
            <div className="flex items-center gap-3 bg-white/40 backdrop-blur-sm rounded-xl px-4 py-2 border border-emerald-200/50 shadow-lg">
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-sm text-slate-600">Loading...</span>
                </div>
              ) : (
                <>
                  {/* Current Streak */}
                  <div className="flex items-center gap-1 group">
                    <span className="text-orange-500 group-hover:scale-110 transition-transform duration-200">🔥</span>
                    <span className="text-sm font-bold text-slate-700">{userStats.currentStreak}</span>
                    <span className="text-xs text-slate-500 hidden sm:inline">streak</span>
                  </div>

                  <div className="w-px h-4 bg-slate-300"></div>

                  {/* Total Days */}
                  <div className="flex items-center gap-1 group">
                    <span className="text-green-500 group-hover:scale-110 transition-transform duration-200">📅</span>
                    <span className="text-sm font-bold text-slate-700">{userStats.totalLoginDays}</span>
                    <span className="text-xs text-slate-500 hidden sm:inline">total</span>
                  </div>

                  <div className="w-px h-4 bg-slate-300"></div>

                  {/* Longest Streak */}
                  <div className="flex items-center gap-1 group">
                    <span className="text-purple-500 group-hover:scale-110 transition-transform duration-200">🏆</span>
                    <span className="text-sm font-bold text-slate-700">{userStats.longestStreak}</span>
                    <span className="text-xs text-slate-500 hidden sm:inline">best</span>
                  </div>

                  {userStats.missedDays > 0 && (
                    <>
                      <div className="w-px h-4 bg-slate-300"></div>
                      {/* Missed Days */}
                      <div className="flex items-center gap-1 group">
                        <span className="text-red-500 group-hover:scale-110 transition-transform duration-200">💔</span>
                        <span className="text-sm font-bold text-slate-700">{userStats.missedDays}</span>
                        <span className="text-xs text-slate-500 hidden sm:inline">missed</span>
                      </div>
                    </>
                  )}

                  {/* Check-in Status */}
                  <div className="ml-2">
                    {userStats.hasLoggedInToday ? (
                      <span className="text-green-500 animate-pulse" title="Checked in today!">✅</span>
                    ) : (
                      <span className="text-yellow-500 animate-bounce" title="Check in today!">⏰</span>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          <h1 className="text-4xl font-black bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 bg-clip-text text-transparent tracking-wide select-none transform hover:scale-105 transition-all duration-300 cursor-default group">
            <span className="inline-block group-hover:animate-spin">🏃‍♂️</span>
            <span className="ml-2">Fitness Tracker</span>
          </h1>

          <div className="flex items-center gap-4">
            {location.pathname === '/account' ? (
              <button
                onClick={() => navigate('/dashboard')}
                className="relative bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white font-bold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 hover:-translate-y-1 transition-all duration-300 group overflow-hidden"
                aria-label="Dashboard"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-green-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                <span className="relative flex items-center gap-2">
                  <span className="group-hover:animate-pulse">📊</span>
                  Dashboard
                </span>
              </button>
            ) : (
              <button
                onClick={() => navigate('/account')}
                className="relative bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-bold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 hover:-translate-y-1 transition-all duration-300 group overflow-hidden"
                aria-label="My Account"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-indigo-400 to-purple-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                <span className="relative flex items-center gap-2">
                  <span className="group-hover:animate-spin">👤</span>
                  Account
                </span>
              </button>
            )}

            <button
              onClick={handleLogout}
              className="relative bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white font-bold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 hover:-translate-y-1 transition-all duration-300 group overflow-hidden"
              aria-label="Logout"
            >
              <span className="absolute inset-0 bg-gradient-to-r from-red-400 to-pink-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
              <span className="relative flex items-center gap-2">
                <span className="group-hover:animate-bounce">🚪</span>
                Logout
              </span>
            </button>
          </div>
        </div>
      )}
      
      <style jsx>{`
        @keyframes wave {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(20deg); }
          75% { transform: rotate(-10deg); }
        }
        .animate-wave {
          animation: wave 2s ease-in-out infinite;
        }
      `}</style>
    </nav>
  );
}
