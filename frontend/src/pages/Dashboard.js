import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import StepCounter from '../components/StepCounter';

export default function Dashboard() {
  const navigate = useNavigate();
  const [habits, setHabits] = useState([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('workout');
  const [selectedCategory, setSelectedCategory] = useState(''); // For filtering habits
  const [frequency, setFrequency] = useState('daily');
  const [timesPerFrequency, setTimesPerFrequency] = useState(1);
  const [daysOfWeek, setDaysOfWeek] = useState([]);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [categorizedHabits, setCategorizedHabits] = useState({
    workout: [],
    nutrition: [],
    sleep: []
  });
  const [habitStats, setHabitStats] = useState({
    total: 0,
    workout: 0,
    nutrition: 0,
    sleep: 0
  });
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));

  // Habit completion states
  const [habitCompletions, setHabitCompletions] = useState({});
  const [completingHabit, setCompletingHabit] = useState(null);

  // Water states
  const [water, setWater] = useState(null);
  const [customAmount, setCustomAmount] = useState(250);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState('');
  const [loadingWater, setLoadingWater] = useState(false);

  const backgroundImages = [
    'https://plus.unsplash.com/premium_photo-1670505062582-fdaa83c23c9e?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8Zml0bmVzc3xlbnwwfHwwfHx8MA%3D%3D',
    'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8Zml0bmVzc3xlbnwwfHwwfHx8MA%3D%3D',
    'https://plus.unsplash.com/premium_photo-1664910806127-d52cb0e0d091?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTN8fGZpdG5lc3N8ZW58MHx8MHx8fDA%3D',
    'https://images.unsplash.com/photo-1607962837359-5e7e89f86776?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTV8fGZpdG5lc3N8ZW58MHx8MHx8fDA%3D',
    'https://plus.unsplash.com/premium_photo-1664109999775-3f1f3f212ad8?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MzR8fGZpdG5lc3N8ZW58MHx8MHx8fDA%3D',
  ];

  const [bgIndex, setBgIndex] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setBgIndex((prevIndex) => (prevIndex + 1) % backgroundImages.length);
    }, 1500); // 1.5 seconds

    return () => clearInterval(interval); // cleanup
  }, []);

  useEffect(() => {
    if (!token || !user) {
      navigate('/login');
    } else {
      fetchHabits();
      fetchWater();
      loadHabitCompletions();
      
      // Remove fromLogin flag from sessionStorage
      sessionStorage.removeItem('fromLogin');
    }
  }, []);

  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  // Fetch habits
  const fetchHabits = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/habits', authHeader);
      setHabits(res.data);
      
      // Also fetch categorized habits
      const categorizedRes = await axios.get('http://localhost:5000/api/habits/by-category', authHeader);
      setCategorizedHabits(categorizedRes.data.habits);
      setHabitStats(categorizedRes.data.stats);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCheckboxChange = (day) => {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const resetForm = () => {
    setTitle('');
    setCategory('workout');
    setFrequency('daily');
    setTimesPerFrequency(1);
    setDaysOfWeek([]);
    setEditingId(null);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title || !category || !frequency || !timesPerFrequency) {
      setError('All required fields must be filled');
      return;
    }
    if (frequency === 'weekly' && daysOfWeek.length === 0) {
      setError('Please select at least one day for weekly habit');
      return;
    }

    const habitData = {
      title,
      category,
      frequency,
      timesPerFrequency,
      daysOfWeek: frequency === 'weekly' ? daysOfWeek : [],
    };

    try {
      if (editingId) {
        await axios.patch(`http://localhost:5000/api/habits/${editingId}`, habitData, authHeader);
        alert('Habit updated!');
      } else {
        await axios.post('http://localhost:5000/api/habits', habitData, authHeader);
        alert('Habit added!');
      }
      resetForm();
      fetchHabits();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save habit');
    }
  };

  const handleDelete = async (habitId) => {
    if (!window.confirm('Are you sure you want to delete this habit?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/habits/${habitId}`, authHeader);
      setHabits(habits.filter((h) => h._id !== habitId));
    } catch (err) {
      alert('Error deleting habit');
    }
  };

  const handleEdit = (habit) => {
    setTitle(habit.title);
    setCategory(habit.category || 'workout');
    setFrequency(habit.frequency);
    setTimesPerFrequency(habit.timesPerFrequency);
    setDaysOfWeek(habit.daysOfWeek || []);
    setEditingId(habit._id);
  };

  // Water
  const fetchWater = async () => {
    setLoadingWater(true);
    try {
      const res = await axios.get('http://localhost:5000/api/water', authHeader);
      setWater(res.data);
      setGoalInput(res.data.goal?.toString() || '2000');
    } finally {
      setLoadingWater(false);
    }
  };

  const handleDrink = async (amount = 250) => {
    try {
      const res = await axios.post('http://localhost:5000/api/water/drink', { amount }, authHeader);
      setWater(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddCustom = () => {
    const n = Number(customAmount);
    if (!n || n <= 0) return alert('Enter a valid amount (ml)');
    handleDrink(n);
    setCustomAmount(250);
  };

  const handleGoalSave = async () => {
    const val = Number(goalInput);
    if (!val || val <= 0) return alert('Enter a valid goal (ml)');
    try {
      const res = await axios.patch('http://localhost:5000/api/water/goal', { goal: val }, authHeader);
      setWater(res.data);
      setEditingGoal(false);
    } catch (err) {
      alert('Error updating goal');
    }
  };

  const handleResetWater = async () => {
    if (!window.confirm("Reset today's water progress to 0?")) return;
    try {
      const res = await axios.post('http://localhost:5000/api/water/reset', {}, authHeader);
      setWater(res.data);
    } catch (err) {
      alert('Error resetting water');
    }
  };

  const mlToL = (ml) => (ml / 1000).toFixed(2);

  // Habit completion functions
  const checkHabitCompletion = async (habitId) => {
    try {
      const res = await axios.get(`http://localhost:5000/api/habits/${habitId}/check-completion`, authHeader);
      return res.data;
    } catch (err) {
      console.error('Error checking habit completion:', err);
      return { canComplete: false, reason: 'Error checking completion status' };
    }
  };

  const completeHabit = async (habitId, note = '') => {
    setCompletingHabit(habitId);
    try {
      const res = await axios.post(`http://localhost:5000/api/habits/${habitId}/complete`, { note }, authHeader);
      
      // Update local state to reflect completion
      setHabitCompletions(prev => ({
        ...prev,
        [habitId]: {
          completed: true,
          streak: res.data.streak,
          completedAt: new Date().toISOString()
        }
      }));

      alert(`🎉 ${res.data.message}`);
      
      // Refresh habits to get updated data
      fetchHabits();
      
    } catch (err) {
      if (err.response?.data?.message) {
        alert(`❌ ${err.response.data.message}`);
      } else {
        alert('❌ Error completing habit');
      }
    } finally {
      setCompletingHabit(null);
    }
  };

  const loadHabitCompletions = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const res = await axios.get(`http://localhost:5000/api/habits/completions?startDate=${today}&endDate=${tomorrow.toISOString().split('T')[0]}`, authHeader);
      
      const completionsMap = {};
      res.data.forEach(completion => {
        completionsMap[completion.habitId._id] = {
          completed: true,
          streak: completion.streak,
          completedAt: completion.completedAt
        };
      });
      
      setHabitCompletions(completionsMap);
    } catch (err) {
      console.error('Error loading habit completions:', err);
    }
  };












  return (
    <div
      className="min-h-screen p-8 pt-24 relative overflow-hidden"
      style={{
        backgroundImage: `url('${backgroundImages[bgIndex]}')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
          transition: 'background-image 1s ease-in-out',
        }}
      >
      {/* Animated background overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/30 via-green-800/20 to-teal-900/30 animate-pulse"></div>
      <div className="absolute inset-0 bg-black/10"></div>
      
      {/* Floating particles animation */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-emerald-400 rounded-full animate-float opacity-60"></div>
        <div className="absolute top-3/4 right-1/4 w-3 h-3 bg-green-400 rounded-full animate-float opacity-40" style={{animationDelay: '1s'}}></div>
        <div className="absolute top-1/2 left-3/4 w-1 h-1 bg-teal-400 rounded-full animate-float opacity-80" style={{animationDelay: '2s'}}></div>
      </div>

      <style>
        {`
          @keyframes moveBg {
            0% { background-position: 0 0; }
            50% { background-position: 100% 100%; }
            100% { background-position: 0 0; }
          }
          @keyframes shimmer {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
          @keyframes bounce-gentle {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-5px); }
          }
          .animate-shimmer::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
            animation: shimmer 2s infinite;
          }
        `}
      </style>


      <div className="max-w-7xl mx-auto grid lg:grid-cols-[380px_1fr] gap-10 relative z-10">
        
        {/* Left Sidebar - Water and Steps */}
        <div className="space-y-6">
          {/* Water Panel */}
          <div className="glass-card p-8 rounded-2xl shadow-3xl border border-white/40 backdrop-blur-2xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
          <div className="relative z-10">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-6 flex items-center gap-3">
              <span className="text-3xl animate-bounce">💧</span>
              Daily Water Tracker
            </h3>

            {loadingWater ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
                <p className="text-gray-600 ml-4 font-medium">Loading...</p>
              </div>
            ) : water ? (
              <>
                <div className="bg-gradient-to-r from-blue-50 to-cyan-50 p-4 rounded-xl mb-6 border border-blue-200">
                  <div className="text-lg text-gray-700 font-semibold">
                    🎯 Goal: <span className="text-blue-600 text-xl">{mlToL(water.goal)} L</span>
                  </div>
                </div>

                {/* Enhanced Progress bar */}
                <div className="relative mb-6">
                  <div className="w-full bg-gray-200 rounded-full h-6 overflow-hidden shadow-inner">
                    <div
                      className="h-full bg-gradient-to-r from-blue-400 via-cyan-400 to-emerald-400 transition-all duration-1000 ease-out relative overflow-hidden"
                      style={{
                        width: `${Math.min(100, (water.consumed / water.goal) * 100)}%`,
                      }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer"></div>
                    </div>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600 mt-2 font-medium">
                    <span className="bg-blue-100 px-3 py-1 rounded-full">{mlToL(water.consumed)} L</span>
                    <span className="bg-green-100 px-3 py-1 rounded-full">{Math.round((water.consumed / Math.max(1, water.goal)) * 100)}%</span>
                  </div>
                </div>

                {/* Quick Add Buttons */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <button
                    onClick={() => handleDrink(250)}
                    className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-bold py-3 px-4 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 relative overflow-hidden group"
                  >
                    <span className="absolute inset-0 bg-gradient-to-r from-blue-400 to-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                    <span className="relative">💧 +250ml</span>
                  </button>
                  <button
                    onClick={() => handleDrink(500)}
                    className="bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white font-bold py-3 px-4 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 relative overflow-hidden group"
                  >
                    <span className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                    <span className="relative">🌊 +500ml</span>
                  </button>
                </div>

                {/* Custom amount */}
                <div className="flex gap-3 mb-6">
                  <input
                    type="number"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(Number(e.target.value))}
                    className="input flex-1 text-center font-bold"
                    placeholder="Custom ml"
                  />
                  <button onClick={handleAddCustom} className="btn-primary px-6">
                    <span className="relative z-10">Add ✨</span>
                  </button>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <div className="stats-card p-3 text-center">
                    <div className="text-xl font-bold text-blue-600">{water.currentStreak || 0}</div>
                    <div className="text-xs text-gray-600 font-medium">Current Streak 🔥</div>
                  </div>
                  <div className="stats-card p-3 text-center">
                    <div className="text-xl font-bold text-emerald-600">{water.totalCompletedDays || water.completionsCount || 0}</div>
                    <div className="text-xs text-gray-600 font-medium">Total Days 🏆</div>
                  </div>
                </div>

                {/* Edit/Reset Goal */}
                <div className="flex gap-3">
                  {editingGoal ? (
                    <>
                      <input
                        type="number"
                        value={goalInput}
                        onChange={(e) => setGoalInput(e.target.value)}
                        className="input flex-1"
                        placeholder="Goal in ml"
                      />
                      <button onClick={handleGoalSave} className="btn-primary">
                        <span className="relative z-10">Save 💾</span>
                      </button>
                      <button
                        onClick={() => setEditingGoal(false)}
                        className="btn-secondary"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setEditingGoal(true)}
                        className="btn-secondary flex-1"
                      >
                        ⚙️ Edit Goal
                      </button>
                      <button
                        onClick={handleResetWater}
                        className="btn-danger"
                      >
                        🔄 Reset
                      </button>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="text-6xl mb-4 opacity-50">💧</div>
                <p className="text-gray-500 font-medium">No data yet. Start tracking!</p>
              </div>
            )}
          </div>
        </div>

        {/* Step Counter Panel */}
        <StepCounter />
        
        </div>

        {/* Habit Panel */}
        <div className="space-y-8">
          <div className="text-center glass-card p-8 rounded-2xl relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-green-500/10 to-teal-500/10"></div>
            <div className="relative z-10">
              <h2 className="text-4xl font-black bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 bg-clip-text text-transparent mb-3">
                {editingId ? '✏️ Edit Habit' : '✨ Add New Habit'}
              </h2>
              <p className="text-gray-600 font-medium">Build healthy habits that last a lifetime</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="form-container p-8 space-y-6 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-green-500/5"></div>
            <div className="relative z-10">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl font-medium animate-bounce">
                  ⚠️ {error}
                </div>
              )}

              <div className="space-y-2">
                <label className="label">🎯 Habit Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Morning workout, Read 30 minutes"
                  className="input w-full text-lg"
                />
              </div>

              <div className="space-y-2">
                <label className="label">🏷️ Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input w-full text-lg cursor-pointer"
                  required
                >
                  <option value="">Select a category...</option>
                  <option value="workout">💪 Workout</option>
                  <option value="nutrition">🥗 Nutrition</option>
                  <option value="sleep">😴 Sleep</option>
                </select>
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="label">📅 Frequency</label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    className="input w-full text-lg cursor-pointer"
                  >
                    <option value="daily">🌅 Daily</option>
                    <option value="weekly">📆 Weekly</option>
                    <option value="monthly">🗓️ Monthly</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="label">🔢 Times Per {frequency}</label>
                  <input
                    type="number"
                    min="1"
                    value={timesPerFrequency}
                    onChange={(e) => setTimesPerFrequency(Number(e.target.value))}
                    className="input w-full text-lg text-center font-bold"
                  />
                </div>
              </div>

              {frequency === 'weekly' && (
                <div className="space-y-3">
                  <label className="label">📋 Select Days</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {days.map((day) => (
                      <label 
                        key={day} 
                        className={`flex items-center justify-center gap-2 p-3 rounded-xl cursor-pointer transition-all duration-300 font-semibold ${
                          daysOfWeek.includes(day) 
                            ? 'bg-gradient-to-r from-emerald-500 to-green-500 text-white shadow-lg transform scale-105' 
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={daysOfWeek.includes(day)}
                          onChange={() => handleCheckboxChange(day)}
                          className="hidden"
                        />
                        <span className="text-sm">{day.slice(0, 3)}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-4 pt-4">
                <button type="submit" className="btn-primary flex-1 text-lg py-4">
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {editingId ? '🔄 Update Habit' : '✨ Create Habit'}
                  </span>
                </button>

                {editingId && (
                  <button type="button" onClick={resetForm} className="btn-secondary px-8 py-4">
                    ❌ Cancel
                  </button>
                )}
              </div>
            </div>
          </form>

          {/* Habit List */}
          <div className="glass-card p-8 rounded-2xl relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-indigo-500/5 to-purple-500/5"></div>
            <div className="relative z-10 space-y-4">
              <h3 className="text-2xl font-bold text-gray-800 text-center mb-6">
                📋 Your Habits ({habits.length})
              </h3>
              
              {/* Category Filter Buttons */}
              <div className="flex flex-wrap justify-center gap-3 mb-6">
                <button
                  onClick={() => setSelectedCategory('')}
                  className={`px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
                    selectedCategory === '' 
                      ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-lg scale-105' 
                      : 'bg-white/70 text-gray-600 hover:bg-white/90 hover:text-gray-800'
                  }`}
                >
                  🌟 All
                </button>
                <button
                  onClick={() => setSelectedCategory('workout')}
                  className={`px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
                    selectedCategory === 'workout' 
                      ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg scale-105' 
                      : 'bg-white/70 text-gray-600 hover:bg-white/90 hover:text-gray-800'
                  }`}
                >
                  💪 Workout
                </button>
                <button
                  onClick={() => setSelectedCategory('nutrition')}
                  className={`px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
                    selectedCategory === 'nutrition' 
                      ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg scale-105' 
                      : 'bg-white/70 text-gray-600 hover:bg-white/90 hover:text-gray-800'
                  }`}
                >
                  🥗 Nutrition
                </button>
                <button
                  onClick={() => setSelectedCategory('sleep')}
                  className={`px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
                    selectedCategory === 'sleep' 
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg scale-105' 
                      : 'bg-white/70 text-gray-600 hover:bg-white/90 hover:text-gray-800'
                  }`}
                >
                  😴 Sleep
                </button>
              </div>
              
              {habits.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-8xl mb-4 opacity-30">🌱</div>
                  <p className="text-xl text-gray-500 font-medium">No habits yet</p>
                  <p className="text-gray-400">Start building your first healthy habit!</p>
                </div>
              ) : (
                <div className="grid gap-4">
                {habits
                  .filter(habit => selectedCategory === '' || habit.category === selectedCategory)
                  .map((habit, index) => (
                  <div
                    key={habit._id}
                    className="habit-card p-6 relative group"
                    style={{animationDelay: `${index * 100}ms`}}
                  >
                    <div className="relative z-10 flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-emerald-800 mb-2 group-hover:text-emerald-600 transition-colors">
                          🎯 {habit.title}
                        </h3>
                        <div className="space-y-1 text-sm">
                          <div className="flex items-center gap-2 flex-wrap">
                            {/* Category Badge */}
                            <span className={`px-3 py-1 rounded-full font-semibold ${
                              habit.category === 'workout' ? 'bg-red-100 text-red-700' :
                              habit.category === 'nutrition' ? 'bg-green-100 text-green-700' :
                              habit.category === 'sleep' ? 'bg-blue-100 text-blue-700' :
                              'bg-gray-100 text-gray-700'
                            }`}>
                              {habit.category === 'workout' ? '💪' : 
                               habit.category === 'nutrition' ? '🥗' : 
                               habit.category === 'sleep' ? '😴' : '🏷️'} 
                              {habit.category || 'General'}
                            </span>
                            <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full font-semibold">
                              📅 {habit.frequency}
                            </span>
                            <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-semibold">
                              🔢 {habit.timesPerFrequency}x
                            </span>
                          </div>
                          {habit.frequency === 'weekly' && habit.daysOfWeek?.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {habit.daysOfWeek.map(day => (
                                <span key={day} className="bg-green-100 text-green-700 px-2 py-1 rounded-md text-xs font-medium">
                                  {day.slice(0, 3)}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 ml-4">
                        {/* Done Button */}
                        {habitCompletions[habit._id]?.completed ? (
                          <div className="bg-green-100 border-2 border-green-300 text-green-700 px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2">
                            ✅ Completed Today
                            {habitCompletions[habit._id]?.streak > 1 && (
                              <span className="bg-green-200 px-2 py-1 rounded-full text-xs">
                                🔥 {habitCompletions[habit._id].streak} streak
                              </span>
                            )}
                          </div>
                        ) : (
                          <button 
                            onClick={() => completeHabit(habit._id)}
                            disabled={completingHabit === habit._id}
                            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-300 transform hover:scale-105 flex items-center gap-2 ${
                              completingHabit === habit._id 
                                ? 'bg-gray-400 text-white cursor-not-allowed'
                                : 'bg-green-500 hover:bg-green-600 text-white'
                            }`}
                          >
                            {completingHabit === habit._id ? (
                              <>⏳ Completing...</>
                            ) : (
                              <>✅ Done</>
                            )}
                          </button>
                        )}
                        
                        <button 
                          onClick={() => handleEdit(habit)} 
                          className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-300 transform hover:scale-105 flex items-center gap-2"
                        >
                          ✏️ Edit
                        </button>
                        <button 
                          onClick={() => handleDelete(habit._id)} 
                          className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-300 transform hover:scale-105 flex items-center gap-2"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
