
import React, { useState, useEffect } from 'react';
import { Bell, Search, User as UserIcon, Menu, X, Info, AlertTriangle, CheckCircle2, Moon, Sun, Type, Eye } from 'lucide-react';
import { User } from '../types';

interface HeaderProps { 
  user: User; 
  onMenuClick: () => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  isDyslexicFont: boolean;
  toggleDyslexicFont: () => void;
  isHighContrast: boolean;
  toggleHighContrast: () => void;
}

const Header: React.FC<HeaderProps> = ({ 
  user, 
  onMenuClick, 
  isDarkMode, 
  toggleDarkMode,
  isDyslexicFont,
  toggleDyslexicFont,
  isHighContrast,
  toggleHighContrast
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await fetch(`/api/notifications/${user.id}`);
        if (res.ok) setNotifications(await res.json());
      } catch (err) {
        console.error(err);
      }
    };
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user.id]);

  const markAsRead = async (id: string) => {
    try {
      await fetch(`/api/notifications/read/${id}`, { method: 'POST' });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: 1 } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <header className={`h-20 border-b border-white/5 ${isDarkMode ? 'bg-slate-950/50' : 'bg-white/50'} backdrop-blur-xl px-4 md:px-8 flex items-center justify-between sticky top-0 z-40`}>
      <div className="flex items-center gap-4 flex-1">
        <button 
          onClick={onMenuClick}
          className="md:hidden p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-all"
        >
          <Menu size={24} />
        </button>

        <div className="hidden sm:flex items-center max-w-xl flex-1">
          <div className="relative w-full group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="Search campus records..." 
              className={`w-full pl-12 pr-4 py-2.5 ${isDarkMode ? 'bg-white/5' : 'bg-slate-100'} border border-white/5 rounded-2xl text-sm font-medium focus:bg-white/10 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all outline-none ${isDarkMode ? 'text-white' : 'text-slate-900'} placeholder-slate-500`}
            />
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-4 md:gap-6">
        {/* Accessibility Toggles */}
        <div className="hidden lg:flex items-center gap-2 bg-white/5 p-1 rounded-2xl border border-white/5">
          <button 
            onClick={toggleDarkMode}
            title="Toggle Dark Mode"
            className={`p-2 rounded-xl transition-all ${isDarkMode ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-white/10'}`}
          >
            {isDarkMode ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button 
            onClick={toggleDyslexicFont}
            title="Toggle Dyslexic Font"
            className={`p-2 rounded-xl transition-all ${isDyslexicFont ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:bg-white/10'}`}
          >
            <Type size={16} />
          </button>
          <button 
            onClick={toggleHighContrast}
            title="Toggle High Contrast"
            className={`p-2 rounded-xl transition-all ${isHighContrast ? 'bg-amber-600 text-white' : 'text-slate-400 hover:bg-white/10'}`}
          >
            <Eye size={16} />
          </button>
        </div>

        <div className="relative">
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-2xl transition-all"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-blue-500 rounded-full border-2 border-slate-950"></span>
            )}
          </button>

          {showNotifications && (
            <div className={`absolute right-0 mt-4 w-80 glass p-4 rounded-3xl border border-white/10 shadow-2xl z-50 ${isDarkMode ? '' : 'bg-white text-slate-900'}`}>
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-black uppercase tracking-widest">Notifications</h4>
                <button onClick={() => setShowNotifications(false)} className="text-slate-500 hover:text-white">
                  <X size={14} />
                </button>
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto custom-scrollbar pr-2">
                {notifications.length > 0 ? notifications.map(n => (
                  <div 
                    key={n.id} 
                    onClick={() => markAsRead(n.id)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer ${n.is_read ? 'bg-white/5 border-transparent opacity-60' : 'bg-blue-600/10 border-blue-500/20'}`}
                  >
                    <div className="flex gap-3">
                      <div className={`p-2 rounded-xl ${n.type === 'ALERT' ? 'bg-red-500/20 text-red-500' : n.type === 'SUCCESS' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-blue-500/20 text-blue-500'}`}>
                        {n.type === 'ALERT' ? <AlertTriangle size={14} /> : n.type === 'SUCCESS' ? <CheckCircle2 size={14} /> : <Info size={14} />}
                      </div>
                      <div>
                        <p className={`text-xs font-bold mb-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{n.title}</p>
                        <p className="text-[10px] text-slate-400 leading-relaxed">{n.message}</p>
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-8">
                    <Bell className="mx-auto text-slate-700 mb-2" size={24} />
                    <p className="text-[10px] font-bold text-slate-500">No new notifications</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        
        <div className="h-8 w-px bg-white/5"></div>
        
        <div className="flex items-center gap-4 group cursor-pointer p-1 rounded-2xl hover:bg-white/5 transition-all">
          <div className="hidden md:block text-right">
            <p className={`text-sm font-bold leading-none mb-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{user.name}</p>
            <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest">{user.role}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-500 shadow-lg shadow-blue-500/10">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-full h-full rounded-xl object-cover" />
            ) : (
              <UserIcon size={20} />
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
