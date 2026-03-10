
import React from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  LayoutDashboard, 
  Users, 
  BookOpen, 
  Calendar, 
  Settings, 
  LogOut,
  ShieldCheck,
  BarChart3,
  QrCode,
  Trophy,
  Database,
  Code2,
  GraduationCap,
  X,
  Video,
  Users2,
  Award,
  Map,
  Brain,
  Book,
  FileQuestion,
  Ghost,
  Smile
} from 'lucide-react';
import { User } from '../types';

interface SidebarProps {
  user: User;
  onLogout: () => void;
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ user, onLogout, isOpen, onClose }) => {
  const links = [
    { 
      to: user.role === 'FACULTY' ? '/dashboard' : user.role === 'STUDENT' ? '/portal' : '/admin', 
      label: 'Dashboard', 
      icon: LayoutDashboard 
    },
    ...(user.role === 'FACULTY' ? [
      { to: '/classes', label: 'My Classes', icon: BookOpen },
      { to: '/attendance', label: 'Attendance', icon: QrCode },
      { to: '/lecture-quiz', label: 'Lecture-to-Quiz', icon: FileQuestion },
      { to: '/sentiment', label: 'Sentiment', icon: Smile },
    ] : []),
    ...(user.role === 'STUDENT' ? [
      { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
      { to: '/my-grades', label: 'Grades', icon: BarChart3 },
      { to: '/study-area', label: 'Study Area', icon: BookOpen },
      { to: '/study-lounges', label: 'Study Lounges', icon: Video },
      { to: '/tutoring', label: 'Tutoring', icon: Users2 },
      { to: '/badges', label: 'Skill Badges', icon: Award },
      { to: '/study-quest', label: 'Study Quest', icon: Map },
      { to: '/note-synthesis', label: 'Note Synthesis', icon: Brain },
      { to: '/bookswap', label: 'BookSwap', icon: Book },
      { to: '/projects', label: 'Projects', icon: Code2 },
      { to: '/soft-skills', label: 'Soft Skills', icon: GraduationCap },
      { to: '/virtual-lab', label: 'Virtual Lab', icon: Code2 },
      { to: '/scan', label: 'Scan QR', icon: QrCode },
    ] : []),
    ...(user.role === 'PRINCIPAL' ? [
      { to: '/reports', label: 'College Reports', icon: BarChart3 },
      { to: '/students', label: 'Student Database', icon: GraduationCap },
      { to: '/faculty', label: 'Faculty Directory', icon: Users },
      { to: '/db-explorer', label: 'Database Explorer', icon: Database },
    ] : []),
    { to: '/task-breaker', label: 'Task Breaker', icon: Ghost },
    { to: '/calendar', label: 'Schedule', icon: Calendar },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[60] md:hidden"
          onClick={onClose}
        />
      )}

      <div className={`
        fixed md:sticky top-0 left-0 h-screen bg-slate-950 border-r border-white/5 z-[70] transition-transform duration-300 w-72
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        flex flex-col
      `}>
        <div className="p-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2.5 rounded-xl shadow-lg shadow-blue-500/20">
              <ShieldCheck size={26} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white leading-none">SENTINEL</h1>
              <span className="text-[10px] font-bold text-slate-500 tracking-[0.2em] uppercase">Protocol</span>
            </div>
          </div>
          <button onClick={onClose} className="md:hidden text-slate-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <nav className="flex-1 px-6 py-4 space-y-2 overflow-y-auto custom-scrollbar">
          {links.map((link) => (
            <motion.div
              key={link.to}
              whileHover={{ x: 8 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            >
              <NavLink
                to={link.to}
                onClick={onClose}
                className={({ isActive }) => `
                  group flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all duration-300
                  ${isActive 
                    ? 'bg-blue-600/10 text-blue-500 border border-blue-500/20 shadow-xl shadow-blue-500/5' 
                    : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'}
                  ${link.label === 'Grades' ? 'hover:backdrop-blur-md hover:bg-white/10' : ''}
                `}
              >
                <link.icon size={20} className="group-hover:scale-110 transition-transform" />
                <span className="font-semibold text-sm">{link.label}</span>
              </NavLink>
            </motion.div>
          ))}
        </nav>
        
        <div className="p-6">
          <button
            onClick={() => {
              onLogout();
              onClose();
            }}
            className="flex items-center gap-3 px-4 py-3.5 w-full rounded-2xl text-slate-500 hover:text-white hover:bg-red-500/10 hover:border-red-500/20 border border-transparent transition-all duration-300 group"
          >
            <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" />
            <span className="font-semibold text-sm">Sign Out</span>
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
