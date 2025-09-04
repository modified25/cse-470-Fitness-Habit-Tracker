import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import ProgressCalendar from '../components/ProgressCalendar';
import SevenDayChallenge from '../components/SevenDayChallenge';
import BadgeSystem from '../components/BadgeSystem';

export default function Account() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [weightHistory, setWeightHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [testGoalsLoading, setTestGoalsLoading] = useState(false);
  
  const [editForm, setEditForm] = useState({
    username: '',
    email: '',
    phoneNumber: '',
    dateOfBirth: '',
    address: '',
    height: '',
    weight: ''
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const authHeader = {
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  };

  useEffect(() => {
    fetchUserProfile();
    fetchWeightHistory();
    // Trigger calendar refresh when Account page loads
    setRefreshKey(prev => prev + 1);
  }, []);

  const fetchUserProfile = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/users/profile', authHeader);
      setUser(response.data.user);
      setEditForm({
        username: response.data.user.username,
        email: response.data.user.email,
        phoneNumber: response.data.user.phoneNumber,
        dateOfBirth: response.data.user.dateOfBirth?.split('T')[0],
        address: response.data.user.address,
        height: response.data.user.height,
        weight: response.data.user.weight
      });
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch profile data');
      setLoading(false);
    }
  };

  const fetchWeightHistory = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/users/weight-history', authHeader);
      setWeightHistory(response.data.weightHistory);
    } catch (err) {
      console.error('Failed to fetch weight history:', err);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const response = await axios.put('http://localhost:5000/api/users/profile', editForm, authHeader);
      setUser(response.data.user);
      setEditing(false);
      setSuccess('Profile updated successfully!');
      
      // If weight was changed, refresh weight history
      if (editForm.weight !== user.weight) {
        fetchWeightHistory();
      }
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to update profile');
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    try {
      await axios.put('http://localhost:5000/api/users/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      }, authHeader);
      
      setSuccess('Password changed successfully!');
      setShowPasswordChange(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to change password');
    }
  };

  const completeTestGoals = async () => {
    try {
      setTestGoalsLoading(true);
      setError('');
      setSuccess('');

      await axios.post('http://localhost:5000/api/users/complete-test-goals', {}, authHeader);
      setSuccess('Test goals completed for today! Check the calendar.');
      
      // Refresh the calendar
      setRefreshKey(prev => prev + 1);
      
      setTestGoalsLoading(false);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to complete test goals');
      setTestGoalsLoading(false);
    }
  };

  const getBMIColor = (category) => {
    switch (category) {
      case 'Severely Underweight': return 'text-red-800 bg-red-100 border-red-300';
      case 'Underweight': return 'text-blue-600 bg-blue-100 border-blue-300';
      case 'Normal weight': return 'text-green-600 bg-green-100 border-green-300';
      case 'Overweight': return 'text-yellow-600 bg-yellow-100 border-yellow-300';
      case 'Obese Class I': return 'text-orange-600 bg-orange-100 border-orange-300';
      case 'Obese Class II': return 'text-red-600 bg-red-100 border-red-300';
      case 'Obese Class III': return 'text-red-800 bg-red-200 border-red-400';
      default: return 'text-gray-600 bg-gray-100 border-gray-300';
    }
  };

  const getBMIIcon = (category) => {
    switch (category) {
      case 'Severely Underweight': return '🚨';
      case 'Underweight': return '📉';
      case 'Normal weight': return '✅';
      case 'Overweight': return '📈';
      case 'Obese Class I': return '⚠️';
      case 'Obese Class II': return '🚨';
      case 'Obese Class III': return '🆘';
      default: return '📊';
    }
  };

  const calculateAge = (dateOfBirth) => {
    const today = new Date();
    const birth = new Date(dateOfBirth);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 py-8">
      <div className="max-w-8xl mx-auto px-4">{/* Increased max-width for calendar layout */}
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800">👤 My Account</h1>
          <div className="flex gap-4">
            <button
              onClick={completeTestGoals}
              disabled={testGoalsLoading}
              className="bg-green-500 text-white px-6 py-3 rounded-xl hover:bg-green-600 transition-all duration-300 font-semibold shadow-lg disabled:opacity-50"
            >
              {testGoalsLoading ? '⏳ Testing...' : '🎯 Complete Test Goals'}
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="bg-indigo-500 text-white px-6 py-3 rounded-xl hover:bg-indigo-600 transition-all duration-300 font-semibold shadow-lg"
            >
              ← Back to Dashboard
            </button>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-xl mb-6">
            ⚠️ {error}
          </div>
        )}
        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-xl mb-6">
            ✅ {success}
          </div>
        )}

        <div className="grid xl:grid-cols-5 lg:grid-cols-1 gap-8">
          {/* Left Side - Challenge and Calendar */}
          <div className="xl:col-span-2 lg:col-span-1 order-2 xl:order-1 space-y-8">
            {/* 7-Day Challenge */}
            <SevenDayChallenge />
            
            {/* Progress Calendar */}
            <ProgressCalendar key={refreshKey} />
          </div>

          {/* Main Content */}
          <div className="xl:col-span-2 lg:col-span-1 order-1 xl:order-2">
            {/* Profile Information */}
            <div className="bg-white rounded-2xl shadow-xl p-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">📋 Profile Information</h2>
                <button
                  onClick={() => setEditing(!editing)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all duration-300 ${
                    editing 
                      ? 'bg-gray-500 text-white hover:bg-gray-600' 
                      : 'bg-indigo-500 text-white hover:bg-indigo-600'
                  }`}
                >
                  {editing ? '❌ Cancel' : '✏️ Edit Profile'}
                </button>
              </div>

              {editing ? (
                <form onSubmit={handleEditSubmit} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                      <input
                        type="text"
                        value={editForm.username}
                        onChange={(e) => setEditForm({...editForm, username: e.target.value})}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={editForm.phoneNumber}
                        onChange={(e) => setEditForm({...editForm, phoneNumber: e.target.value})}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                      <input
                        type="date"
                        value={editForm.dateOfBirth}
                        onChange={(e) => setEditForm({...editForm, dateOfBirth: e.target.value})}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                    <textarea
                      value={editForm.address}
                      onChange={(e) => setEditForm({...editForm, address: e.target.value})}
                      rows="3"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Height (cm)</label>
                      <input
                        type="number"
                        value={editForm.height}
                        onChange={(e) => setEditForm({...editForm, height: e.target.value})}
                        min="50"
                        max="300"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Weight (kg)</label>
                      <input
                        type="number"
                        value={editForm.weight}
                        onChange={(e) => setEditForm({...editForm, weight: e.target.value})}
                        min="20"
                        max="500"
                        step="0.1"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button
                      type="submit"
                      className="bg-green-500 text-white px-6 py-3 rounded-lg hover:bg-green-600 transition-all duration-300 font-semibold"
                    >
                      💾 Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="bg-gray-500 text-white px-6 py-3 rounded-lg hover:bg-gray-600 transition-all duration-300 font-semibold"
                    >
                      ❌ Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <span className="text-sm font-medium text-gray-500">Username</span>
                        <p className="text-lg font-semibold text-gray-800">👤 {user.username}</p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-500">Email</span>
                        <p className="text-lg font-semibold text-gray-800">📧 {user.email}</p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-500">Phone Number</span>
                        <p className="text-lg font-semibold text-gray-800">📱 {user.phoneNumber}</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <span className="text-sm font-medium text-gray-500">Age</span>
                        <p className="text-lg font-semibold text-gray-800">🎂 {calculateAge(user.dateOfBirth)} years old</p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-500">Height</span>
                        <p className="text-lg font-semibold text-gray-800">📏 {user.height} cm</p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-500">Current Weight</span>
                        <p className="text-lg font-semibold text-gray-800">⚖️ {user.weight} kg</p>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <span className="text-sm font-medium text-gray-500">Address</span>
                    <p className="text-lg font-semibold text-gray-800">🏠 {user.address}</p>
                  </div>
                </div>
              )}

              {/* Password Change Section */}
              <div className="mt-8 pt-8 border-t border-gray-200">
                <button
                  onClick={() => setShowPasswordChange(!showPasswordChange)}
                  className="bg-purple-500 text-white px-6 py-3 rounded-lg hover:bg-purple-600 transition-all duration-300 font-semibold"
                >
                  🔒 Change Password
                </button>

                {showPasswordChange && (
                  <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                      <input
                        type="password"
                        value={passwordForm.currentPassword}
                        onChange={(e) => setPasswordForm({...passwordForm, currentPassword: e.target.value})}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                        required
                      />
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                        <input
                          type="password"
                          value={passwordForm.newPassword}
                          onChange={(e) => setPasswordForm({...passwordForm, newPassword: e.target.value})}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                        <input
                          type="password"
                          value={passwordForm.confirmPassword}
                          onChange={(e) => setPasswordForm({...passwordForm, confirmPassword: e.target.value})}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                          required
                        />
                      </div>
                    </div>
                    <div className="flex gap-4">
                      <button
                        type="submit"
                        className="bg-green-500 text-white px-6 py-3 rounded-lg hover:bg-green-600 transition-all duration-300 font-semibold"
                      >
                        🔄 Update Password
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPasswordChange(false)}
                        className="bg-gray-500 text-white px-6 py-3 rounded-lg hover:bg-gray-600 transition-all duration-300 font-semibold"
                      >
                        ❌ Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* Badge System */}
            <div className="mt-8">
              <BadgeSystem />
            </div>
          </div>

          {/* BMI and Health Stats - Right Side */}
          <div className="xl:col-span-1 lg:col-span-1 order-3 xl:order-3">
            <div className="space-y-8">
              {/* BMI Card */}
              <div className="bg-white rounded-2xl shadow-xl p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4">📊 BMI Analysis</h3>
              
              {/* BMI Score and Category */}
              <div className="text-center mb-6">
                <div className="text-5xl font-bold text-indigo-600 mb-3">{user.bmi}</div>
                <div className={`inline-block px-4 py-2 rounded-xl text-sm font-bold border-2 ${getBMIColor(user.bmiCategory)}`}>
                  {getBMIIcon(user.bmiCategory)} {user.bmiCategory}
                </div>
              </div>

              {/* BMI Scale Visualization */}
              <div className="mb-6">
                <div className="text-sm font-medium text-gray-700 mb-2">BMI Scale Reference:</div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between items-center p-1 rounded bg-red-50">
                    <span>{'< 16'}</span>
                    <span className="text-red-800 font-medium">Severely Underweight</span>
                  </div>
                  <div className="flex justify-between items-center p-1 rounded bg-blue-50">
                    <span>16 - 18.4</span>
                    <span className="text-blue-600 font-medium">Underweight</span>
                  </div>
                  <div className="flex justify-between items-center p-1 rounded bg-green-50">
                    <span>18.5 - 24.9</span>
                    <span className="text-green-600 font-medium">Normal weight</span>
                  </div>
                  <div className="flex justify-between items-center p-1 rounded bg-yellow-50">
                    <span>25 - 29.9</span>
                    <span className="text-yellow-600 font-medium">Overweight</span>
                  </div>
                  <div className="flex justify-between items-center p-1 rounded bg-orange-50">
                    <span>30 - 34.9</span>
                    <span className="text-orange-600 font-medium">Obese Class I</span>
                  </div>
                  <div className="flex justify-between items-center p-1 rounded bg-red-50">
                    <span>35 - 39.9</span>
                    <span className="text-red-600 font-medium">Obese Class II</span>
                  </div>
                  <div className="flex justify-between items-center p-1 rounded bg-red-100">
                    <span>{'≥ 40'}</span>
                    <span className="text-red-800 font-medium">Obese Class III</span>
                  </div>
                </div>
              </div>

              {/* Ideal Weight Range */}
              {user.idealWeightRange && (
                <div className="mb-6 p-4 bg-indigo-50 rounded-xl">
                  <h4 className="font-semibold text-indigo-800 mb-2">🎯 Ideal Weight Range:</h4>
                  <div className="text-sm text-indigo-700">
                    <p><strong>{user.idealWeightRange.min} - {user.idealWeightRange.max} kg</strong></p>
                    <p className="mt-1">
                      Current difference: 
                      <span className={`ml-1 font-semibold ${
                        user.idealWeightRange.difference > 0 ? 'text-red-600' : 
                        user.idealWeightRange.difference < 0 ? 'text-blue-600' : 'text-green-600'
                      }`}>
                        {user.idealWeightRange.difference > 0 ? '+' : ''}{user.idealWeightRange.difference.toFixed(1)} kg
                      </span>
                    </p>
                  </div>
                </div>
              )}

              {/* Health Risks */}
              {user.bmiHealthRisks && user.bmiHealthRisks.length > 0 && (
                <div className="mb-6">
                  <h4 className="font-semibold text-red-700 mb-3">⚠️ Health Considerations:</h4>
                  <ul className="space-y-1">
                    {user.bmiHealthRisks.map((risk, index) => (
                      <li key={index} className="text-sm text-red-600 flex items-start">
                        <span className="mr-2 text-red-500">•</span>
                        <span>{risk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              {/* Health Tips */}
              <div>
                <h4 className="font-semibold text-gray-700 mb-3">💡 Personalized Recommendations:</h4>
                <ul className="space-y-2 max-h-48 overflow-y-auto">
                  {user.bmiTips?.map((tip, index) => (
                    <li key={index} className="text-sm text-gray-600 flex items-start p-2 bg-gray-50 rounded-lg">
                      <span className="mr-2 text-indigo-500">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                <p className="text-xs text-yellow-800">
                  <strong>Disclaimer:</strong> BMI is a screening tool and doesn't diagnose body fatness or health. 
                  Consult healthcare professionals for personalized medical advice.
                </p>
              </div>
            </div>

            {/* Weight History */}
            <div className="bg-white rounded-2xl shadow-xl p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4">📈 Weight History</h3>
              {weightHistory.length > 0 ? (
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {weightHistory.slice(0, 15).map((record, index) => (
                    <div key={record._id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="flex-1">
                        <div className="font-semibold text-gray-800 text-lg">{record.weight} kg</div>
                        <div className="text-sm text-gray-600">BMI: {record.bmi}</div>
                        <div className="text-xs text-gray-500 mt-1">
                          {new Date(record.recordedAt).toLocaleDateString('en-US', { 
                            year: 'numeric', 
                            month: 'short', 
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      </div>
                      <div className="text-right ml-3">
                        <div className={`text-xs px-3 py-1 rounded-full border font-medium ${getBMIColor(record.bmiCategory)}`}>
                          {getBMIIcon(record.bmiCategory)} {record.bmiCategory}
                        </div>
                        {index > 0 && weightHistory[index-1] && (
                          <div className="text-xs mt-1">
                            {record.weight > weightHistory[index-1].weight ? (
                              <span className="text-red-500">↗ +{(record.weight - weightHistory[index-1].weight).toFixed(1)} kg</span>
                            ) : record.weight < weightHistory[index-1].weight ? (
                              <span className="text-green-500">↘ {(record.weight - weightHistory[index-1].weight).toFixed(1)} kg</span>
                            ) : (
                              <span className="text-gray-500">→ No change</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  
                  {weightHistory.length > 15 && (
                    <div className="text-center text-gray-500 text-sm py-2">
                      ... and {weightHistory.length - 15} more records
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4 opacity-30">📊</div>
                  <p className="text-gray-500">No weight history available</p>
                  <p className="text-gray-400 text-sm mt-1">Update your weight to start tracking</p>
                </div>
              )}
            </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
