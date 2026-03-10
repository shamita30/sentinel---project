
import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import FacultyDashboard from './pages/FacultyDashboard';
import StudentPortal from './pages/StudentPortal';
import Leaderboard from './pages/Leaderboard';
import AttendanceManager from './pages/AttendanceManager';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import { User } from './types';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isDyslexicFont, setIsDyslexicFont] = useState(false);
  const [isHighContrast, setIsHighContrast] = useState(false);

  // Persistence check (Mock)
  useEffect(() => {
    console.log('App mounted, checking persistence...');
    try {
      const saved = localStorage.getItem('sentinel_user');
      if (saved) {
        setUser(JSON.parse(saved));
      }
      const darkMode = localStorage.getItem('sentinel_dark_mode');
      if (darkMode !== null) setIsDarkMode(darkMode === 'true');
      
      const dyslexic = localStorage.getItem('sentinel_dyslexic');
      if (dyslexic !== null) setIsDyslexicFont(dyslexic === 'true');

      const highContrast = localStorage.getItem('sentinel_high_contrast');
      if (highContrast !== null) setIsHighContrast(highContrast === 'true');
    } catch (e) {
      console.error('Failed to restore settings:', e);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('sentinel_dark_mode', isDarkMode.toString());
    localStorage.setItem('sentinel_dyslexic', isDyslexicFont.toString());
    localStorage.setItem('sentinel_high_contrast', isHighContrast.toString());
  }, [isDarkMode, isDyslexicFont, isHighContrast]);

  const handleLogin = (newUser: User) => {
    setUser(newUser);
    localStorage.setItem('sentinel_user', JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('sentinel_user');
  };

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);
  const toggleDyslexicFont = () => setIsDyslexicFont(!isDyslexicFont);
  const toggleHighContrast = () => setIsHighContrast(!isHighContrast);

  return (
    <Router>
      <div className={`flex min-h-screen transition-colors duration-300 ${
        isDarkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'
      } ${isDyslexicFont ? 'font-dyslexic' : 'font-sans'} ${isHighContrast ? 'high-contrast' : ''}`}>
        {user && (
          <Sidebar 
            user={user} 
            onLogout={handleLogout} 
            isOpen={isSidebarOpen} 
            onClose={() => setIsSidebarOpen(false)} 
          />
        )}
        
        <div className="flex-1 flex flex-col min-w-0">
          {user && (
            <Header 
              user={user} 
              onMenuClick={() => setIsSidebarOpen(true)} 
              isDarkMode={isDarkMode}
              toggleDarkMode={toggleDarkMode}
              isDyslexicFont={isDyslexicFont}
              toggleDyslexicFont={toggleDyslexicFont}
              isHighContrast={isHighContrast}
              toggleHighContrast={toggleHighContrast}
            />
          )}
          
          <main className="flex-1 p-4 md:p-8 overflow-y-auto">
            <Routes>
              {!user ? (
                <>
                  <Route path="/login" element={<Login onLogin={handleLogin} />} />
                  <Route path="*" element={<Navigate to="/login" replace />} />
                </>
              ) : (
                <>
                  {/* Common Routes */}

                  {/* Faculty Routes */}
                  {user.role === 'FACULTY' && (
                    <>
                      <Route path="/dashboard" element={<FacultyDashboard user={user} />} />
                      <Route path="/attendance" element={<AttendanceManager />} />
                    </>
                  )}

                  {/* Student Routes */}
                  {user.role === 'STUDENT' && (
                    <>
                      <Route path="/portal" element={<StudentPortal user={user} />} />
                      <Route path="/leaderboard" element={<Leaderboard user={user} />} />
                      <Route path="/scan" element={<StudentPortal user={user} />} />
                    </>
                  )}

                  {/* Staff Routes */}
                  {user.role === 'STAFF' && (
                    <>
                      <Route path="/staff-dashboard" element={<div className="p-8 text-center text-xl">Staff Dashboard (Coming Soon)</div>} />
                    </>
                  )}

                  {/* Principal Routes */}
                  {user.role === 'PRINCIPAL' && (
                    <>
                      <Route path="/admin" element={<div className="p-8 text-center text-xl">Principal Dashboard (Coming Soon)</div>} />
                    </>
                  )}
                  
                  {/* Default redirects based on role */}
                  <Route 
                    path="*" 
                    element={
                      user.role === 'FACULTY' ? <Navigate to="/dashboard" /> :
                      user.role === 'STUDENT' ? <Navigate to="/portal" /> :
                      user.role === 'STAFF' ? <Navigate to="/staff-dashboard" /> :
                      <Navigate to="/admin" />
                    } 
                  />
                </>
              )}
            </Routes>
          </main>
        </div>
      </div>
    </Router>
  );
};

export default App;
