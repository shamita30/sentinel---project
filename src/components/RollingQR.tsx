
import React, { useState, useEffect } from 'react';
import { Timer, ShieldCheck as ShieldIcon } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

interface RollingQRProps {
  courseId: string;
  sessionId: string;
}

const RollingQR: React.FC<RollingQRProps> = ({ courseId, sessionId }) => {
  const [token, setToken] = useState('');
  const [timeLeft, setTimeLeft] = useState(10);
  const totalTime = 10;

  useEffect(() => {
    const generateToken = () => {
      const timestamp = Math.floor(Date.now() / 10000);
      const salt = Math.random().toString(36).substring(7);
      // Ensure btoa input is Latin1 safe
      const raw = `${courseId || 'unknown'}|${sessionId || 'unknown'}|${timestamp}|${salt}`;
      const newToken = btoa(unescape(encodeURIComponent(raw)));
      setToken(newToken);
      setTimeLeft(totalTime);
      
      // BROADCAST: Share this token with the "Campus Network"
      const broadcastPayload = {
        token: newToken,
        courseId,
        timestamp: Date.now(),
        expiresIn: totalTime * 1000
      };
      localStorage.setItem('sentinel_live_qr_broadcast', JSON.stringify(broadcastPayload));
    };

    generateToken();
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0.1) {
          generateToken();
          return totalTime;
        }
        return Math.max(0, prev - 0.1);
      });
    }, 100);

    return () => {
      clearInterval(interval);
      localStorage.removeItem('sentinel_live_qr_broadcast');
    };
  }, [courseId, sessionId]);

  return (
    <div className="flex flex-col items-center">
      <div className="relative p-8 glass rounded-[3rem] shadow-2xl border border-white/10 group pulse-ring">
        <div className="absolute inset-0 bg-blue-600/5 blur-[50px] -z-10 rounded-full"></div>
        
        <div className="w-64 h-64 bg-white rounded-[2rem] flex items-center justify-center p-6 overflow-hidden transition-all duration-700 relative border border-white/5">
          <QRCodeCanvas 
            value={token} 
            size={200}
            level="H"
            includeMargin={false}
            imageSettings={{
              src: "https://picsum.photos/seed/sentinel/40/40",
              x: undefined,
              y: undefined,
              height: 40,
              width: 40,
              excavate: true,
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-slate-900/10 backdrop-blur-[1px]">
             <div className="bg-white p-2 rounded-xl shadow-xl border border-blue-500/20">
                <ShieldIcon className="text-blue-600" size={24} />
             </div>
          </div>
        </div>
        
        <div className="mt-8 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
             <div className="p-3 glass-light rounded-2xl border border-white/5 flex items-center gap-3 flex-1 overflow-hidden">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_#10b981]"></div>
                <span className="text-slate-400 font-mono text-[10px] truncate uppercase tracking-widest">{token.slice(0, 16)}...</span>
             </div>
             
             <div className="relative w-12 h-12 flex items-center justify-center">
               <svg className="w-full h-full -rotate-90">
                 <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-white/5" />
                 <circle 
                   cx="24" cy="24" r="20" 
                   stroke="currentColor" strokeWidth="4" 
                   fill="transparent" 
                   strokeDasharray="125.6" 
                   strokeDashoffset={125.6 * (1 - timeLeft/totalTime)}
                   strokeLinecap="round"
                   className="text-blue-500 transition-all duration-100" 
                 />
               </svg>
               <span className="absolute text-[10px] font-bold text-white">{Math.ceil(timeLeft)}s</span>
             </div>
          </div>
        </div>
      </div>

      <div className="mt-8 text-center space-y-2 max-w-xs">
        <h4 className="text-sm font-bold text-white tracking-tight uppercase">Encryption Beacon Live</h4>
        <p className="text-xs text-slate-500 leading-relaxed font-medium">
          The Sentinel Protocol is broadcasting. Students in range can now synchronize their device tokens.
        </p>
      </div>
    </div>
  );
};

export default RollingQR;
