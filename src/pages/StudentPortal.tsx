
import React, { useState, useEffect, useRef } from 'react';
import { User, AttendanceRecord, Badge } from '../types';
import { Html5Qrcode } from 'html5-qrcode';
import { 
  Scan, 
  MapPin, 
  CheckCircle2, 
  AlertTriangle,
  X,
  Camera,
  WifiOff,
  CloudLightning,
  Trophy,
  Flame,
  Zap,
  Info,
  TrendingUp,
  Activity,
  Loader2,
  Code2,
  Check,
  MessageSquare,
  BrainCircuit,
  BookOpen,
  Send,
  HelpCircle,
  BarChart3,
  Calendar,
  Plus,
  Shield
} from 'lucide-react';

import VirtualLab from '../components/VirtualLab';
import Chat from '../components/Chat';
import CampusXP from '../components/CampusXP';

import { generateTranscript } from '../services/pdfService';
import { GoogleGenAI } from "@google/genai";
import { 
  Radar, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  ResponsiveContainer 
} from 'recharts';

const StudentPortal: React.FC<{ user: User }> = ({ user }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [scanResult, setScanResult] = useState<'SUCCESS' | 'OFFLINE_SAVED' | 'ERROR' | 'NO_SESSION' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [location, setLocation] = useState<GeolocationPosition | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [activeCourseId, setActiveCourseId] = useState('');

  const [activeTab, setActiveTab] = useState<'DASHBOARD' | 'ACADEMICS' | 'AI_TUTOR' | 'LAB' | 'COMMUNITY'>('DASHBOARD');
  const [doubt, setDoubt] = useState('');
  const [chatHistory, setChatHistory] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [isAsking, setIsAsking] = useState(false);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [attendanceHistory, setAttendanceHistory] = useState<any[]>([]);
  const [points, setPoints] = useState(0);
  const [streak, setStreak] = useState(0);
  const [assessments, setAssessments] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [credits, setCredits] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [showGrades, setShowGrades] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const skillData = [
    { subject: 'Coding', A: 85, fullMark: 100 },
    { subject: 'Logic', A: 90, fullMark: 100 },
    { subject: 'Theory', A: 70, fullMark: 100 },
    { subject: 'Labs', A: 95, fullMark: 100 },
    { subject: 'Soft Skills', A: 80, fullMark: 100 },
    { subject: 'Ethics', A: 85, fullMark: 100 },
  ];

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory]);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const res = await fetch(`/api/admin/users/STUDENT`);
        if (res.ok) {
          const students = await res.json();
          const currentUser = students.find((s: any) => s.id === user.id);
          if (currentUser) {
            setPoints(currentUser.points);
            setStreak(currentUser.streak);
          }
          setLeaderboard(students.sort((a: any, b: any) => b.points - a.points).slice(0, 10));
        }
      } catch (err) {
        console.error('Failed to fetch user data:', err);
      }
    };

    const fetchAssessments = async () => {
      try {
        const res = await fetch('/api/student/assessments');
        if (res.ok) setAssessments(await res.json());
      } catch (err) {
        console.error(err);
      }
    };

    const fetchQuizzes = async () => {
      try {
        const res = await fetch('/api/student/quizzes');
        if (res.ok) setQuizzes(await res.json());
      } catch (err) {
        console.error(err);
      }
    };

    const fetchMaterials = async () => {
      try {
        const res = await fetch('/api/student/materials');
        if (res.ok) setMaterials(await res.json());
      } catch (err) {
        console.error(err);
      }
    };

    const fetchGrades = async () => {
      try {
        const res = await fetch(`/api/student/grades/${user.id}`);
        if (res.ok) setGrades(await res.json());
      } catch (err) {
        console.error(err);
      }
    };

    const fetchCredits = async () => {
      try {
        const res = await fetch(`/api/student/credits/${user.id}`);
        if (res.ok) setCredits(await res.json());
      } catch (err) {
        console.error(err);
      }
    };

    const fetchHistory = async () => {
      try {
        const res = await fetch(`/api/student/history/${user.id}`);
        if (res.ok) setHistory(await res.json());
      } catch (err) {
        console.error(err);
      }
    };

    fetchUserData();
    fetchAssessments();
    fetchQuizzes();
    fetchMaterials();
    fetchGrades();
    fetchCredits();
    fetchHistory();
  }, [user.id]);

  const handleAskAI = async () => {
    if (!doubt.trim()) return;
    const userMessage = doubt;
    setDoubt('');
    setChatHistory(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsAsking(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          ...chatHistory.map(c => ({ role: c.role, parts: [{ text: c.text }] })),
          { role: 'user', parts: [{ text: userMessage }] }
        ],
        config: {
          systemInstruction: `You are Sentinel AI, a friendly and supportive academic tutor for students at GSRMVEC. 
          The student's name is ${user.name} and they are in the ${user.departmentName} department.
          Talk like a friend, be encouraging, and help with academic doubts. 
          Use emojis occasionally to keep it friendly. 
          Keep responses concise but helpful. 
          If you don't know something, suggest they ask their professor or check the library.`
        }
      });
      
      const text = response.text;
      if (text) {
        setChatHistory(prev => [...prev, { role: 'model', text }]);
      }
    } catch (err) {
      console.error(err);
      setChatHistory(prev => [...prev, { role: 'model', text: "Sorry, I'm having a bit of a brain fog right now. Can we try again?" }]);
    } finally {
      setIsAsking(false);
    }
  };

  const handleDownloadTranscript = () => {
    const mockGrades = [
      { code: 'CS101', name: 'Intro to CS', marks: 85 },
      { code: 'CS102', name: 'Data Structures', marks: 78 },
      { code: 'EE201', name: 'Digital Electronics', marks: 92 },
      { code: 'MATH301', name: 'Calculus', marks: 65 },
    ];
    generateTranscript(user, mockGrades);
  };

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (window.location.hash.includes('/scan')) {
      setIsScanning(true);
    }
  }, []);

  useEffect(() => {
    if (isScanning && !isProcessing) {
      const html5QrCode = new Html5Qrcode("reader");
      html5QrCodeRef.current = html5QrCode;
      
      const config = { fps: 10, qrbox: { width: 250, height: 250 } };
      
      html5QrCode.start(
        { facingMode: "environment" }, 
        config, 
        onScanSuccess, 
        onScanFailure
      ).catch(err => {
        console.error("Camera start error:", err);
        setScanResult('ERROR');
        setIsScanning(false);
      });
    }

    return () => {
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        html5QrCodeRef.current.stop().catch(err => console.error("Stop error:", err));
      }
    };
  }, [isScanning]);

  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackEmoji, setFeedbackEmoji] = useState('');
  const [feedbackComment, setFeedbackComment] = useState('');

  const submitFeedback = async () => {
    try {
      await fetch('/api/attendance/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: user.id,
          courseId: activeCourseId,
          emoji: feedbackEmoji,
          comment: feedbackComment
        })
      });
      setShowFeedback(false);
      setFeedbackEmoji('');
      setFeedbackComment('');
    } catch (err) {
      console.error(err);
    }
  };

  const onScanSuccess = async (decodedText: string) => {
    if (isProcessing) return;
    setIsProcessing(true);
    
    if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
      await html5QrCodeRef.current.stop();
    }

    try {
      const response = await fetch('/api/attendance/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: user.id,
          courseId: 'CS101', 
          lat: location?.coords.latitude,
          lng: location?.coords.longitude,
          token: decodedText
        })
      });

      if (response.ok) {
        const data = await response.json();
        setActiveCourseId(data.courseId || 'CS101');
        setScanResult('SUCCESS');
        setErrorMessage(null);
        setPoints(data.user.points);
        setStreak(data.user.streak);
        localStorage.setItem('sentinel_user', JSON.stringify(data.user));
        
        // Auto-close after 3 seconds and show feedback
        setTimeout(() => {
          setScanResult(null);
          setIsScanning(false);
          setIsProcessing(false);
          setShowFeedback(true);
        }, 3000);
      } else {
        const errorData = await response.json();
        console.error('Scan failed:', errorData.error, errorData.details);
        setScanResult('ERROR');
        setErrorMessage(errorData.details || errorData.error || 'Validation failed');
        setIsProcessing(false);
        
        // Don't close immediately, let user see error and then re-enable scanning
        setTimeout(() => {
          setScanResult(null);
          setErrorMessage(null);
          // Re-start scanning automatically if it was an error
          if (isScanning) {
             const html5QrCode = new Html5Qrcode("reader");
             html5QrCodeRef.current = html5QrCode;
             html5QrCode.start(
               { facingMode: "environment" }, 
               { fps: 10, qrbox: { width: 250, height: 250 } }, 
               onScanSuccess, 
               onScanFailure
             ).catch(err => console.error("Camera restart error:", err));
          }
        }, 5000); // Give more time to read the error
      }
    } catch (err) {
      console.error('Scan error:', err);
      setScanResult('ERROR');
      setErrorMessage('Network or server error');
      setIsProcessing(false);
      setTimeout(() => {
        setScanResult(null);
        setErrorMessage(null);
      }, 3000);
    }
  };

  const onScanFailure = (error: any) => {};

  const handleStartScan = () => {
    setIsScanning(true);
    setScanResult(null);
    navigator.geolocation.getCurrentPosition((pos) => setLocation(pos));
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-10 stagger-in pb-12">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tight mb-2 uppercase">Student Portal</h1>
          <p className="text-slate-500 font-medium">Welcome back, <span className="text-blue-500">{user.name}</span></p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={handleStartScan}
            className="group relative flex items-center justify-center gap-3 bg-blue-600 text-white px-8 py-4 rounded-2xl font-black shadow-2xl shadow-blue-500/20 hover:bg-blue-700 transition-all"
          >
            <Scan size={20} className="group-hover:scale-110 transition-transform" />
            <span className="tracking-tight uppercase text-xs">Mark Attendance</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex overflow-x-auto pb-2 custom-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
        <div className="flex gap-2 p-1 bg-white/5 rounded-2xl w-fit border border-white/5 shrink-0">
          {[
            { id: 'DASHBOARD', label: 'Dashboard', icon: Activity },
            { id: 'ACADEMICS', label: 'Academics', icon: BookOpen },
            { id: 'AI_TUTOR', label: 'AI Tutor', icon: BrainCircuit },
            { id: 'LAB', label: 'Virtual Lab', icon: Code2 },
            { id: 'COMMUNITY', label: 'Community', icon: MessageSquare }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                activeTab === tab.id 
                  ? 'bg-blue-600 text-white shadow-lg' 
                  : 'text-slate-500 hover:text-white hover:bg-white/5'
              }`}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'DASHBOARD' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:auto-rows-auto">
          <div className="md:col-span-8 glass p-6 md:p-8 rounded-[2.5rem] bento-card flex flex-col justify-between min-h-[220px]">
             <div className="flex justify-between items-start">
                <div>
                   <h3 className="text-xl font-bold text-white mb-1">Academic Standing</h3>
                   <p className="text-slate-500 text-sm font-medium">Consistent performance in {user.departmentName || 'Engineering'}</p>
                </div>
                <div className="flex items-center gap-2">
                   <button 
                     onClick={() => window.location.href = '/calendar'}
                     className="p-2 glass-light rounded-xl text-slate-400 hover:text-white transition-all"
                     title="Add Event"
                   >
                     <Plus size={20} />
                   </button>
                   <div className="flex items-center gap-2 bg-orange-500/10 text-orange-500 px-4 py-2 rounded-2xl border border-orange-500/20">
                      <Flame size={20} className="animate-pulse" />
                      <span className="font-black text-lg">{streak} Days</span>
                   </div>
                </div>
             </div>
             
             <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mt-6 sm:mt-0">
                <div className="space-y-4 flex-1 max-w-md w-full">
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase tracking-widest">
                      <span>Attendance Goal</span>
                      <span className="text-blue-500">92% / 95%</span>
                   </div>
                   <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                      <div className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-full" style={{width: '92%'}}></div>
                   </div>
                </div>
                <div className="sm:pl-12 text-left sm:text-right">
                   <p className="text-sm font-bold text-slate-400">Term Average</p>
                   <p className="text-4xl font-black text-white">A-</p>
                </div>
             </div>
          </div>

          <div 
            onClick={() => setShowGrades(true)}
            className="md:col-span-4 glass p-6 md:p-8 rounded-[2.5rem] bento-card flex flex-col justify-between min-h-[220px] cursor-pointer hover:border-blue-500/50 transition-all group"
          >
             <div className="flex justify-between items-start">
                <p className="text-sm font-black text-slate-500 uppercase tracking-widest">Current CGPA</p>
                <TrendingUp className="text-emerald-500 group-hover:scale-110 transition-transform" size={20} />
             </div>
             <div>
                <p className="text-5xl font-black text-white mb-1">8.42</p>
                <p className="text-xs font-bold text-emerald-500">Click to view detailed grades</p>
             </div>
          </div>

          <div className="md:col-span-4">
             <CampusXP xp={streak} level={Math.floor(streak / 1000) + 1} points={points} />
          </div>

          <div className="md:col-span-4 glass p-6 md:p-8 rounded-[2.5rem] bento-card space-y-6 flex flex-col min-h-[220px]">
             <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-white">Skill Radar</h3>
                <Code2 className="text-blue-500" size={20} />
             </div>
             <div className="flex-1 w-full h-full min-h-[140px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="65%" data={skillData}>
                    <PolarGrid stroke="rgba(255,255,255,0.1)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 9, fontWeight: 'bold' }} />
                    <Radar
                      name="Skills"
                      dataKey="A"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.4}
                    />
                  </RadarChart>
                </ResponsiveContainer>
             </div>
          </div>

          <div className="md:col-span-8 glass p-6 md:p-8 rounded-[2.5rem] bento-card overflow-hidden min-h-[220px] flex flex-col">
             <div className="flex justify-between items-center mb-8">
                <h3 className="text-lg font-bold text-white">Recent Activity & Credits</h3>
                <button 
                  onClick={() => setShowHistory(true)}
                  className="text-[10px] font-black text-blue-500 uppercase tracking-widest hover:underline"
                >
                  View Full History
                </button>
             </div>
             <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar pr-2">
                {credits.slice(0, 5).map((credit) => (
                  <div key={credit.id} className="flex items-center justify-between p-3 bg-white/5 rounded-2xl border border-white/5">
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-500">
                        <Zap size={14} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{credit.activity_name}</p>
                        <p className="text-[10px] text-slate-500">{new Date(credit.earned_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <span className="text-xs font-black text-blue-500">+{credit.points} XP</span>
                  </div>
                ))}
                {credits.length === 0 && (
                  <div className="text-center py-4">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">No credits earned yet</p>
                  </div>
                )}
             </div>
          </div>
        </div>
      )}

      {activeTab === 'ACADEMICS' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="glass p-8 rounded-[2.5rem] border border-white/10 shadow-2xl">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-xl font-bold text-white uppercase tracking-tight">Academic Profile</h3>
                <button 
                  onClick={handleDownloadTranscript}
                  className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border border-white/10 transition-all"
                >
                  <CloudLightning size={16} className="text-blue-500" />
                  Download Transcript
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="p-6 bg-white/5 rounded-2xl border border-white/5 text-center">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Total Attendance</p>
                  <p className="text-3xl font-black text-white">88%</p>
                  <p className="text-[10px] text-emerald-500 font-bold mt-1">+2% from last month</p>
                </div>
                <div className="p-6 bg-white/5 rounded-2xl border border-white/5 text-center">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Average Marks</p>
                  <p className="text-3xl font-black text-white">76/100</p>
                  <p className="text-[10px] text-blue-500 font-bold mt-1">Top 15% of class</p>
                </div>
                <div className="p-6 bg-white/5 rounded-2xl border border-white/5 text-center">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Quizzes Taken</p>
                  <p className="text-3xl font-black text-white">14</p>
                  <p className="text-[10px] text-slate-500 font-bold mt-1">4 pending this week</p>
                </div>
              </div>
            </div>

            <div className="glass p-8 rounded-[2.5rem] border border-white/10 shadow-2xl">
              <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-tight">Study Materials</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {materials.map(m => (
                  <div key={m.id} className="p-4 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-all flex items-center gap-4 group">
                    <div className="w-10 h-10 bg-blue-600/20 rounded-xl flex items-center justify-center text-blue-500 group-hover:bg-blue-600 group-hover:text-white transition-all">
                      <BookOpen size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-bold text-sm truncate">{m.title}</h4>
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{m.course_id}</p>
                    </div>
                  </div>
                ))}
                {materials.length === 0 && (
                  <p className="text-slate-500 text-sm italic col-span-2 text-center py-4">No materials uploaded yet.</p>
                )}
              </div>
            </div>

            <div className="glass p-8 rounded-[2.5rem] border border-white/10 shadow-2xl">
              <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-tight">Interactive Quizzes</h3>
              <div className="space-y-4">
                {quizzes.map(q => (
                  <div key={q.id} className="flex items-center justify-between p-6 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-all group">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-600/20 rounded-xl flex items-center justify-center text-blue-500">
                        <HelpCircle size={24} />
                      </div>
                      <div>
                        <h4 className="text-white font-bold">{q.title}</h4>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{q.course_id}</p>
                      </div>
                    </div>
                    <button className="px-6 py-3 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-all">
                      Start Quiz
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="glass p-8 rounded-[2.5rem] border border-white/10 shadow-2xl">
              <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-tight">Attendance Record</h3>
              <div className="space-y-4">
                {[
                  { date: '2024-05-20', status: 'PRESENT', course: 'CS101' },
                  { date: '2024-05-19', status: 'PRESENT', course: 'CS102' },
                  { date: '2024-05-18', status: 'ABSENT', course: 'CS101' },
                  { date: '2024-05-17', status: 'PRESENT', course: 'EE201' },
                ].map((rec, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5">
                    <div>
                      <p className="text-xs font-bold text-white">{new Date(rec.date).toLocaleDateString()}</p>
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{rec.course}</p>
                    </div>
                    <span className={`text-[10px] font-black uppercase tracking-widest ${rec.status === 'PRESENT' ? 'text-emerald-500' : 'text-red-500'}`}>
                      {rec.status}
                    </span>
                  </div>
                ))}
              </div>
              <button 
                onClick={() => setShowHistory(true)}
                className="w-full mt-6 py-4 bg-white/5 border border-white/10 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all"
              >
                View Full History
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'AI_TUTOR' && (
        <div className="max-w-4xl mx-auto space-y-8 h-[70vh] flex flex-col">
          <div className="glass flex-1 rounded-[3rem] border border-white/10 shadow-2xl bg-gradient-to-br from-blue-600/5 to-transparent flex flex-col overflow-hidden">
            <div className="p-8 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                  <BrainCircuit className="text-white" size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-black text-white uppercase tracking-tight">Sentinel AI</h2>
                  <p className="text-slate-500 font-bold text-[10px] uppercase tracking-widest">Powered by Gemini</p>
                </div>
              </div>
              <button 
                onClick={() => setChatHistory([])}
                className="text-slate-500 hover:text-white transition-colors"
                title="Clear Chat"
              >
                <X size={20} />
              </button>
            </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
                {chatHistory.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-40">
                    <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center">
                      <MessageSquare size={48} className="text-blue-500" />
                    </div>
                    <div className="max-w-xs">
                      <p className="text-lg font-bold text-white mb-2">Hey friend! I'm Sentinel AI.</p>
                      <p className="text-sm font-medium">Ask me anything about your studies or just say hi. I'm here to help!</p>
                    </div>
                  </div>
                ) : (
                  chatHistory.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] p-6 rounded-[2rem] font-medium leading-relaxed ${
                        msg.role === 'user' 
                          ? 'bg-blue-600 text-white rounded-tr-none' 
                          : 'bg-white/5 text-slate-200 border border-white/10 rounded-tl-none shadow-inner'
                      }`}>
                        {msg.text}
                      </div>
                    </div>
                  ))
                )}
                {isAsking && (
                  <div className="flex justify-start">
                    <div className="bg-white/5 p-6 rounded-[2rem] rounded-tl-none border border-white/10">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                        <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

            <div className="p-8 border-t border-white/10">
              <div className="relative">
                <input 
                  type="text"
                  value={doubt}
                  onChange={e => setDoubt(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && handleAskAI()}
                  placeholder="Type your question here..."
                  className="w-full bg-slate-950 border border-white/10 rounded-2xl px-8 py-5 text-white focus:outline-none focus:border-blue-500 transition-all font-medium pr-16"
                />
                <button 
                  onClick={handleAskAI}
                  disabled={isAsking || !doubt.trim()}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500 hover:text-blue-400 disabled:opacity-50 transition-colors"
                >
                  <Send size={24} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'LAB' && <VirtualLab user={user} />}
      
      {activeTab === 'COMMUNITY' && (
        <div className="max-w-4xl mx-auto h-[70vh]">
          <Chat currentUser={user} type="CLASS" targetId={user.class_id} title={`${user.class_name || 'Class'} Chat`} />
        </div>
      )}

      {isScanning && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/90 backdrop-blur-3xl animate-in fade-in duration-500">
          <div className="max-w-md w-full p-6 text-center">
            <div className="mb-12">
               <div className="w-20 h-20 bg-blue-600 rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-blue-500/50">
                  {isProcessing ? (
                    <Loader2 size={32} className="text-white animate-spin" />
                  ) : (
                    <Camera size={32} className="text-white animate-pulse" />
                  )}
               </div>
               <h3 className="text-3xl font-black text-white tracking-tight mb-2 uppercase">
                 {isProcessing ? 'Validating Token' : 'Scanner Ready'}
               </h3>
               <p className="text-slate-400 font-medium">
                 {isProcessing ? 'Decrypting sequence broadcast...' : 'Align with the instructor\'s Rolling QR display'}
               </p>
            </div>

            <div className="relative aspect-square w-full bg-white/5 rounded-[3rem] border border-white/10 overflow-hidden mb-12 flex items-center justify-center group">
               <div id="reader" className="w-full h-full"></div>
               {scanResult === 'SUCCESS' ? (
                 <div className="absolute inset-0 z-10 bg-emerald-500 flex flex-col items-center justify-center animate-in fade-in zoom-in duration-500">
                    <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mb-6 shadow-2xl">
                       <Check size={48} className="text-emerald-500" />
                    </div>
                    <h2 className="text-3xl font-black text-white uppercase tracking-tight">Attendance Marked</h2>
                    <p className="text-emerald-100 font-medium mt-2">Session CS101 Validated</p>
                 </div>
               ) : !isProcessing && (
                 <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-48 h-48 border-2 border-blue-500/30 rounded-[2rem] flex items-center justify-center">
                       <Scan size={64} className="text-blue-500/50" />
                    </div>
                 </div>
               )}
               <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-transparent via-blue-500 to-transparent shadow-[0_0_20px_#2563eb] animate-[scan_2s_ease-in-out_infinite]"></div>
            </div>

            <div className="space-y-4">
               {scanResult !== 'SUCCESS' && (
                 <button 
                  onClick={() => setIsScanning(false)}
                  className="w-full py-5 rounded-[2rem] font-black bg-white text-slate-950 hover:bg-red-600 hover:text-white transition-all shadow-2xl active:scale-95"
                 >
                   Cancel Authentication
                 </button>
               )}
            </div>
          </div>
        </div>
      )}

      {scanResult && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[300] animate-in slide-in-from-bottom-10 duration-500" onClick={() => setScanResult(null)}>
           <div className={`p-6 rounded-[2rem] shadow-2xl backdrop-blur-3xl border flex items-center gap-6 min-w-[320px] ${
             scanResult === 'SUCCESS' ? 'bg-emerald-500/20 border-emerald-500/30 text-white' : 
             scanResult === 'NO_SESSION' ? 'bg-red-500/20 border-red-500/30 text-white' :
             scanResult === 'ERROR' ? 'bg-amber-500/20 border-amber-500/30 text-white' :
             'bg-slate-900 border-white/10 text-white'
           }`}>
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl ${
                scanResult === 'SUCCESS' ? 'bg-emerald-500 text-white' : 
                scanResult === 'NO_SESSION' ? 'bg-red-500 text-white' :
                scanResult === 'ERROR' ? 'bg-amber-500 text-white' :
                'bg-blue-600 text-white'
              }`}>
                {scanResult === 'SUCCESS' ? <CheckCircle2 size={24} /> : 
                 scanResult === 'NO_SESSION' ? <X size={24} /> :
                 scanResult === 'ERROR' ? <AlertTriangle size={24} /> :
                 <CloudLightning size={24} />}
              </div>
              <div>
                <p className="font-black text-sm uppercase tracking-wider">
                  {scanResult === 'SUCCESS' ? 'Attendance Marked' : 
                   scanResult === 'NO_SESSION' ? 'Beacon Missing' :
                   scanResult === 'ERROR' ? (errorMessage || 'Token Expired') :
                   'Stored Offline'}
                </p>
                <p className="text-xs font-medium text-slate-400">
                  {scanResult === 'SUCCESS' ? `Session ${activeCourseId} Validated` : 
                   scanResult === 'NO_SESSION' ? 'Instructor scan hub is not active' :
                   scanResult === 'ERROR' ? (errorMessage ? 'Please try scanning again' : 'Please re-scan the latest QR code') :
                   'Safe encryption locked'}
                </p>
              </div>
              <button className="ml-auto text-slate-400 hover:text-white">
                 <X size={18} />
              </button>
           </div>
        </div>
      )}

      {showHistory && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-50 flex items-center justify-center p-6">
          <div className="glass p-8 rounded-[2.5rem] border border-white/10 shadow-2xl w-full max-w-2xl">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-black text-white uppercase tracking-tight">Full Attendance History</h3>
              <button onClick={() => setShowHistory(false)} className="p-2 text-slate-500 hover:text-white transition-all">
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
              {history.length > 0 ? history.map((rec, i) => (
                <div key={i} className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-white">{new Date(rec.timestamp).toLocaleDateString()}</p>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{rec.course_id || 'General'}</p>
                  </div>
                  <span className={`text-[10px] font-black uppercase tracking-widest ${rec.status === 'PRESENT' ? 'text-emerald-500' : 'text-red-500'}`}>
                    {rec.status}
                  </span>
                </div>
              )) : (
                <div className="text-center py-12">
                  <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">No records found for this semester</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showFeedback && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-[400] flex items-center justify-center p-6">
          <div className="glass p-8 rounded-[2.5rem] border border-white/10 shadow-2xl w-full max-w-md text-center">
            <h3 className="text-2xl font-black text-white uppercase tracking-tight mb-2">Session Feedback</h3>
            <p className="text-slate-500 text-sm mb-8">How was your session for {activeCourseId}?</p>
            
            <div className="flex justify-center gap-4 mb-8">
              {['Fire', 'Like', 'Hmm', 'Sleep', 'Mindblown'].map(emoji => (
                <button 
                  key={emoji}
                  onClick={() => setFeedbackEmoji(emoji)}
                  className={`text-3xl p-4 rounded-2xl transition-all ${feedbackEmoji === emoji ? 'bg-blue-600 scale-110' : 'bg-white/5 hover:bg-white/10'}`}
                >
                  {emoji}
                </button>
              ))}
            </div>

            <textarea 
              value={feedbackComment}
              onChange={e => setFeedbackComment(e.target.value)}
              placeholder="Any specific comments? (Optional)"
              className="w-full bg-slate-950 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-blue-500 transition-all mb-6 h-24"
            />

            <div className="flex gap-4">
              <button 
                onClick={() => setShowFeedback(false)}
                className="flex-1 py-4 rounded-xl font-black uppercase tracking-widest text-xs text-slate-500 hover:text-white transition-all"
              >
                Skip
              </button>
              <button 
                onClick={submitFeedback}
                disabled={!feedbackEmoji}
                className="flex-1 py-4 bg-blue-600 text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-blue-500/20 hover:bg-blue-700 disabled:opacity-50 transition-all"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes scan {
          0% { top: 10%; opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { top: 90%; opacity: 0; }
        }
      `}</style>
      {showGrades && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-50 flex items-center justify-center p-6">
          <div className="glass p-8 rounded-[2.5rem] border border-white/10 shadow-2xl w-full max-w-2xl">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-black text-white uppercase tracking-tight">Academic Grades</h3>
              <button onClick={() => setShowGrades(false)} className="p-2 text-slate-500 hover:text-white transition-all">
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
              {grades.map((grade) => (
                <div key={grade.id} className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-white">{grade.course_name}</p>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{grade.course_code}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-black text-blue-500">{grade.grade}%</p>
                    <p className="text-[10px] font-bold text-slate-500 italic">{grade.remarks}</p>
                  </div>
                </div>
              ))}
              {grades.length === 0 && (
                <div className="text-center py-12">
                  <BookOpen className="mx-auto text-slate-700 mb-4" size={48} />
                  <p className="text-slate-500 font-bold">No grades recorded yet.</p>
                </div>
              )}
            </div>
            <button 
              onClick={handleDownloadTranscript}
              className="w-full mt-8 bg-blue-600 text-white py-4 rounded-2xl font-black uppercase tracking-widest shadow-2xl shadow-blue-500/20 hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
            >
              <CloudLightning size={18} />
              Download Full Transcript
            </button>
          </div>
        </div>
      )}

      {showHistory && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-50 flex items-center justify-center p-6">
          <div className="glass p-8 rounded-[2.5rem] border border-white/10 shadow-2xl w-full max-w-2xl">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-black text-white uppercase tracking-tight">Activity History</h3>
              <button onClick={() => setShowHistory(false)} className="p-2 text-slate-500 hover:text-white transition-all">
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
              {history.map((item, idx) => (
                <div key={idx} className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      item.type === 'ATTENDANCE' ? 'bg-emerald-500/10 text-emerald-500' :
                      item.type === 'LAB' ? 'bg-blue-500/10 text-blue-500' :
                      'bg-amber-500/10 text-amber-500'
                    }`}>
                      {item.type === 'ATTENDANCE' ? <CheckCircle2 size={20} /> :
                       item.type === 'LAB' ? <Code2 size={20} /> :
                       <Zap size={20} />}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{item.activity}</p>
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{item.type}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-white">{new Date(item.date).toLocaleDateString()}</p>
                    {item.points && <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest">+{item.points} XP</p>}
                  </div>
                </div>
              ))}
              {history.length === 0 && (
                <div className="text-center py-12">
                  <Activity className="mx-auto text-slate-700 mb-4" size={48} />
                  <p className="text-slate-500 font-bold">No activity history found.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentPortal;
