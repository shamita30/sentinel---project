
import React, { useState, useEffect } from 'react';
import { QrCode, RefreshCw, Users, CheckCircle2, AlertCircle, Play, Square, UserPlus, Search, Loader2 } from 'lucide-react';
import RollingQR from '../components/RollingQR';

const AttendanceManager: React.FC = () => {
  const [isLive, setIsLive] = useState(false);
  const [activeTab, setActiveTab] = useState<'QR' | 'MANUAL'>('QR');
  const [courses, setCourses] = useState<any[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [liveCheckins, setLiveCheckins] = useState<{ name: string, time: string, status: string }[]>([]);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await fetch('/api/courses');
        if (res.ok) {
          const data = await res.json();
          setCourses(data);
          if (data.length > 0) setSelectedCourse(data[0]);
        }
      } catch (err) {
        console.error('Failed to fetch courses', err);
      }
    };
    fetchCourses();
  }, []);

  useEffect(() => {
    if (selectedCourse && activeTab === 'MANUAL') {
      const fetchStudents = async () => {
        setLoading(true);
        try {
          const res = await fetch(`/api/courses/${selectedCourse.id}/students`);
          if (res.ok) setStudents(await res.json());
        } catch (err) {
          console.error('Failed to fetch students', err);
        } finally {
          setLoading(false);
        }
      };
      fetchStudents();
    }
  }, [selectedCourse, activeTab]);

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
            setLiveCheckins(prev => [message.data, ...prev].slice(0, 50));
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
    if (isLive && selectedCourse) {
      const broadcastInterval = setInterval(() => {
        const raw = `${selectedCourse.id}|${Math.floor(Date.now() / 10000)}`;
        const sessionPayload = {
          courseId: selectedCourse.id,
          courseName: selectedCourse.name,
          startTime: Date.now(),
          token: btoa(unescape(encodeURIComponent(raw)))
        };
        localStorage.setItem('sentinel_live_qr_broadcast', JSON.stringify(sessionPayload));
      }, 1000);
      return () => {
        clearInterval(broadcastInterval);
        localStorage.removeItem('sentinel_live_qr_broadcast');
      };
    }
  }, [isLive, selectedCourse]);

  const handleManualMark = async (studentId: string) => {
    setMarkingId(studentId);
    try {
      const res = await fetch('/api/attendance/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId,
          courseId: selectedCourse.id
        })
      });
      if (res.ok) {
        const student = students.find(s => s.id === studentId);
        setLiveCheckins(prev => [{
          name: student.name,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: 'MANUAL'
        }, ...prev]);
      }
    } catch (err) {
      console.error('Failed to mark attendance', err);
    } finally {
      setMarkingId(null);
    }
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-12 stagger-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight mb-2 uppercase">Attendance Manager</h1>
          <p className="text-slate-500 font-medium">Generate rolling QR codes or mark attendance manually.</p>
        </div>
        <div className="flex items-center gap-4 w-full md:w-auto">
          <select 
            value={selectedCourse?.id || ''}
            onChange={(e) => setSelectedCourse(courses.find(c => c.id === e.target.value))}
            className="flex-1 md:flex-none bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-blue-500 transition-all appearance-none"
          >
            {courses.map(c => (
              <option key={c.id} value={c.id} className="bg-slate-900">{c.name}</option>
            ))}
          </select>
          <button 
            onClick={() => {
              if (isLive) setLiveCheckins([]);
              setIsLive(!isLive);
            }}
            className={`flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-black transition-all shadow-2xl ${
              isLive 
                ? 'bg-red-500 text-white shadow-red-500/20 hover:bg-red-600' 
                : 'bg-blue-600 text-white shadow-blue-500/20 hover:bg-blue-700'
            }`}
          >
            {isLive ? <Square size={20} /> : <Play size={20} />}
            <span className="uppercase text-xs tracking-widest">{isLive ? 'Stop' : 'Start'}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-white/5 rounded-2xl w-fit border border-white/5">
        <button
          onClick={() => setActiveTab('QR')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
            activeTab === 'QR' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'
          }`}
        >
          <QrCode size={16} />
          QR Sequence
        </button>
        <button
          onClick={() => setActiveTab('MANUAL')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
            activeTab === 'MANUAL' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'
          }`}
        >
          <UserPlus size={16} />
          Manual Entry
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-8">
          {activeTab === 'QR' ? (
            <div className="glass p-12 rounded-[3rem] border border-white/10 flex flex-col items-center justify-center min-h-[500px] relative overflow-hidden">
              {!isLive ? (
                <div className="text-center space-y-6">
                  <div className="w-24 h-24 bg-white/5 rounded-[2.5rem] flex items-center justify-center mx-auto border border-white/10">
                    <QrCode size={48} className="text-slate-600" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-white mb-2">Ready to Broadcast</h3>
                    <p className="text-slate-500 max-w-xs mx-auto">Select a course and start the session to generate the rolling QR sequence.</p>
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-md">
                  <div className="flex justify-center mb-8">
                    <div className="flex items-center gap-3 bg-red-500/10 text-red-500 px-4 py-2 rounded-full border border-red-500/20">
                      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                      <span className="text-[10px] font-black uppercase tracking-widest">Live Authentication</span>
                    </div>
                  </div>
                  <RollingQR courseId={selectedCourse?.id || 'CS101'} sessionId="SESS-2026-X" />
                </div>
              )}
            </div>
          ) : (
            <div className="glass p-8 rounded-[3rem] border border-white/10 min-h-[500px] flex flex-col">
               <div className="relative mb-8">
                 <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                 <input 
                   type="text"
                   placeholder="Search students by name or ID..."
                   value={searchQuery}
                   onChange={e => setSearchQuery(e.target.value)}
                   className="w-full bg-white/5 border border-white/10 rounded-[2rem] pl-14 pr-6 py-5 text-white focus:outline-none focus:border-blue-500 transition-all"
                 />
               </div>

               <div className="flex-1 overflow-y-auto max-h-[400px] pr-2 custom-scrollbar space-y-3">
                 {loading ? (
                   <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-4">
                     <Loader2 className="animate-spin" size={32} />
                     <p className="font-black uppercase tracking-widest text-[10px]">Loading Student List...</p>
                   </div>
                 ) : filteredStudents.length > 0 ? (
                   filteredStudents.map(student => (
                     <div key={student.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-white/10 transition-all">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center font-black text-slate-400 border border-white/5">
                            {student.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-white">{student.name}</p>
                            <p className="text-xs text-slate-500 font-medium">{student.id}</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleManualMark(student.id)}
                          disabled={markingId === student.id}
                          className={`px-6 py-2 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all ${
                            markingId === student.id 
                              ? 'bg-slate-700 text-slate-500' 
                              : 'bg-emerald-600/10 text-emerald-500 border border-emerald-500/20 hover:bg-emerald-600 hover:text-white'
                          }`}
                        >
                          {markingId === student.id ? 'Marking...' : 'Mark Present'}
                        </button>
                     </div>
                   ))
                 ) : (
                   <div className="text-center py-20 text-slate-600">
                     <Users size={48} className="mx-auto mb-4 opacity-20" />
                     <p className="font-bold">No students found.</p>
                   </div>
                 )}
               </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-8">
          <div className="glass p-8 rounded-[2.5rem] border border-white/10">
            <h3 className="text-xl font-bold text-white mb-8 flex items-center gap-3">
              <Users size={20} className="text-blue-500" />
              Live Check-ins
            </h3>
            
            <div className="space-y-4 flex-1 overflow-y-auto max-h-[400px] pr-2 custom-scrollbar">
              {liveCheckins.length > 0 ? (
                liveCheckins.map((check, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 animate-in slide-in-from-right duration-500">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-600/10 rounded-xl flex items-center justify-center font-black text-blue-500 text-sm">
                        {check.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{check.name}</p>
                        <p className="text-[10px] text-slate-500 font-medium">{check.time}</p>
                      </div>
                    </div>
                    <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${
                      check.status === 'ON_TIME' ? 'bg-emerald-500/10 text-emerald-500' : 
                      check.status === 'MANUAL' ? 'bg-blue-500/10 text-blue-500' :
                      'bg-amber-500/10 text-amber-500'
                    }`}>
                      {check.status.replace('_', ' ')}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <p className="text-slate-600 text-sm font-bold">{isLive ? 'Waiting for check-ins...' : 'No active session'}</p>
                </div>
              )}
            </div>
          </div>

          <div className="glass p-8 rounded-[2.5rem] border border-white/10 bg-gradient-to-br from-blue-600/10 to-transparent">
            <h3 className="text-xl font-bold text-white mb-2">Session Stats</h3>
            <p className="text-slate-500 text-sm mb-8">Real-time engagement metrics.</p>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="p-6 bg-white/5 rounded-[2rem] border border-white/5">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Present</p>
                <p className="text-3xl font-black text-white">{liveCheckins.length}</p>
              </div>
              <div className="p-6 bg-white/5 rounded-[2rem] border border-white/5">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Absent</p>
                <p className="text-3xl font-black text-white">{isLive ? Math.max(0, 40 - liveCheckins.length) : '0'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendanceManager;
