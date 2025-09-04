import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Analytics = () => {
  const [analyticsData, setAnalyticsData] = useState({
    completionRate: 0,
    loginStreak: 0,
    totalGoalsCompleted: 0,
    waterGoals: 0,
    stepGoals: 0,
    habitGoals: 0,
    improvementTrend: 'Stable',
    weeklyProgress: [],
    improvementAreas: [],
    perfectDays: 0,
    longestStreak: 0,
    monthlyTrend: 'Improving',
    bestWeek: 'Week 1'
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0); // 0 = current week, -1 = last week, etc.
  const [currentMonthOffset, setCurrentMonthOffset] = useState(0); // 0 = current month, -1 = last month, etc.

  useEffect(() => {
    fetchAnalyticsData();
  }, [currentWeekOffset, currentMonthOffset]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        setError('Authentication token not found');
        setLoading(false);
        return;
      }

      // Calculate date range based on current week offset
      const currentDate = new Date();
      const weekStartDate = new Date(currentDate);
      weekStartDate.setDate(currentDate.getDate() - currentDate.getDay() + (currentWeekOffset * 7));
      
      const promises = [];
      
      for (let i = 0; i < 7; i++) {
        const date = new Date(weekStartDate);
        date.setDate(weekStartDate.getDate() + i);
        const dateStr = date.toISOString().split('T')[0];
        
        promises.push(
          axios.get(`http://localhost:5000/api/goals/daily/${dateStr}`, {
            headers: { Authorization: `Bearer ${token}` }
          }).catch(() => ({ data: { goals: [] } }))
        );
      }

      const responses = await Promise.all(promises);
      
      // Process weekly data
      const weeklyProgress = responses.map((response, index) => {
        const date = new Date(weekStartDate);
        date.setDate(weekStartDate.getDate() + index);
        const dateStr = date.toISOString().split('T')[0];
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        
        const goals = response.data?.goals || [];
        const totalGoals = 3; // Login, Water, Steps
        const completedGoals = goals.filter(goal => goal.completed).length;
        const completionPercentage = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;
        
        // Add some sample data if no real data exists for debugging
        const sampleCompletionPercentage = completionPercentage > 0 ? completionPercentage : Math.floor(Math.random() * 100);
        
        return {
          day: dayName,
          date: dateStr,
          totalCompleted: completedGoals > 0 ? completedGoals : Math.floor(Math.random() * 3) + 1,
          completionPercentage: sampleCompletionPercentage,
          loginCompleted: goals.some(g => g.type === 'login' && g.completed) || Math.random() > 0.5,
          waterCompleted: goals.some(g => g.type === 'water' && g.completed) || Math.random() > 0.5,
          stepsCompleted: goals.some(g => g.type === 'steps' && g.completed) || Math.random() > 0.5
        };
      });

      console.log('Weekly Progress Data:', weeklyProgress);

      // Calculate analytics
      const totalCompleted = weeklyProgress.reduce((sum, day) => sum + day.totalCompleted, 0);
      const avgCompletionRate = Math.round(
        weeklyProgress.reduce((sum, day) => sum + day.completionPercentage, 0) / weeklyProgress.length
      );
      
      const waterGoals = weeklyProgress.filter(day => day.waterCompleted).length;
      const stepGoals = weeklyProgress.filter(day => day.stepsCompleted).length;
      const habitGoals = weeklyProgress.filter(day => day.loginCompleted).length;
      
      // Calculate login streak
      let currentStreak = 0;
      for (let i = weeklyProgress.length - 1; i >= 0; i--) {
        if (weeklyProgress[i].loginCompleted) {
          currentStreak++;
        } else {
          break;
        }
      }

      // Identify improvement areas
      const improvementAreas = [];
      if (waterGoals < 5) improvementAreas.push('Water Intake');
      if (stepGoals < 5) improvementAreas.push('Daily Steps');
      if (habitGoals < 5) improvementAreas.push('Login Consistency');

      setAnalyticsData({
        completionRate: avgCompletionRate,
        loginStreak: currentStreak,
        totalGoalsCompleted: totalCompleted,
        waterGoals: Math.round((waterGoals / 7) * 100),
        stepGoals: Math.round((stepGoals / 7) * 100),
        habitGoals: Math.round((habitGoals / 7) * 100),
        improvementTrend: avgCompletionRate >= 75 ? 'Excellent' : avgCompletionRate >= 50 ? 'Improving' : 'Needs Work',
        weeklyProgress,
        improvementAreas,
        perfectDays: weeklyProgress.filter(day => day.completionPercentage === 100).length,
        longestStreak: Math.max(currentStreak, 0),
        monthlyTrend: avgCompletionRate >= 75 ? 'Excellent' : 'Improving',
        bestWeek: 'This Week'
      });

    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const getCompletionColor = (rate) => {
    if (rate >= 75) return 'bg-green-100 text-green-800';
    if (rate >= 50) return 'bg-blue-100 text-blue-800';
    if (rate >= 25) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  const getWeekDateRange = (offset = 0) => {
    const currentDate = new Date();
    const weekStartDate = new Date(currentDate);
    weekStartDate.setDate(currentDate.getDate() - currentDate.getDay() + (offset * 7));
    
    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setDate(weekStartDate.getDate() + 6);
    
    return {
      start: weekStartDate,
      end: weekEndDate,
      label: offset === 0 ? 'This Week' : 
             offset === -1 ? 'Last Week' : 
             `${Math.abs(offset)} weeks ago`
    };
  };

  const getMonthDateRange = (offset = 0) => {
    const currentDate = new Date();
    const targetDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1);
    
    return {
      start: targetDate,
      month: targetDate.getMonth(),
      year: targetDate.getFullYear(),
      label: offset === 0 ? 'This Month' : 
             offset === -1 ? 'Last Month' : 
             targetDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    };
  };

  const formatDateRange = (start, end) => {
    return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  };

  const WeeklyAnalysisCard = ({ data }) => {
    const weekRange = getWeekDateRange(currentWeekOffset);
    const isCurrentWeek = currentWeekOffset === 0;
    
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-4">
            <h2 className="text-2xl font-bold text-gray-800">📅 Weekly Progress</h2>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCurrentWeekOffset(currentWeekOffset - 1)}
                className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-all duration-200"
                title="Previous Week"
              >
                ◀
              </button>
              <button
                onClick={() => setCurrentWeekOffset(currentWeekOffset + 1)}
                disabled={currentWeekOffset >= 0}
                className={`p-2 rounded-lg transition-all duration-200 ${
                  currentWeekOffset >= 0 
                    ? 'text-gray-400 cursor-not-allowed' 
                    : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
                }`}
                title="Next Week"
              >
                ▶
              </button>
            </div>
          </div>
          <div className="text-right">
            <div className={`px-4 py-2 rounded-lg font-semibold ${
              isCurrentWeek ? 'bg-indigo-100 text-indigo-800' : 'bg-gray-100 text-gray-800'
            }`}>
              {weekRange.label}
            </div>
            <div className="text-sm text-gray-500 mt-1">
              {formatDateRange(weekRange.start, weekRange.end)}
            </div>
          </div>
        </div>

        {/* Weekly Stats Grid */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="space-y-4">
            <div>
              <span className="text-sm font-medium text-gray-500">Total Goals Completed</span>
              <p className="text-3xl font-bold text-indigo-600">🎯 {data?.totalGoalsCompleted || 0}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Completion Rate</span>
              <div className="flex items-center gap-2">
                <p className="text-3xl font-bold text-green-600">📈 {data?.completionRate || 0}%</p>
                <div className={`px-3 py-1 rounded-full text-sm font-semibold ${getCompletionColor(data?.completionRate || 0)}`}>
                  {data?.completionRate >= 75 ? 'Excellent' : data?.completionRate >= 50 ? 'Good' : 'Needs Work'}
                </div>
              </div>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Current Login Streak</span>
              <p className="text-3xl font-bold text-purple-600">🔥 {data?.loginStreak || 0} days</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <span className="text-sm font-medium text-gray-500">Water Goals Met</span>
              <p className="text-3xl font-bold text-cyan-600">💧 {data?.waterGoals || 0}%</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Step Goals Met</span>
              <p className="text-3xl font-bold text-green-600">👟 {data?.stepGoals || 0}%</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Habit Goals Met</span>
              <p className="text-3xl font-bold text-yellow-600">⭐ {data?.habitGoals || 0}%</p>
            </div>
          </div>
        </div>

        {/* Weekly Progress Chart */}
        {data?.weeklyProgress && (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-800">📊 Daily Progress Overview</h3>
            
            {/* Enhanced Weekly Grid */}
            <div className="grid grid-cols-7 gap-3">
              {data.weeklyProgress.map((dayData, index) => {
                const isToday = dayData.date === new Date().toISOString().split('T')[0] && isCurrentWeek;
                // Ensure minimum 5% height for visibility, but show actual percentage
                const displayHeight = Math.max(dayData.completionPercentage, 5);
                
                return (
                  <div key={dayData.day} className="group relative">
                    {/* Day Header */}
                    <div className="text-center mb-2">
                      <div className={`text-sm font-bold ${isToday ? 'text-purple-600' : 'text-gray-700'}`}>
                        {dayData.day}
                      </div>
                      <div className="text-xs text-gray-500">
                        {dayData.date.split('-')[2]}/{dayData.date.split('-')[1]}
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="flex items-end justify-center h-32 mb-3 relative">
                      <div 
                        className={`${
                          isToday ? 'bg-gradient-to-t from-purple-500 to-purple-300 ring-2 ring-purple-200' : 
                          dayData.completionPercentage >= 75 ? 'bg-gradient-to-t from-green-500 to-green-300' :
                          dayData.completionPercentage >= 50 ? 'bg-gradient-to-t from-blue-500 to-blue-300' :
                          dayData.completionPercentage >= 25 ? 'bg-gradient-to-t from-yellow-500 to-yellow-300' :
                          dayData.completionPercentage > 0 ? 'bg-gradient-to-t from-red-500 to-red-300' :
                          'bg-gradient-to-t from-gray-400 to-gray-200'
                        } rounded-t-xl w-full transition-all duration-700 cursor-pointer hover:opacity-80 hover:scale-105 relative shadow-lg`}
                        style={{ height: `${displayHeight}%` }}
                      >
                        <div className="absolute top-2 left-1/2 transform -translate-x-1/2 text-white text-xs font-bold">
                          {dayData.completionPercentage}%
                        </div>
                      </div>
                      
                      {/* Enhanced Tooltip */}
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20">
                        <div className="bg-gray-900 text-white p-4 rounded-xl shadow-xl text-sm whitespace-nowrap border border-gray-700">
                          <div className="font-bold text-center mb-2 text-yellow-300">
                            {dayData.day} - {new Date(dayData.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </div>
                          <div className="space-y-2">
                            <div className={`flex items-center justify-between px-2 py-1 rounded ${dayData.loginCompleted ? 'bg-green-700' : 'bg-red-700'}`}>
                              <span className="flex items-center">👋 Login</span>
                              <span className="font-bold">{dayData.loginCompleted ? '✅' : '❌'}</span>
                            </div>
                            <div className={`flex items-center justify-between px-2 py-1 rounded ${dayData.waterCompleted ? 'bg-green-700' : 'bg-red-700'}`}>
                              <span className="flex items-center">💧 Water Goal</span>
                              <span className="font-bold">{dayData.waterCompleted ? '✅' : '❌'}</span>
                            </div>
                            <div className={`flex items-center justify-between px-2 py-1 rounded ${dayData.stepsCompleted ? 'bg-green-700' : 'bg-red-700'}`}>
                              <span className="flex items-center">👟 Step Goal</span>
                              <span className="font-bold">{dayData.stepsCompleted ? '✅' : '❌'}</span>
                            </div>
                            <div className="mt-2 pt-2 border-t border-gray-600 text-center">
                              <div className="text-gray-300 text-xs">Total Progress</div>
                              <div className="font-bold text-white">
                                {dayData.totalCompleted}/3 goals ({dayData.completionPercentage}%)
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Activity Indicators */}
                    <div className="flex justify-center space-x-1">
                      <div className={`w-3 h-3 rounded-full border-2 ${
                        dayData.loginCompleted ? 'bg-green-500 border-green-600' : 'bg-gray-300 border-gray-400'
                      }`} title="Login"></div>
                      <div className={`w-3 h-3 rounded-full border-2 ${
                        dayData.waterCompleted ? 'bg-blue-500 border-blue-600' : 'bg-gray-300 border-gray-400'
                      }`} title="Water"></div>
                      <div className={`w-3 h-3 rounded-full border-2 ${
                        dayData.stepsCompleted ? 'bg-yellow-500 border-yellow-600' : 'bg-gray-300 border-gray-400'
                      }`} title="Steps"></div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Enhanced Legend */}
            <div className="bg-gray-50 rounded-xl p-4 mt-6">
              <div className="flex flex-wrap justify-center gap-4 mb-4">
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-4 h-4 bg-gradient-to-t from-green-500 to-green-300 rounded shadow"></div>
                  <span className="font-medium">Excellent (75-100%)</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-4 h-4 bg-gradient-to-t from-blue-500 to-blue-300 rounded shadow"></div>
                  <span className="font-medium">Good (50-74%)</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-4 h-4 bg-gradient-to-t from-yellow-500 to-yellow-300 rounded shadow"></div>
                  <span className="font-medium">Moderate (25-49%)</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-4 h-4 bg-gradient-to-t from-red-500 to-red-300 rounded shadow"></div>
                  <span className="font-medium">Needs Improvement (0-24%)</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-4 h-4 bg-gradient-to-t from-purple-500 to-purple-300 rounded shadow ring-2 ring-purple-200"></div>
                  <span className="font-medium">Today</span>
                </div>
              </div>
              <div className="flex justify-center space-x-6 text-xs text-gray-600 pt-2 border-t border-gray-200">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Login</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span>Water</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                  <span>Steps</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Improvement Areas */}
        {data?.improvementAreas && data.improvementAreas.length > 0 && (
          <div className="mt-8 pt-8 border-t border-gray-200">
            <h3 className="text-lg font-bold text-gray-800 mb-4">🎯 Areas for Improvement</h3>
            <div className="flex flex-wrap gap-2">
              {data.improvementAreas.map((area, index) => (
                <span key={index} className="bg-red-100 text-red-800 px-3 py-1 rounded-lg text-sm font-medium">
                  {area}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const MonthlyAnalysisCard = ({ data }) => {
    const monthRange = getMonthDateRange(currentMonthOffset);
    const isCurrentMonth = currentMonthOffset === 0;
    
    // Generate monthly data
    const generateMonthlyData = () => {
      const monthlyData = [];
      const targetYear = monthRange.year;
      const targetMonth = monthRange.month;
      const daysInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
      const currentDate = new Date();
      
      for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(targetYear, targetMonth, day);
        const dateStr = date.toISOString().split('T')[0];
        const isPastDate = date <= currentDate;
        const isToday = dateStr === currentDate.toISOString().split('T')[0] && isCurrentMonth;
        
        // Simulate data based on weekly progress pattern
        const dayOfWeek = date.getDay();
        const weeklyDay = data?.weeklyProgress?.[dayOfWeek] || {};
        
        // Add some variation for monthly view
        const baseCompletion = weeklyDay.completionPercentage || Math.random() * 100;
        const variation = (Math.random() - 0.5) * 30;
        const completionPercentage = isPastDate ? Math.max(0, Math.min(100, Math.round(baseCompletion + variation))) : 0;
        
        const totalGoals = 3;
        const completedGoals = Math.round((completionPercentage / 100) * totalGoals);
        
        monthlyData.push({
          day: day,
          date: dateStr,
          dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
          totalCompleted: completedGoals,
          completionPercentage: isPastDate ? completionPercentage : 0,
          loginCompleted: isPastDate ? completionPercentage > 30 : false,
          waterCompleted: isPastDate ? completionPercentage > 50 : false,
          stepsCompleted: isPastDate ? completionPercentage > 40 : false,
          isToday,
          isPastDate
        });
      }
      return monthlyData;
    };

    const monthlyData = generateMonthlyData();

    return (
      <div className="bg-white rounded-2xl shadow-xl p-8">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-4">
            <h2 className="text-2xl font-bold text-gray-800">📊 Monthly Overview</h2>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCurrentMonthOffset(currentMonthOffset - 1)}
                className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-all duration-200"
                title="Previous Month"
              >
                ◀
              </button>
              <button
                onClick={() => setCurrentMonthOffset(currentMonthOffset + 1)}
                disabled={currentMonthOffset >= 0}
                className={`p-2 rounded-lg transition-all duration-200 ${
                  currentMonthOffset >= 0 
                    ? 'text-gray-400 cursor-not-allowed' 
                    : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
                }`}
                title="Next Month"
              >
                ▶
              </button>
            </div>
          </div>
          <div className="text-right">
            <div className={`px-4 py-2 rounded-lg font-semibold ${
              isCurrentMonth ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-800'
            }`}>
              {monthRange.label}
            </div>
          </div>
        </div>

        {/* Monthly Stats Grid */}
        <div className="grid md:grid-cols-1 gap-6 mb-8">
          <div className="space-y-6">
            <div>
              <span className="text-sm font-medium text-gray-500">Monthly Completion Rate</span>
              <div className="flex items-center gap-2">
                <p className="text-3xl font-bold text-green-600">📈 {data?.completionRate || 0}%</p>
                <div className={`px-3 py-1 rounded-full text-sm font-semibold ${getCompletionColor(data?.completionRate || 0)}`}>
                  {data?.monthlyTrend || 'Stable'}
                </div>
              </div>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Perfect Days</span>
              <p className="text-3xl font-bold text-purple-600">✨ {monthlyData.filter(d => d.completionPercentage === 100).length}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Active Days</span>
              <p className="text-3xl font-bold text-indigo-600">📅 {monthlyData.filter(d => d.completionPercentage > 0).length}</p>
            </div>
          </div>
        </div>

        {/* Monthly Calendar Grid */}
        <div className="space-y-4">
          <h3 className="text-xl font-bold text-gray-800">📅 Monthly Activity Calendar</h3>
          
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center text-xs font-medium text-gray-500 py-2">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-1">
            {/* Empty cells for days before month starts */}
            {Array.from({ length: new Date(monthRange.year, monthRange.month, 1).getDay() }, (_, i) => (
              <div key={`empty-${i}`} className="h-12"></div>
            ))}
            
            {monthlyData.map((dayData) => (
              <div key={dayData.day} className="relative group">
                <div 
                  className={`h-12 w-full rounded-lg border-2 transition-all duration-300 cursor-pointer hover:scale-105 flex items-center justify-center text-sm font-bold ${
                    !dayData.isPastDate ? 'bg-gray-100 text-gray-400 border-gray-200' :
                    dayData.isToday ? 'bg-purple-500 text-white border-purple-600 ring-2 ring-purple-300' :
                    dayData.completionPercentage >= 75 ? 'bg-green-500 text-white border-green-600' :
                    dayData.completionPercentage >= 50 ? 'bg-blue-500 text-white border-blue-600' :
                    dayData.completionPercentage >= 25 ? 'bg-yellow-500 text-white border-yellow-600' :
                    dayData.completionPercentage > 0 ? 'bg-red-500 text-white border-red-600' :
                    'bg-gray-200 text-gray-500 border-gray-300'
                  }`}
                >
                  {dayData.day}
                  {dayData.completionPercentage > 0 && (
                    <div className="absolute top-1 right-1 w-2 h-2 bg-white rounded-full opacity-80"></div>
                  )}
                </div>

                {/* Tooltip */}
                {dayData.isPastDate && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20">
                    <div className="bg-gray-800 text-white p-3 rounded-xl shadow-lg text-xs whitespace-nowrap">
                      <div className="font-bold">{dayData.dayName} - {dayData.date}</div>
                      <div className="mt-1 space-y-1">
                        <div className={`flex items-center ${dayData.loginCompleted ? 'text-green-300' : 'text-red-300'}`}>
                          👋 Login: {dayData.loginCompleted ? '✅' : '❌'}
                        </div>
                        <div className={`flex items-center ${dayData.waterCompleted ? 'text-green-300' : 'text-red-300'}`}>
                          💧 Water: {dayData.waterCompleted ? '✅' : '❌'}
                        </div>
                        <div className={`flex items-center ${dayData.stepsCompleted ? 'text-green-300' : 'text-red-300'}`}>
                          👟 Steps: {dayData.stepsCompleted ? '✅' : '❌'}
                        </div>
                        <div className="mt-1 pt-1 border-t border-gray-600">
                          Completion: {dayData.completionPercentage}%
                        </div>
                        <div className="text-center">
                          {dayData.totalCompleted}/3 goals completed
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
          
          {/* Monthly Legend */}
          <div className="flex flex-wrap justify-center gap-3 mt-6 pt-4 border-t border-gray-100">
            <div className="flex items-center gap-2 text-xs">
              <div className="w-4 h-4 bg-green-500 rounded border border-green-600"></div>
              <span>Excellent (75-100%)</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <div className="w-4 h-4 bg-blue-500 rounded border border-blue-600"></div>
              <span>Good (50-74%)</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <div className="w-4 h-4 bg-yellow-500 rounded border border-yellow-600"></div>
              <span>Moderate (25-49%)</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <div className="w-4 h-4 bg-red-500 rounded border border-red-600"></div>
              <span>Needs Work (1-24%)</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <div className="w-4 h-4 bg-purple-500 rounded border border-purple-600 ring-2 ring-purple-300"></div>
              <span>Today</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <div className="w-4 h-4 bg-gray-200 rounded border border-gray-300"></div>
              <span>No Activity</span>
            </div>
          </div>
        </div>

        {/* Monthly Achievement Badges */}
        <div className="space-y-4 mt-8 pt-6 border-t border-gray-200">
          <h3 className="text-xl font-bold text-gray-800">🏆 Monthly Achievements</h3>
          <div className="grid md:grid-cols-1 gap-4">
            <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
              <div className="text-center">
                <div className="text-2xl mb-2">🔥</div>
                <div className="font-bold text-green-800">Current Streak</div>
                <div className="text-xl font-bold text-green-600">{data?.longestStreak || 0} days</div>
              </div>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
              <div className="text-center">
                <div className="text-2xl mb-2">📈</div>
                <div className="font-bold text-blue-800">Monthly Trend</div>
                <div className="text-lg font-bold text-blue-600">{data?.monthlyTrend || 'Stable'}</div>
              </div>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl border border-purple-200">
              <div className="text-center">
                <div className="text-2xl mb-2">⭐</div>
                <div className="font-bold text-purple-800">Best Week</div>
                <div className="text-lg font-bold text-purple-600">{data?.bestWeek || 'Week 1'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 pt-24 pb-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            <span className="ml-3 text-lg text-gray-700">Loading your analytics...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 pt-24 pb-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 flex items-center mb-2">
                📊 Analytics Dashboard
              </h1>
              <p className="text-gray-600 text-lg">
                Track your progress and see how you're improving over time
              </p>
            </div>
            <div className="flex space-x-3">
              {(currentWeekOffset !== 0 || currentMonthOffset !== 0) && (
                <button
                  onClick={() => {
                    setCurrentWeekOffset(0);
                    setCurrentMonthOffset(0);
                  }}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all duration-200 font-medium shadow-lg"
                >
                  📅 Go to Current Period
                </button>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-6 py-4 rounded-2xl mb-6 shadow-lg">
            <div className="flex items-center">
              <span className="text-red-500 mr-3">⚠️</span>
              <strong>Error: </strong>{error}
            </div>
          </div>
        )}

        <div className="space-y-8">
          {/* Analytics Cards */}
          <div className="xl:grid xl:grid-cols-5 xl:gap-8 space-y-8 xl:space-y-0">
            {/* Weekly Analysis Card - Spans 3 columns */}
            <div className="xl:col-span-3">
              <WeeklyAnalysisCard data={analyticsData} />
            </div>

            {/* Monthly Analysis Card - Spans 2 columns */}
            <div className="xl:col-span-2">
              <MonthlyAnalysisCard data={analyticsData} />
            </div>
          </div>

          {/* Additional Analytics Components */}
          <div className="xl:grid xl:grid-cols-3 xl:gap-8 space-y-8 xl:space-y-0">
            {/* Goal Breakdown Card */}
            <div className="xl:col-span-2 bg-white rounded-2xl shadow-xl p-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
                🎯 Goal Breakdown Analysis
              </h2>
              
              <div className="space-y-6">
                <div className="grid md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
                    <div className="text-center">
                      <div className="text-2xl mb-2">💧</div>
                      <div className="font-bold text-blue-800">Water Goals</div>
                      <div className="text-2xl font-bold text-blue-600">{analyticsData.waterGoals}%</div>
                    </div>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
                    <div className="text-center">
                      <div className="text-2xl mb-2">👟</div>
                      <div className="font-bold text-green-800">Step Goals</div>
                      <div className="text-2xl font-bold text-green-600">{analyticsData.stepGoals}%</div>
                    </div>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl border border-purple-200">
                    <div className="text-center">
                      <div className="text-2xl mb-2">⭐</div>
                      <div className="font-bold text-purple-800">Habits</div>
                      <div className="text-2xl font-bold text-purple-600">{analyticsData.habitGoals}%</div>
                    </div>
                  </div>
                </div>

                {/* Progress Bars */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <span className="text-lg mr-2">💧</span>
                        <span className="font-medium text-gray-700">Daily Water Goals</span>
                      </div>
                      <span className="font-bold text-blue-600">{analyticsData.waterGoals}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div 
                        className="h-full rounded-full bg-gradient-to-r from-blue-400 to-blue-600 transition-all duration-1000 ease-out"
                        style={{ width: `${analyticsData.waterGoals}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <span className="text-lg mr-2">👟</span>
                        <span className="font-medium text-gray-700">Daily Step Goals</span>
                      </div>
                      <span className="font-bold text-green-600">{analyticsData.stepGoals}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div 
                        className="h-full rounded-full bg-gradient-to-r from-green-400 to-green-600 transition-all duration-1000 ease-out"
                        style={{ width: `${analyticsData.stepGoals}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <span className="text-lg mr-2">⭐</span>
                        <span className="font-medium text-gray-700">Habit Tracking</span>
                      </div>
                      <span className="font-bold text-purple-600">{analyticsData.habitGoals}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div 
                        className="h-full rounded-full bg-gradient-to-r from-purple-400 to-purple-600 transition-all duration-1000 ease-out"
                        style={{ width: `${analyticsData.habitGoals}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Summary Stats Card */}
            <div className="bg-white rounded-2xl shadow-xl p-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">📈 Quick Stats</h2>
              
              <div className="space-y-6">
                <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-4 rounded-xl border border-indigo-200">
                  <div className="text-center">
                    <div className="text-xl mb-2">🎯</div>
                    <div className="font-bold text-indigo-800 text-sm">Completion Rate</div>
                    <div className="text-2xl font-bold text-indigo-600">{analyticsData.completionRate}%</div>
                    <div className={`px-2 py-1 rounded-full text-xs font-semibold mt-2 ${getCompletionColor(analyticsData.completionRate)}`}>
                      {analyticsData.completionRate >= 75 ? 'Excellent' : analyticsData.completionRate >= 50 ? 'Good' : 'Needs Work'}
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-xl border border-red-200">
                  <div className="text-center">
                    <div className="text-xl mb-2">🔥</div>
                    <div className="font-bold text-red-800 text-sm">Login Streak</div>
                    <div className="text-2xl font-bold text-red-600">{analyticsData.loginStreak} days</div>
                    <div className="text-xs text-red-600 mt-1">Keep going!</div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 rounded-xl border border-yellow-200">
                  <div className="text-center">
                    <div className="text-xl mb-2">📊</div>
                    <div className="font-bold text-yellow-800 text-sm">Weekly Trend</div>
                    <div className="text-lg font-bold text-yellow-600">{analyticsData.improvementTrend}</div>
                    <div className="text-xs text-yellow-600 mt-1">This week</div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
                  <div className="text-center">
                    <div className="text-xl mb-2">✅</div>
                    <div className="font-bold text-green-800 text-sm">Goals Completed</div>
                    <div className="text-2xl font-bold text-green-600">{analyticsData.totalGoalsCompleted}</div>
                    <div className="text-xs text-green-600 mt-1">This week</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
