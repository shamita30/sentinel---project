
import React, { useState, useEffect } from 'react';
import { User, Course } from '../types';
import RollingQR from '../components/RollingQR';
import Chat from '../components/Chat';
import { 
  Play, 
  Users, 
  FileSpreadsheet, 
  CheckCircle2, 
  Clock,
  ArrowRight,
  Plus,
  TrendingUp,
  MoreVertical,
  Activity,
  Square,
  BookOpen,
  ClipboardList,
  Upload,
  X,
  MessageSquare,
  BrainCircuit,
  LayoutDashboard
} from 'lucide-react';
import { BarChart, Bar, ResponsiveContainer, XAxis, Tooltip, Cell } from 'recharts';

const FacultyDashboard: React.FC<{ user: User }> = ({ user }) => {
  const [stats, setStats] = useState({ totalStudents: 0, averageAttendance: 0, activeSessions: 0 });
  const [liveEvents, setLiveEvents] = useState<{ name: string, time: string }[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [assessments, setAssessments] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isAddingAssessment, setIsAddingAssessment] = useState(false);
  const [newMaterial, setNewMaterial] = useState({ title: '', content: '' });
  const [newAssessment, setNewAssessment] = useState({ 
    title: '', 
    courseId: '', 
    dueDate: new Date().toISOString().split('T')[0] 
  });

  const [activeTab, setActiveTab] = useState<'DASHBOARD' | 'ACADEMICS' | 'COMMUNITY' | 'CLASSES'>('DASHBOARD');
  const [myClasses, setMyClasses] = useState<any[]>([]);
  const [isAddingClass, setIsAddingClass] = useState(false);
  const [newClass, setNewClass] = useState({ name: '', departmentId: '' });
  const [departments, setDepartments] = useState<any[]>([]);
  const [selectedClassForAttendance, setSelectedClassForAttendance] = useState<any>(null);
  const [classStudents, setClassStudents] = useState<any[]>([]);

  useEffect(() => {
    fetchMaterials();
    fetchAssessments();
    fetchCourses();
    fetchMyClasses();
    fetchDepartments();
  }, [user.id]);

  const fetchDepartments = async () => {
    const res = await fetch('/api/departments');
    if (res.ok) setDepartments(await res.json());
  };

  const fetchMyClasses = async () => {
    try {
      const res = await fetch(`/api/faculty/classes/${user.id}`);
      if (res.ok) setMyClasses(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddClassRequest = async () => {
    if (!newClass.name || !newClass.departmentId) return;
    try {
      const res = await fetch('/api/faculty/classes/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ facultyId: user.id, ...newClass })
      });
      if (res.ok) {
        setIsAddingClass(false);
        setNewClass({ name: '', departmentId: '' });
        fetchMyClasses();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchClassStudents = async (classId: string) => {
    try {
      const res = await fetch(`/api/admin/users/STUDENT`);
      if (res.ok) {
        const all = await res.json();
        setClassStudents(all.filter((s: any) => s.class_id === classId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAttendance = async (studentId: string, status: 'PRESENT' | 'ABSENT' | 'ON_DUTY') => {
    try {
      const res = await fetch('/api/attendance/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId,
          courseId: courses[0]?.id, // Defaulting to first course for now
          status,
          date: new Date().toISOString()
        })
      });
      if (res.ok) {
        // Update local state to reflect change
        setClassStudents(prev => prev.map(s => s.id === studentId ? { ...s, attendanceStatus: status } : s));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleBulkMarkAttendance = async (status: 'PRESENT' | 'ABSENT') => {
    if (!selectedClassForAttendance || classStudents.length === 0) return;
    try {
      const studentIds = classStudents.map(s => s.id);
      const res = await fetch('/api/attendance/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentIds,
          courseId: courses[0]?.id,
          status,
          date: new Date().toISOString()
        })
      });
      if (res.ok) {
        setClassStudents(prev => prev.map(s => ({ ...s, attendanceStatus: status })));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCourses = async () => {
    try {
      const res = await fetch('/api/courses');
      if (res.ok) {
        const data = await res.json();
        setCourses(data);
        if (data.length > 0) setNewAssessment(prev => ({ ...prev, courseId: data[0].id }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMaterials = async () => {
    try {
      const res = await fetch(`/api/faculty/materials/${user.id}`);
      if (res.ok) setMaterials(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAssessments = async () => {
    try {
      const res = await fetch('/api/student/assessments');
      if (res.ok) {
        const data = await res.json();
        // Filter for this faculty's assessments if needed, or show all relevant
        setAssessments(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUploadMaterial = async () => {
    if (!newMaterial.title) return;
    try {
      const res = await fetch('/api/faculty/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          facultyId: user.id, 
          title: newMaterial.title, 
          content: newMaterial.content || 'Attached Document' 
        })
      });
      if (res.ok) {
        setNewMaterial({ title: '', content: '' });
        setIsUploading(false);
        fetchMaterials();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddAssessment = async () => {
    if (!newAssessment.title || !newAssessment.dueDate || !newAssessment.courseId) return;
    try {
      const res = await fetch('/api/faculty/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ facultyId: user.id, ...newAssessment })
      });
      if (res.ok) {
        setNewAssessment({ 
          title: '', 
          courseId: courses[0]?.id || '', 
          dueDate: new Date().toISOString().split('T')[0] 
        });
        setIsAddingAssessment(false);
        fetchAssessments();
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    let ws: WebSocket;
    let reconnectTimer: NodeJS.Timeout;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${protocol}//${window.location.host}`);

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'IDENTIFY', role: 'FACULTY' }));
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          if (message.type === 'ATTENDANCE_MARKED') {
            setLiveEvents(prev => [message.data, ...prev].slice(0, 5));
            setStats(prev => ({
              ...prev,
              totalStudents: prev.totalStudents + 1
            }));
          }
        } catch (e) {
          console.error('WS message error:', e);
        }
      };

      ws.onclose = () => {
        reconnectTimer = setTimeout(connect, 3000);
      };

      ws.onerror = (err) => {
        console.error('WS error:', err);
        ws.close();
      };
    };

    connect();

    return () => {
      if (ws) ws.close();
      clearTimeout(reconnectTimer);
    };
  }, []);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch(`/api/faculty/stats/${user.id}`);
        if (response.ok) {
          const data = await response.json();
          setStats(data);
        }
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      }
    };
    fetchStats();
  }, [user.id]);

  const gradeDist = [
    { grade: 'A', count: 12 },
    { grade: 'B', count: 18 },
    { grade: 'C', count: 15 },
    { grade: 'D', count: 5 },
    { grade: 'F', count: 2 },
  ];

  const tabs = [
    { id: 'DASHBOARD', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'CLASSES', label: 'My Classes', icon: Users },
    { id: 'ACADEMICS', label: 'Academics', icon: BookOpen },
    { id: 'COMMUNITY', label: 'Community', icon: MessageSquare },
  ];

  return (
    <div className="max-w-[1600px] mx-auto space-y-10 pb-12 stagger-in">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight mb-2 uppercase">Academic Intelligence</h1>
          <div className="flex flex-wrap items-center gap-3">
            <span className="px-3 py-1 bg-blue-600/10 text-blue-500 rounded-full text-xs font-bold border border-blue-500/20">Term Autumn 2024</span>
            <p className="text-slate-500 font-medium text-sm md:text-base">Strategic overview of academic performance metrics.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
            <button 
             onClick={() => window.location.href = '/lecture-quiz'}
             className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-3 rounded-2xl font-bold shadow-2xl shadow-purple-500/20 hover:scale-105 transition-all text-sm"
            >
              <BrainCircuit size={18} />
              <span>AI Lecture Quiz</span>
            </button>
            <button 
             onClick={() => setIsAddingClass(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 glass-light text-white px-6 py-3 rounded-2xl font-bold hover:bg-white/10 transition-all text-sm"
           >
             <Plus size={18} />
             <span>Add Class</span>
           </button>
           <button 
            onClick={() => setIsUploading(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 glass-light text-white px-6 py-3 rounded-2xl font-bold hover:bg-white/10 transition-all text-sm"
           >
             <Upload size={18} />
             <span>Upload Material</span>
           </button>
           <button 
            onClick={() => setIsAddingAssessment(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-2xl font-bold shadow-2xl shadow-blue-500/20 hover:bg-blue-700 transition-all text-sm"
           >
             <Plus size={18} />
             <span>New Assessment</span>
           </button>
        </div>
      </div>

      <div className="flex items-center gap-2 p-1 bg-white/5 rounded-2xl border border-white/10 w-fit overflow-x-auto custom-scrollbar no-scrollbar">
        {tabs.map(tab => (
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

      {activeTab === 'CLASSES' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-6">
            <div className="glass p-8 rounded-[2.5rem] border border-white/10">
              <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-tight">Assigned Classes</h3>
              <div className="space-y-4">
                {myClasses.map(cls => (
                  <div 
                    key={cls.id} 
                    onClick={() => {
                      setSelectedClassForAttendance(cls);
                      fetchClassStudents(cls.id);
                    }}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer group ${
                      selectedClassForAttendance?.id === cls.id ? 'bg-blue-600 border-blue-500 shadow-lg shadow-blue-500/20' : 'bg-white/5 border-white/5 hover:border-blue-500/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Users className={selectedClassForAttendance?.id === cls.id ? 'text-white' : 'text-blue-500'} size={18} />
                        <span className="text-sm font-bold text-white">{cls.name}</span>
                      </div>
                      <span className={`text-[10px] font-black px-2 py-1 rounded-lg uppercase tracking-widest ${
                        cls.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-orange-500/20 text-orange-500'
                      }`}>
                        {cls.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-8">
            {selectedClassForAttendance ? (
              <div className="glass p-8 rounded-[2.5rem] border border-white/10">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-black text-white uppercase tracking-tight">
                    Attendance: {selectedClassForAttendance.name}
                  </h3>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => handleBulkMarkAttendance('PRESENT')}
                      className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-emerald-700 transition-all"
                    >
                      <CheckCircle2 size={16} />
                      Mark All Present
                    </button>
                    <button className="flex items-center gap-2 bg-white/5 border border-white/10 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-white/10 transition-all">
                      <FileSpreadsheet size={16} />
                      Export CSV
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {classStudents.map(student => (
                    <div key={student.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-all">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center font-black text-slate-400">
                          {student.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white">{student.name}</p>
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{student.username}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleMarkAttendance(student.id, 'PRESENT')}
                          className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                            student.attendanceStatus === 'PRESENT' ? 'bg-emerald-500 text-white shadow-lg' : 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                          }`}
                        >
                          Present
                        </button>
                        <button 
                          onClick={() => handleMarkAttendance(student.id, 'ABSENT')}
                          className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                            student.attendanceStatus === 'ABSENT' ? 'bg-rose-500 text-white shadow-lg' : 'bg-rose-500/10 text-rose-500 hover:bg-rose-500/20'
                          }`}
                        >
                          Absent
                        </button>
                        <button 
                          onClick={() => handleMarkAttendance(student.id, 'ON_DUTY')}
                          className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                            student.attendanceStatus === 'ON_DUTY' ? 'bg-blue-500 text-white shadow-lg' : 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20'
                          }`}
                        >
                          On Duty
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="glass p-12 rounded-[2.5rem] border border-white/10 flex flex-col items-center justify-center text-center h-full min-h-[400px]">
                <Users className="text-slate-800 mb-6" size={80} />
                <h3 className="text-xl font-black text-white mb-2 uppercase tracking-tight">Select a Class</h3>
                <p className="text-slate-500 font-bold text-sm max-w-xs">Choose a class to manage attendance and students.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'DASHBOARD' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:auto-rows-[240px]">
          <div className="lg:col-span-8 glass p-6 md:p-8 rounded-[2.5rem] bento-card relative overflow-hidden group min-h-[240px]">
             <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform hidden sm:block">
               <Activity size={120} className="text-blue-500" />
             </div>
             <div className="relative z-10 flex flex-col h-full">
               <div className="flex justify-between items-start mb-auto">
                  <div>
                     <h3 className="text-xl font-bold text-white mb-1">Global Attendance Trend</h3>
                     <p className="text-slate-500 text-sm font-medium flex items-center gap-2">
                       <TrendingUp size={14} className="text-emerald-500" />
                       +4.2% increase from last week
                     </p>
                  </div>
                  <button className="p-2 glass-light rounded-xl text-slate-400 hover:text-white transition-all">
                     <MoreVertical size={20} />
                  </button>
               </div>
               
               <div className="flex flex-col sm:flex-row sm:items-end justify-between mt-8 gap-6">
                 <div className="space-y-1">
                   <p className="text-4xl font-black text-white">88.4%</p>
                   <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Aggregate Daily Score</p>
                 </div>
                 <div className="flex gap-1.5 h-16 items-end">
                    {[40, 60, 45, 80, 55, 90, 75, 85].map((h, i) => (
                      <div key={i} style={{height: `${h}%`}} className="w-4 sm:w-6 bg-blue-500/20 rounded-t-lg group-hover:bg-blue-500 transition-all delay-[100ms] duration-500"></div>
                    ))}
                 </div>
               </div>
             </div>
          </div>

          <div className="lg:col-span-4 glass p-6 md:p-8 rounded-[2.5rem] bento-card flex flex-col justify-between min-h-[240px]">
             <h3 className="text-xl font-bold text-white mb-4">Grade Distribution</h3>
             <div className="h-32 w-full">
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={gradeDist}>
                   <Tooltip cursor={false} content={({payload}) => payload?.[0] ? <div className="glass p-2 text-xs font-bold text-white border-white/10">{payload[0].value} Students</div> : null} />
                   <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                     {gradeDist.map((entry, index) => (
                       <Cell key={`cell-${index}`} fill={index < 2 ? '#2563eb' : index === 2 ? '#3b82f6' : '#1e293b'} />
                     ))}
                   </Bar>
                 </BarChart>
               </ResponsiveContainer>
             </div>
             <div className="flex justify-between mt-4">
                {gradeDist.map(g => (
                  <span key={g.grade} className="text-[10px] font-black text-slate-500">{g.grade}</span>
                ))}
             </div>
          </div>

          <div className="lg:col-span-4 glass p-6 md:p-8 rounded-[2.5rem] bento-card flex flex-col min-h-[240px]">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-white">Live Activity</h3>
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
             </div>
             <div className="space-y-4 flex-1 overflow-y-auto max-h-[160px] pr-2 custom-scrollbar">
                {liveEvents.length > 0 ? (
                  liveEvents.map((event, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0 animate-in slide-in-from-bottom-2">
                       <div className="min-w-0 flex-1 mr-4">
                          <p className="text-sm font-bold text-white truncate">{event.name}</p>
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest">Checked In</p>
                       </div>
                       <span className="text-[10px] font-black text-blue-500 shrink-0">{event.time}</span>
                    </div>
                  ))
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-2">
                     <Activity size={24} className="opacity-20" />
                     <p className="text-xs font-bold">No recent activity</p>
                  </div>
                )}
             </div>
          </div>

          <div className="lg:col-span-8 glass p-6 md:p-8 rounded-[2.5rem] bento-card flex flex-col justify-center items-center text-center relative overflow-hidden min-h-[240px]">
             <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 to-transparent"></div>
             <div className="relative z-10 w-full">
                <h3 className="text-2xl font-black text-white mb-4 uppercase tracking-tight">Departmental Overview</h3>
                <p className="text-slate-500 max-w-lg mx-auto mb-8 text-sm md:text-base">
                  Your current performance metrics are within the top 10% of the department. Keep up the consistent engagement with students.
                </p>
                <div className="flex flex-col sm:flex-row gap-6 sm:gap-8 justify-center items-center">
                   <div>
                      <p className="text-3xl font-black text-white">{stats.totalStudents}</p>
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Total Students</p>
                   </div>
                   <div className="hidden sm:block w-px h-12 bg-white/5"></div>
                   <div>
                      <p className="text-3xl font-black text-blue-500">{stats.averageAttendance}%</p>
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Avg Attendance</p>
                   </div>
                </div>
             </div>
          </div>
        </div>
      )}

      {activeTab === 'ACADEMICS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="glass p-6 md:p-8 rounded-[2.5rem] bento-card flex flex-col min-h-[400px]">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-white">Assessments</h3>
                <ClipboardList className="text-blue-500" size={20} />
             </div>
             <div className="space-y-4 flex-1 overflow-y-auto custom-scrollbar pr-2">
                {assessments.length > 0 ? (
                  assessments.map((a, i) => (
                    <div key={a.id} className="flex items-center justify-between py-4 border-b border-white/5 last:border-0">
                       <div className="min-w-0 flex-1 mr-4">
                          <p className="text-sm font-bold text-white truncate">{a.title}</p>
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest">Due: {new Date(a.due_date).toLocaleDateString()}</p>
                       </div>
                       <span className="text-[10px] font-black text-blue-500 bg-blue-500/10 px-2 py-1 rounded-lg shrink-0">{a.course_id}</span>
                    </div>
                  ))
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-2">
                     <ClipboardList size={24} className="opacity-20" />
                     <p className="text-xs font-bold">No assessments published</p>
                  </div>
                )}
             </div>
          </div>

          <div className="glass p-6 md:p-8 rounded-[2.5rem] bento-card flex flex-col min-h-[400px]">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-white">Study Materials</h3>
                <BookOpen className="text-blue-500" size={20} />
             </div>
             <div className="space-y-4 flex-1 overflow-y-auto custom-scrollbar pr-2">
                {materials.length > 0 ? (
                  materials.map((m, i) => (
                    <div key={m.id} className="flex items-center justify-between py-4 border-b border-white/5 last:border-0">
                       <div className="min-w-0 flex-1 mr-4">
                          <p className="text-sm font-bold text-white truncate">{m.title}</p>
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest">{new Date(m.uploaded_at).toLocaleDateString()}</p>
                       </div>
                       <button className="text-blue-500 hover:text-blue-400 shrink-0">
                          <ArrowRight size={14} />
                       </button>
                    </div>
                  ))
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-2">
                     <BookOpen size={24} className="opacity-20" />
                     <p className="text-xs font-bold">No materials uploaded</p>
                  </div>
                )}
             </div>
          </div>
        </div>
      )}

      {activeTab === 'COMMUNITY' && (
        <div className="max-w-4xl mx-auto h-[70vh]">
          <Chat currentUser={user} type="GLOBAL" title="Faculty & Staff Lounge" />
        </div>
      )}
      {/* Modals */}
      {isAddingClass && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md">
          <div className="glass w-full max-w-md rounded-[2.5rem] border border-white/10 p-8 shadow-2xl">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-black text-white uppercase tracking-tight">Request New Class</h3>
              <button onClick={() => setIsAddingClass(false)} className="text-slate-400 hover:text-white"><X size={24} /></button>
            </div>
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Class Name</label>
                <input 
                  type="text" 
                  value={newClass.name}
                  onChange={(e) => setNewClass({...newClass, name: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  placeholder="E.g., CSE-A 2024"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Department</label>
                <select 
                  value={newClass.departmentId}
                  onChange={(e) => setNewClass({...newClass, departmentId: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 appearance-none"
                >
                  <option value="" className="bg-slate-900">Select Department</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id} className="bg-slate-900">{d.name}</option>
                  ))}
                </select>
              </div>
              <p className="text-[10px] text-slate-500 font-medium italic">
                * Note: Your request will be sent to the administrator for verification and arrangement.
              </p>
              <button 
                onClick={handleAddClassRequest}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-black uppercase tracking-widest transition-all"
              >
                Send Request
              </button>
            </div>
          </div>
        </div>
      )}

      {isUploading && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md">
          <div className="glass w-full max-w-md rounded-[2.5rem] border border-white/10 p-8 shadow-2xl">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-black text-white uppercase tracking-tight">Upload Material</h3>
              <button onClick={() => setIsUploading(false)} className="text-slate-400 hover:text-white"><X size={24} /></button>
            </div>
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Title</label>
                <input 
                  type="text" 
                  value={newMaterial.title}
                  onChange={(e) => setNewMaterial({...newMaterial, title: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  placeholder="E.g., Quantum Mechanics Lecture 1"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Attachment (PDF/Doc)</label>
                <div className="relative group">
                  <input 
                    type="file" 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setNewMaterial({...newMaterial, content: `File: ${file.name}`});
                    }}
                  />
                  <div className="w-full bg-white/5 border border-dashed border-white/20 rounded-2xl px-4 py-8 text-center group-hover:border-blue-500/50 transition-all">
                    <Upload className="mx-auto text-slate-500 mb-2" size={24} />
                    <p className="text-xs text-slate-400 font-medium">
                      {newMaterial.content.startsWith('File:') ? newMaterial.content : 'Click or drag to upload document'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Additional Notes (Optional)</label>
                <textarea 
                  value={newMaterial.content.startsWith('File:') ? '' : newMaterial.content}
                  onChange={(e) => setNewMaterial({...newMaterial, content: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 h-24"
                  placeholder="Paste content or link here..."
                />
              </div>
              <button 
                onClick={handleUploadMaterial}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-black uppercase tracking-widest transition-all"
              >
                Upload to Campus Cloud
              </button>
            </div>
          </div>
        </div>
      )}

      {isAddingAssessment && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md">
          <div className="glass w-full max-w-md rounded-[2.5rem] border border-white/10 p-8 shadow-2xl">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-black text-white uppercase tracking-tight">New Assessment</h3>
              <button onClick={() => setIsAddingAssessment(false)} className="text-slate-400 hover:text-white"><X size={24} /></button>
            </div>
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Course</label>
                <select 
                  value={newAssessment.courseId}
                  onChange={(e) => setNewAssessment({...newAssessment, courseId: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 appearance-none"
                >
                  {courses.map(c => (
                    <option key={c.id} value={c.id} className="bg-slate-900">{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Assessment Title</label>
                <input 
                  type="text" 
                  value={newAssessment.title}
                  onChange={(e) => setNewAssessment({...newAssessment, title: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  placeholder="E.g., Mid-term Quiz"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Due Date</label>
                <input 
                  type="date" 
                  value={newAssessment.dueDate}
                  onChange={(e) => setNewAssessment({...newAssessment, dueDate: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <button 
                onClick={handleAddAssessment}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-black uppercase tracking-widest transition-all"
              >
                Publish Assessment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacultyDashboard;
