import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Code2, 
  Play, 
  Send, 
  History, 
  Brain, 
  MessageSquare, 
  CheckCircle2, 
  Terminal,
  ChevronRight,
  Loader2,
  Sparkles,
  X,
  User as UserIcon
} from 'lucide-react';
import { User } from '../types';

interface LabSubmission {
  id: string;
  language: string;
  code: string;
  grade: number;
  feedback: string;
  submitted_at: string;
}

import { GoogleGenAI } from "@google/genai";

const VirtualLab: React.FC<{ user: User }> = ({ user }) => {
  const [code, setCode] = useState('// Write your code here...\nconsole.log("Hello Sentinel!");');
  const [language, setLanguage] = useState('javascript');
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [history, setHistory] = useState<LabSubmission[]>([]);
  const [activeTab, setActiveTab] = useState<'EDITOR' | 'HISTORY' | 'TUTOR'>('EDITOR');
  const [tutorQuery, setTutorQuery] = useState('');
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [isTutorLoading, setIsTutorLoading] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<LabSubmission | null>(null);
  const [isDoubtsOpen, setIsDoubtsOpen] = useState(false);
  const wsRef = React.useRef<WebSocket | null>(null);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);
    wsRef.current = ws;
    return () => ws.close();
  }, []);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await fetch(`/api/lab/history/${user.id}`);
      if (res.ok) setHistory(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const handleRun = () => {
    setIsRunning(true);
    setOutput('Compiling...\n');
    setTimeout(() => {
      setOutput(prev => prev + '> Execution successful.\n> Output: Hello Sentinel!\n> Memory: 12MB\n> Time: 4ms');
      setIsRunning(false);
    }, 1000);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/lab/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: user.id, language, code })
      });
      if (res.ok) {
        await fetchHistory();
        setActiveTab('HISTORY');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTutorQuery = async () => {
    if (!tutorQuery.trim()) return;
    
    const newUserMessage = { role: 'user' as const, text: tutorQuery };
    setChatHistory(prev => [...prev, newUserMessage]);
    
    // Send to WebSocket for faculty to see
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'DOUBT',
        data: {
          studentName: user.name,
          text: tutorQuery,
          time: new Date().toLocaleTimeString()
        }
      }));
    }

    setTutorQuery('');
    setIsTutorLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: 'gen-lang-client-0513902120' });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [...chatHistory, newUserMessage].map(msg => ({
          role: msg.role,
          parts: [{ text: msg.text }]
        })),
        config: {
          systemInstruction: "You are a helpful virtual lab assistant for computer science students. Answer their questions about coding, algorithms, and their lab submissions. Keep answers concise and educational."
        }
      });

      const modelText = response.text || "I'm sorry, I couldn't process that request.";
      setChatHistory(prev => [...prev, { role: 'model', text: modelText }]);
    } catch (err) {
      console.error('AI Tutor error:', err);
      setChatHistory(prev => [...prev, { role: 'model', text: "Error connecting to AI Assistant. Please check your API key." }]);
    } finally {
      setIsTutorLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-120px)] flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Code2 className="text-white" size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight uppercase">Sentinel Virtual Lab</h2>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">AI-Powered IDE & Academic Tutor</p>
          </div>
        </div>

        <div className="flex gap-2 p-1 bg-white/5 rounded-2xl border border-white/5">
          {[
            { id: 'EDITOR', label: 'IDE', icon: Terminal },
            { id: 'HISTORY', label: 'Submissions', icon: History },
            { id: 'TUTOR', label: 'AI Tutor', icon: Brain }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                activeTab === tab.id 
                  ? 'bg-blue-600 text-white shadow-lg' 
                  : 'text-slate-500 hover:text-white hover:bg-white/5'
              }`}
            >
              <tab.icon size={14} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 overflow-hidden">
        <AnimatePresence mode="wait">
          {activeTab === 'EDITOR' && (
            <motion.div 
              key="editor"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="lg:col-span-8 flex flex-col gap-4"
            >
              <div className="flex-1 glass rounded-[2.5rem] border border-white/10 overflow-hidden flex flex-col">
                <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between bg-white/5">
                  <div className="flex items-center gap-4">
                    <select 
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs font-bold text-white focus:outline-none"
                    >
                      <option value="javascript">JavaScript</option>
                      <option value="python">Python</option>
                      <option value="cpp">C++</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setIsDoubtsOpen(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all border border-white/10"
                    >
                      <MessageSquare size={14} />
                      Ask Doubts
                    </button>
                    <button 
                      onClick={handleRun}
                      disabled={isRunning}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all disabled:opacity-50"
                    >
                      {isRunning ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} fill="currentColor" />}
                      Run
                    </button>
                    <button 
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all disabled:opacity-50"
                    >
                      {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                      Submit
                    </button>
                  </div>
                </div>
                <textarea 
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="flex-1 bg-transparent p-8 font-mono text-sm text-blue-400 focus:outline-none resize-none leading-relaxed"
                  spellCheck={false}
                />
              </div>

              <div className="h-48 glass rounded-[2rem] border border-white/10 p-6 font-mono text-xs overflow-y-auto bg-slate-950/50">
                <div className="flex items-center gap-2 text-slate-500 mb-2 uppercase font-black tracking-widest">
                  <Terminal size={12} />
                  Console Output
                </div>
                <pre className="text-emerald-500 whitespace-pre-wrap">{output || '> Ready for execution...'}</pre>
              </div>
            </motion.div>
          )}

          {activeTab === 'HISTORY' && (
            <motion.div 
              key="history"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="lg:col-span-8 glass rounded-[2.5rem] border border-white/10 p-8 overflow-y-auto"
            >
              <div className="space-y-6">
                {history.map((item) => (
                  <div key={item.id} className="p-6 glass-light rounded-3xl border border-white/5 hover:border-blue-500/30 transition-all group">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <span className="px-2 py-0.5 bg-blue-600/10 text-blue-500 text-[10px] font-black uppercase tracking-widest rounded-md border border-blue-500/20">
                            {item.language}
                          </span>
                          <span className="text-slate-500 text-[10px] font-bold">
                            {new Date(item.submitted_at).toLocaleDateString()}
                          </span>
                        </div>
                        <h4 className="text-white font-bold">Lab Assignment #{item.id.slice(0, 4)}</h4>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-black text-blue-500">{item.grade}%</p>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">AI Score</p>
                      </div>
                    </div>
                    <div className="p-4 bg-slate-900/50 rounded-2xl border border-white/5 mb-4">
                      <p className="text-xs text-slate-400 leading-relaxed italic">
                        <Sparkles size={14} className="inline mr-2 text-blue-500" />
                        "{item.feedback}"
                      </p>
                    </div>
                    <button 
                      onClick={() => setSelectedSubmission(item)}
                      className="text-[10px] font-black text-blue-500 uppercase tracking-widest flex items-center gap-1 hover:gap-2 transition-all"
                    >
                      View Code <ChevronRight size={12} />
                    </button>
                  </div>
                ))}
                {history.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 py-20">
                    <History size={48} className="mb-4 opacity-20" />
                    <p className="font-bold uppercase tracking-widest text-xs">No submissions found</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'TUTOR' && (
            <motion.div 
              key="tutor"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="lg:col-span-8 flex flex-col gap-4"
            >
              <div className="flex-1 glass rounded-[2.5rem] border border-white/10 p-8 flex flex-col">
                <div className="flex-1 overflow-y-auto space-y-6 mb-6 pr-4 custom-scrollbar">
                  {chatHistory.length > 0 ? (
                    chatHistory.map((msg, i) => (
                      <div key={i} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-blue-600 shadow-lg shadow-blue-500/20' : 'bg-slate-800 text-slate-400'}`}>
                          {msg.role === 'user' ? <UserIcon size={20} className="text-white" /> : <Sparkles size={20} />}
                        </div>
                        <div className={`flex-1 p-6 rounded-3xl border ${msg.role === 'user' ? 'bg-blue-600/10 border-blue-500/20 text-blue-100' : 'glass-light border-white/5 text-slate-300'}`}>
                          <p className={`text-[10px] font-black uppercase tracking-widest mb-2 opacity-50 ${msg.role === 'user' ? 'text-right' : ''}`}>
                            {msg.role === 'user' ? 'You' : 'Sentinel AI Tutor'}
                          </p>
                          <div className="text-sm leading-relaxed whitespace-pre-wrap">
                            {msg.text}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-50">
                      <MessageSquare size={48} className="mb-4" />
                      <p className="font-bold uppercase tracking-widest text-xs text-center">
                        Ask me anything about your syllabus.<br/>I'm trained on your academic materials.
                      </p>
                    </div>
                  )}
                  {isTutorLoading && (
                    <div className="flex gap-4 animate-pulse">
                      <div className="w-10 h-10 bg-slate-800 rounded-2xl shrink-0"></div>
                      <div className="flex-1 h-24 bg-slate-800 rounded-3xl"></div>
                    </div>
                  )}
                </div>

                <div className="relative">
                  <input 
                    type="text" 
                    value={tutorQuery}
                    onChange={(e) => setTutorQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleTutorQuery()}
                    placeholder="E.g., Explain the time complexity of QuickSort..."
                    className="w-full bg-white/5 border border-white/10 rounded-[2rem] pl-8 pr-16 py-5 text-white focus:outline-none focus:border-blue-500 transition-all font-medium"
                  />
                  <button 
                    onClick={handleTutorQuery}
                    disabled={isTutorLoading || !tutorQuery}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl flex items-center justify-center transition-all disabled:opacity-50 shadow-lg shadow-blue-500/20"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="glass rounded-[2.5rem] border border-white/10 p-8 bg-gradient-to-br from-blue-600/10 to-transparent">
            <h3 className="text-lg font-black text-white mb-6 uppercase tracking-tight">Lab Progress</h3>
            <div className="space-y-6">
              {[
                { label: 'Logic Accuracy', val: 88, color: 'bg-blue-500' },
                { label: 'Code Efficiency', val: 72, color: 'bg-indigo-500' },
                { label: 'Documentation', val: 95, color: 'bg-emerald-500' }
              ].map((stat, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                    <span className="text-slate-500">{stat.label}</span>
                    <span className="text-white">{stat.val}%</span>
                  </div>
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${stat.val}%` }}
                      transition={{ duration: 1, delay: i * 0.2 }}
                      className={`h-full ${stat.color} shadow-[0_0_10px_rgba(37,99,235,0.3)]`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 glass rounded-[2.5rem] border border-white/10 p-8 relative overflow-hidden">
            <Sparkles className="absolute -top-4 -right-4 text-blue-500/10" size={120} />
            <h3 className="text-lg font-black text-white mb-4 uppercase tracking-tight">AI Lab Assistant</h3>
            <p className="text-slate-400 text-xs leading-relaxed font-medium">
              "You've completed 4/5 mandatory lab tasks this week. Your average logic score is in the top 10% of the class. Keep it up!"
            </p>
            <div className="mt-8 space-y-3">
              <div className="flex items-center gap-3 p-3 glass-light rounded-2xl border border-white/5">
                <CheckCircle2 className="text-emerald-500" size={16} />
                <span className="text-[10px] font-black text-white uppercase tracking-widest">Clean Code Badge</span>
              </div>
              <div className="flex items-center gap-3 p-3 glass-light rounded-2xl border border-white/5">
                <CheckCircle2 className="text-emerald-500" size={16} />
                <span className="text-[10px] font-black text-white uppercase tracking-widest">Fast Executioner</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <AnimatePresence>
        {selectedSubmission && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="glass w-full max-w-4xl max-h-[80vh] rounded-[3rem] border border-white/10 overflow-hidden flex flex-col shadow-2xl"
            >
              <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/5">
                <div>
                  <h3 className="text-xl font-bold text-white">Submission Details</h3>
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">
                    {selectedSubmission.language} - {new Date(selectedSubmission.submitted_at).toLocaleString()}
                  </p>
                </div>
                <button 
                  onClick={() => setSelectedSubmission(null)}
                  className="w-12 h-12 bg-white/5 hover:bg-white/10 rounded-2xl flex items-center justify-center text-slate-400 hover:text-white transition-all"
                >
                  <X size={24} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-8 font-mono text-sm text-blue-400 bg-slate-950/50">
                <pre className="whitespace-pre-wrap">{selectedSubmission.code}</pre>
              </div>
              <div className="p-8 border-t border-white/5 bg-white/5">
                <div className="flex items-center gap-4 p-4 bg-blue-600/10 rounded-2xl border border-blue-500/20">
                  <Sparkles className="text-blue-500" size={20} />
                  <div>
                    <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest">AI Feedback</p>
                    <p className="text-sm text-slate-300">{selectedSubmission.feedback}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isDoubtsOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDoubtsOpen(false)}
              className="fixed inset-0 z-[400] bg-slate-950/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-md z-[401] glass border-l border-white/10 flex flex-col shadow-2xl"
            >
              <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                    <MessageSquare className="text-white" size={20} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Live Doubts</h3>
                    <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Real-time Lab Assistant</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsDoubtsOpen(false)}
                  className="w-10 h-10 bg-white/5 hover:bg-white/10 rounded-xl flex items-center justify-center text-slate-400 hover:text-white transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
                {chatHistory.length > 0 ? (
                  chatHistory.map((msg, i) => (
                    <div key={i} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-blue-600' : 'bg-slate-800'}`}>
                        {msg.role === 'user' ? <UserIcon size={16} className="text-white" /> : <Sparkles size={16} className="text-slate-400" />}
                      </div>
                      <div className={`flex-1 p-4 rounded-2xl border ${msg.role === 'user' ? 'bg-blue-600/10 border-blue-500/20 text-blue-100' : 'bg-white/5 border-white/10 text-slate-300'}`}>
                        <div className="text-xs leading-relaxed whitespace-pre-wrap">
                          {msg.text}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-50">
                    <Brain size={48} className="mb-4" />
                    <p className="font-bold uppercase tracking-widest text-[10px] text-center">
                      Stuck on a bug?<br/>Ask the assistant for help.
                    </p>
                  </div>
                )}
                {isTutorLoading && (
                  <div className="flex gap-4 animate-pulse">
                    <div className="w-8 h-8 bg-slate-800 rounded-xl shrink-0"></div>
                    <div className="flex-1 h-16 bg-slate-800 rounded-2xl"></div>
                  </div>
                )}
              </div>

              <div className="p-8 border-t border-white/5 bg-white/5">
                <div className="relative">
                  <input 
                    type="text" 
                    value={tutorQuery}
                    onChange={(e) => setTutorQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleTutorQuery()}
                    placeholder="Type your doubt..."
                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-6 pr-14 py-4 text-sm text-white focus:outline-none focus:border-blue-500 transition-all"
                  />
                  <button 
                    onClick={handleTutorQuery}
                    disabled={isTutorLoading || !tutorQuery}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center justify-center transition-all disabled:opacity-50"
                  >
                    <Send size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VirtualLab;
