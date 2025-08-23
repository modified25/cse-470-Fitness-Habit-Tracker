import React, { useState, useEffect } from 'react';

const GreetingAnimation = ({ username, onComplete }) => {
  const [isVisible, setIsVisible] = useState(true);
  const [animationPhase, setAnimationPhase] = useState(0);

  const getDayOfWeek = () => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[new Date().getDay()];
  };

  const getTimeOfDay = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Morning';
    if (hour < 17) return 'Afternoon';
    return 'Evening';
  };

  useEffect(() => {
    // Animation sequence
    const timeouts = [
      setTimeout(() => setAnimationPhase(1), 300),  // Show greeting
      setTimeout(() => setAnimationPhase(2), 1000), // Show day
      setTimeout(() => setAnimationPhase(3), 1700), // Show sparkles
      setTimeout(() => setAnimationPhase(4), 2500), // Start fade out
      setTimeout(() => {
        setIsVisible(false);
        onComplete();
      }, 3200) // Complete animation
    ];

    return () => timeouts.forEach(timeout => clearTimeout(timeout));
  }, [onComplete]);

  if (!isVisible) return null;

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 transition-opacity duration-700 ${
      animationPhase === 4 ? 'opacity-0' : 'opacity-100'
    }`}>
      {/* Background particles */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(50)].map((_, i) => (
          <div
            key={i}
            className={`absolute w-1 h-1 bg-white rounded-full animate-pulse transition-opacity duration-1000 ${
              animationPhase >= 2 ? 'opacity-30' : 'opacity-0'
            }`}
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 2}s`
            }}
          />
        ))}
      </div>

      {/* Main content */}
      <div className="text-center z-10 px-8">
        {/* Greeting text */}
        <div className={`transform transition-all duration-1000 ease-out ${
          animationPhase >= 1 
            ? 'translate-y-0 opacity-100 scale-100' 
            : 'translate-y-8 opacity-0 scale-95'
        }`}>
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 bg-gradient-to-r from-pink-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
            Good {getTimeOfDay()},
          </h1>
          <h2 className="text-3xl md:text-5xl font-semibold text-white mb-6 animate-pulse">
            {username}! ✨
          </h2>
        </div>

        {/* Day display */}
        <div className={`transform transition-all duration-1000 ease-out delay-700 ${
          animationPhase >= 2 
            ? 'translate-y-0 opacity-100 scale-100' 
            : 'translate-y-8 opacity-0 scale-95'
        }`}>
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-8 py-4 border border-white/20">
            <p className="text-xl md:text-2xl text-white/90 font-medium">
              It's a beautiful {getDayOfWeek()}!
            </p>
            <p className="text-lg text-white/70 mt-2">
              Ready to crush your goals? 🎯
            </p>
          </div>
        </div>

        {/* Floating icons */}
        <div className={`absolute inset-0 pointer-events-none transition-opacity duration-1000 ${
          animationPhase >= 3 ? 'opacity-100' : 'opacity-0'
        }`}>
          {/* Water drop */}
          <div className="absolute top-1/4 left-1/4 animate-bounce" style={{ animationDelay: '0s' }}>
            <span className="text-4xl">💧</span>
          </div>
          
          {/* Steps icon */}
          <div className="absolute top-1/3 right-1/4 animate-bounce" style={{ animationDelay: '0.5s' }}>
            <span className="text-4xl">👟</span>
          </div>
          
          {/* Fire icon */}
          <div className="absolute bottom-1/4 left-1/3 animate-bounce" style={{ animationDelay: '1s' }}>
            <span className="text-4xl">🔥</span>
          </div>
          
          {/* Star icon */}
          <div className="absolute bottom-1/3 right-1/3 animate-bounce" style={{ animationDelay: '1.5s' }}>
            <span className="text-4xl">⭐</span>
          </div>
        </div>

        {/* Progress indicator */}
        <div className={`mt-8 transform transition-all duration-1000 ${
          animationPhase >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        }`}>
          <div className="w-32 h-1 bg-white/20 rounded-full mx-auto overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-pink-400 to-purple-400 rounded-full transition-transform duration-2000 ease-out"
              style={{ 
                transform: animationPhase >= 2 ? 'translateX(0%)' : 'translateX(-100%)',
                transitionDelay: '0.5s'
              }}
            />
          </div>
          <p className="text-white/60 text-sm mt-2 font-medium">
            Loading your dashboard...
          </p>
        </div>
      </div>

      {/* Sparkle effects */}
      {animationPhase >= 3 && (
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute text-yellow-300 animate-ping"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                fontSize: `${Math.random() * 0.5 + 0.5}rem`,
                animationDelay: `${Math.random() * 2}s`,
                animationDuration: `${Math.random() * 1 + 1}s`
              }}
            >
              ✨
            </div>
          ))}
        </div>
      )}

      {/* Glow effect */}
      <div className="absolute inset-0 bg-gradient-to-t from-transparent via-purple-500/5 to-transparent pointer-events-none" />
    </div>
  );
};

export default GreetingAnimation;
