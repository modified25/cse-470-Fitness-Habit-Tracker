import React, { useState, useEffect } from 'react';

export default function AddHabit() {
  const [habit, setHabit] = useState({
    title: '',
    frequency: '',
    timesPerFrequency: '',
    daysOfWeek: [], // Optional, only used for 'weekly'
  });

  const [days, setDays] = useState([
    { day: 'Mon', checked: false },
    { day: 'Tue', checked: false },
    { day: 'Wed', checked: false },
    { day: 'Thu', checked: false },
    { day: 'Fri', checked: false },
    { day: 'Sat', checked: false },
    { day: 'Sun', checked: false },
  ]);

  const handleCheckboxChange = (index) => {
    const updated = [...days];
    updated[index].checked = !updated[index].checked;
    setDays(updated);
    const selectedDays = updated.filter(d => d.checked).map(d => d.day);
    setHabit({ ...habit, daysOfWeek: selectedDays });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!habit.title || !habit.frequency || !habit.timesPerFrequency) {
      alert('Please fill out all required fields.');
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/habits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Uncomment below if using JWT auth
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          title: habit.title,
          frequency: habit.frequency,
          timesPerFrequency: habit.timesPerFrequency,
          daysOfWeek: habit.frequency === 'weekly' ? habit.daysOfWeek : [],
        })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to add habit');
      }

      alert('Habit added successfully!');
      setHabit({ title: '', frequency: '', timesPerFrequency: '', daysOfWeek: [] });
      setDays(days.map(d => ({ ...d, checked: false })));

    } catch (err) {
      console.error('Error:', err.message);
      alert('Error adding habit: ' + err.message);
    }
  };


  

  return (
    <div className="min-h-screen bg-rose-50 flex items-center justify-center">
      <div className="bg-white p-8 rounded-2xl shadow-md w-full max-w-md">
        <h2 className="bg-white text-2xl font-semibold text-rose-600 mb-6 text-center">Add New Habit</h2>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Habit title"
            value={habit.title}
            onChange={(e) => setHabit({ ...habit, title: e.target.value })}
            required
            className="w-full px-4 py-2 border rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-rose-300"
          />

          <select
            value={habit.frequency}
            onChange={(e) => setHabit({ ...habit, frequency: e.target.value })}
            required
            className="w-full px-4 py-2 border rounded-lg mb-4 bg-white focus:outline-none focus:ring-2 focus:ring-rose-300"
          >
            <option value="">Select frequency</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>

          <input
            type="number"
            placeholder="Times per frequency (e.g., 3)"
            value={habit.timesPerFrequency}
            onChange={(e) => setHabit({ ...habit, timesPerFrequency: parseInt(e.target.value) })}
            required
            className="w-full px-4 py-2 border rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-rose-300"
          />

          {habit.frequency === 'weekly' && (
            <div className="mb-4">
              <label className="block font-medium text-gray-700 mb-2">Select days:</label>
              <div className="grid grid-cols-4 gap-2">
                {days.map((day, index) => (
                  <label key={index} className="flex items-center space-x-2 text-sm">
                    <input
                      type="checkbox"
                      checked={day.checked}
                      onChange={() => handleCheckboxChange(index)}
                    />
                    <span>{day.day}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-rose-500 text-white py-2 rounded-lg hover:bg-rose-600 transition"
          >
            Save Habit
          </button>
        </form>
      </div>
    </div>
  );
}
