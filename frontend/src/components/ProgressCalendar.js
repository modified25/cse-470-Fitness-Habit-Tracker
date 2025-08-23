import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function ProgressCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [progressData, setProgressData] = useState(null);
  const [loading, setLoading] = useState(true);

  const authHeader = {
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  };

  useEffect(() => {
    fetchMonthlyProgress();
  }, [currentDate]);

  // Add effect to refresh data when page becomes visible (user navigates back)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log('Page became visible, refreshing calendar data...');
        fetchMonthlyProgress();
      }
    };

    const handleFocus = () => {
      console.log('Window focused, refreshing calendar data...');
      fetchMonthlyProgress();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [currentDate]);

  const fetchMonthlyProgress = async () => {
    try {
      setLoading(true);
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1;
      
      const response = await axios.get(
        `http://localhost:5000/api/goals/monthly?year=${year}&month=${month}`,
        authHeader
      );
      console.log('Monthly progress data:', response.data);
      setProgressData(response.data);
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch monthly progress:', err);
      setLoading(false);
    }
  };

  const navigateMonth = (direction) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + direction);
    setCurrentDate(newDate);
  };

  const refreshCalendar = () => {
    fetchMonthlyProgress();
  };

  const getMonthName = (date) => {
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const getDayProgress = (day) => {
    if (!progressData || !progressData.dailyProgress) return null;
    return progressData.dailyProgress[day];
  };

  const getDayColorClass = (dayProgress) => {
    if (!dayProgress) return 'bg-gray-100 text-gray-400';
    
    // Use the totalGoalsCompleted from the daily goals API
    const goalsAchieved = dayProgress.totalGoalsCompleted || 0;

    if (goalsAchieved >= 3) return 'bg-green-500 text-white shadow-lg'; // All 3 goals
    if (goalsAchieved >= 2) return 'bg-green-400 text-white shadow-md'; // 2 goals
    if (goalsAchieved >= 1) return 'bg-yellow-400 text-white shadow-md'; // 1 goal
    return 'bg-red-200 text-gray-600'; // No goals
  };

  const getGoalIcons = (dayProgress) => {
    if (!dayProgress) return [];
    
    const icons = [];
    if (dayProgress.hasLogin) icons.push('🔥');
    if (dayProgress.waterGoalMet) icons.push('💧');
    if (dayProgress.stepGoalMet) icons.push('👟');
    if (dayProgress.habitsCompleted > 0) icons.push('✅');
    
    return icons;
  };

  const renderCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const days = [];

    // Empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(
        <div key={`empty-${i}`} className="h-16 bg-gray-50 rounded-lg"></div>
      );
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dayProgress = getDayProgress(day);
      const colorClass = getDayColorClass(dayProgress);
      const goalIcons = getGoalIcons(dayProgress);
      const isToday = new Date().getDate() === day && 
                     new Date().getMonth() === currentDate.getMonth() && 
                     new Date().getFullYear() === currentDate.getFullYear();

      days.push(
        <div
          key={day}
          className={`h-16 rounded-lg flex flex-col items-center justify-center cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-xl relative group ${colorClass} ${
            isToday ? 'ring-4 ring-blue-400 ring-opacity-60' : ''
          }`}
          title={`Day ${day}: ${goalIcons.length} goals achieved`}
        >
          <div className="font-bold text-sm">{day}</div>
          <div className="flex gap-0.5 text-xs">
            {goalIcons.slice(0, 4).map((icon, index) => (
              <span key={index} className="text-xs">{icon}</span>
            ))}
          </div>
          
          {/* Hover tooltip */}
          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block z-10">
            <div className="bg-gray-800 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap shadow-xl">
              <div className="font-semibold">Day {day}</div>
              {dayProgress && (
                <div className="space-y-1 mt-1">
                  <div className={dayProgress.hasLogin ? 'text-green-300' : 'text-red-300'}>
                    🔥 {dayProgress.hasLogin ? 'Logged in' : 'No login'}
                  </div>
                  <div className={dayProgress.waterGoalMet ? 'text-blue-300' : 'text-red-300'}>
                    💧 {dayProgress.waterGoalMet ? 'Water goal met' : 'Water goal missed'}
                  </div>
                  <div className={dayProgress.stepGoalMet ? 'text-yellow-300' : 'text-red-300'}>
                    👟 {dayProgress.stepGoalMet ? 'Step goal met' : 'Step goal missed'}
                  </div>
                  <div className="text-purple-300">
                    📊 {dayProgress.totalGoalsCompleted}/3 goals completed
                  </div>
                  <div className="text-indigo-300">
                    🎯 {dayProgress.completionPercentage}% completion
                  </div>
                </div>
              )}
              <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-800"></div>
            </div>
          </div>
        </div>
      );
    }

    return days;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded mb-4"></div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 35 }, (_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl p-6 hover:shadow-2xl transition-all duration-300">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            📅 Progress Calendar
          </h3>
          <button
            onClick={refreshCalendar}
            className="w-8 h-8 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 text-white flex items-center justify-center hover:from-green-600 hover:to-emerald-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-110"
            title="Refresh Calendar"
          >
            🔄
          </button>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => navigateMonth(-1)}
            className="w-10 h-10 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white flex items-center justify-center hover:from-indigo-600 hover:to-purple-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-110"
          >
            ◀
          </button>
          <span className="text-lg font-semibold text-gray-700 min-w-[160px] text-center">
            {getMonthName(currentDate)}
          </span>
          <button
            onClick={() => navigateMonth(1)}
            className="w-10 h-10 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white flex items-center justify-center hover:from-indigo-600 hover:to-purple-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-110"
          >
            ▶
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl">
        <div className="text-sm font-semibold text-gray-700 mb-2">Goal Achievement Legend:</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-green-500"></div>
            <span>3 Goals (Perfect)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-green-400"></div>
            <span>2 Goals (Great)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-yellow-400"></div>
            <span>1 Goal (Good)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-red-200"></div>
            <span>0 Goals</span>
          </div>
        </div>
        <div className="mt-2 text-xs text-gray-600">
          <span className="font-medium">Daily Goals:</span> 🔥 Login • 💧 Water Intake • 👟 Step Count
        </div>
      </div>

      {/* Calendar */}
      <div className="space-y-2">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-2 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-sm font-semibold text-gray-600 py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar days */}
        <div className="grid grid-cols-7 gap-2">
          {renderCalendarDays()}
        </div>
      </div>

      {/* Monthly Stats */}
      {progressData && (
        <div className="mt-6 p-4 bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl">
          <div className="text-sm font-semibold text-gray-700 mb-3">📊 Monthly Summary:</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{progressData.monthlyStats.totalLoginDays}</div>
              <div className="text-gray-600">Login Days</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{progressData.monthlyStats.totalWaterGoals}</div>
              <div className="text-gray-600">Water Goals</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{progressData.monthlyStats.totalStepGoals}</div>
              <div className="text-gray-600">Step Goals</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{progressData.monthlyStats.perfectDays}</div>
              <div className="text-gray-600">Perfect Days</div>
            </div>
          </div>
          <div className="mt-3 text-center">
            <div className="text-lg font-bold text-indigo-600">{progressData.monthlyStats.averageCompletion}%</div>
            <div className="text-gray-600 text-sm">Average Completion</div>
          </div>
        </div>
      )}
    </div>
  );
}
