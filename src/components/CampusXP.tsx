
import React from 'react';
import { Trophy, Star, Zap, Target } from 'lucide-react';
import { motion } from 'framer-motion';

interface CampusXPProps {
  xp: number;
  level: number;
  points: number;
}

const CampusXP: React.FC<CampusXPProps> = ({ xp, level, points }) => {
  const nextLevelXP = level * 1000;
  const progress = (xp % 1000) / 10;

  return (
    <div className="glass p-8 rounded-[3rem] border border-white/10 relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
        <Trophy size={120} />
      </div>

      <div className="relative z-10">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-blue-500/20">
            <span className="text-2xl font-black text-white">{level}</span>
          </div>
          <div>
            <h3 className="text-2xl font-black text-white uppercase tracking-tight">Campus Rank</h3>
            <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Level {level} Explorer</p>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <div className="flex justify-between items-end mb-2">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Experience Points</span>
              <span className="text-xs font-bold text-white">{xp % 1000} / 1000 XP</span>
            </div>
            <div className="h-3 bg-white/5 rounded-full overflow-hidden border border-white/5">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                className="h-full bg-gradient-to-r from-blue-600 to-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 text-center">
              <Star className="text-amber-500 mx-auto mb-2" size={16} />
              <p className="text-lg font-black text-white">{points}</p>
              <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Points</p>
            </div>
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 text-center">
              <Zap className="text-blue-500 mx-auto mb-2" size={16} />
              <p className="text-lg font-black text-white">{Math.floor(xp / 50)}</p>
              <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Quests</p>
            </div>
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 text-center">
              <Target className="text-emerald-500 mx-auto mb-2" size={16} />
              <p className="text-lg font-black text-white">88%</p>
              <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Accuracy</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CampusXP;
