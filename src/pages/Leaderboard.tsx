
import React from 'react';
import { User, LeaderboardEntry } from '../types';
import { Trophy, Flame, Zap, Award, Medal, Crown } from 'lucide-react';

const Leaderboard: React.FC<{ user: User }> = ({ user }) => {
  const [entries, setEntries] = React.useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const res = await fetch('/api/leaderboard');
        if (res.ok) {
          setEntries(await res.json());
        }
      } catch (err) {
        console.error('Failed to fetch leaderboard:', err);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchLeaderboard();
    const interval = setInterval(fetchLeaderboard, 10000); // Poll every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Crown className="text-yellow-500" size={24} />;
      case 2: return <Medal className="text-slate-400" size={24} />;
      case 3: return <Medal className="text-amber-600" size={24} />;
      default: return <span className="text-slate-400 font-bold">{rank}</span>;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Campus Elite</h1>
          <p className="text-slate-500">Global punctuality and engagement rankings.</p>
        </div>
        <div className="flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-xl text-blue-600 font-bold text-sm">
           <Award size={18} />
           <span>Next Reward in 580 XP</span>
        </div>
      </div>

      {!isLoading && entries.length >= 3 && (
        <div className="grid grid-cols-3 gap-4 md:gap-8 max-w-4xl mx-auto pt-12 pb-8">
          {/* 2nd Place */}
          <div className="flex flex-col items-center justify-end">
            <div className="relative mb-4">
              <div className="w-16 h-16 md:w-24 md:h-24 rounded-full border-4 border-slate-200 overflow-hidden shadow-xl">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${entries[1].name}`} alt="" />
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center text-slate-600 font-black text-xs border-2 border-white">2</div>
            </div>
            <p className="font-bold text-slate-900 text-sm mb-1">{entries[1].name}</p>
            <p className="text-blue-600 font-black text-xs">{entries[1].points} XP</p>
            <div className="w-full h-24 bg-slate-100 rounded-t-3xl mt-4 border-x border-t border-slate-200"></div>
          </div>

          {/* 1st Place */}
          <div className="flex flex-col items-center justify-end -translate-y-8">
            <Crown className="text-yellow-500 mb-2 animate-bounce" size={32} />
            <div className="relative mb-4">
              <div className="w-20 h-20 md:w-32 md:h-32 rounded-full border-4 border-yellow-500 overflow-hidden shadow-2xl">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${entries[0].name}`} alt="" />
              </div>
              <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center text-white font-black text-sm border-2 border-white">1</div>
            </div>
            <p className="font-bold text-slate-900 text-base mb-1">{entries[0].name}</p>
            <p className="text-blue-600 font-black text-sm">{entries[0].points} XP</p>
            <div className="w-full h-32 bg-slate-900 rounded-t-3xl mt-4 shadow-2xl"></div>
          </div>

          {/* 3rd Place */}
          <div className="flex flex-col items-center justify-end">
            <div className="relative mb-4">
              <div className="w-16 h-16 md:w-24 md:h-24 rounded-full border-4 border-amber-600/30 overflow-hidden shadow-xl">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${entries[2].name}`} alt="" />
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-amber-600 rounded-full flex items-center justify-center text-white font-black text-xs border-2 border-white">3</div>
            </div>
            <p className="font-bold text-slate-900 text-sm mb-1">{entries[2].name}</p>
            <p className="text-blue-600 font-black text-xs">{entries[2].points} XP</p>
            <div className="w-full h-20 bg-slate-100 rounded-t-3xl mt-4 border-x border-t border-slate-200"></div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
             <div className="p-8 border-b border-slate-50 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900">Top Performers</h3>
                <div className="flex gap-2">
                   <button className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold">Points</button>
                   <button className="px-4 py-2 bg-slate-100 text-slate-500 rounded-xl text-xs font-bold hover:bg-slate-200">Streaks</button>
                </div>
             </div>
             
             <div className="divide-y divide-slate-50">
                {isLoading ? (
                   <div className="p-20 flex flex-col items-center justify-center text-slate-400">
                      <Zap className="animate-pulse mb-4" size={48} />
                      <p className="font-bold uppercase tracking-widest text-xs">Syncing rankings...</p>
                   </div>
                ) : entries.length > 0 ? (
                   entries.map((entry) => (
                      <div 
                       key={entry.userId} 
                       className={`flex items-center justify-between p-6 hover:bg-slate-50 transition-all ${entry.userId === user.id ? 'bg-blue-50/50' : ''}`}
                      >
                         <div className="flex items-center gap-6">
                            <div className="w-8 flex justify-center">
                               {getRankIcon(entry.rank)}
                            </div>
                            <div className="flex items-center gap-4">
                               <div className="w-12 h-12 bg-slate-200 rounded-full overflow-hidden">
                                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${entry.name}`} alt="" />
                               </div>
                               <div>
                                  <p className="font-bold text-slate-900 flex items-center gap-2">
                                     {entry.name}
                                     {entry.userId === user.id && <span className="bg-blue-600 text-white text-[8px] px-1.5 py-0.5 rounded font-black">YOU</span>}
                                  </p>
                                  <p className="text-xs text-slate-500">CS Department - Year 2</p>
                               </div>
                            </div>
                         </div>
                         
                         <div className="flex items-center gap-8">
                            <div className="text-center hidden sm:block">
                               <p className="text-sm font-black text-orange-500 flex items-center justify-center gap-1">
                                  <Flame size={14} />
                                  {entry.streak}
                               </p>
                               <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Streak</p>
                            </div>
                            <div className="text-right w-24">
                               <p className="text-lg font-black text-slate-900 flex items-center justify-end gap-1">
                                  {entry.points}
                                  <Zap size={14} className="text-blue-500" />
                               </p>
                               <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Total XP</p>
                            </div>
                         </div>
                      </div>
                   ))
                ) : (
                   <div className="p-20 flex flex-col items-center justify-center text-slate-400">
                      <Trophy className="opacity-20 mb-4" size={48} />
                      <p className="font-bold uppercase tracking-widest text-xs">No entries found</p>
                      <p className="text-[10px] mt-2 text-center">Check back later once the term begins.</p>
                   </div>
                )}
             </div>
          </div>
        </div>

        <div className="space-y-6">
           <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white relative overflow-hidden">
              <div className="relative z-10">
                 <h3 className="text-xl font-bold mb-2">Milestone: Perfect Week</h3>
                 <p className="text-slate-400 text-sm mb-6">Attend 100% of your classes this week to unlock the 'Elite Sentinel' badge.</p>
                 
                 <div className="flex justify-between text-xs font-bold mb-2">
                    <span className="text-blue-400">Progress</span>
                    <span>4 / 5 Days</span>
                 </div>
                 <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden mb-8">
                    <div className="h-full bg-blue-500 w-[80%] rounded-full shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
                 </div>
                 
                 <div className="bg-white/10 p-4 rounded-2xl flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-xl"><Trophy className="w-5 h-5 text-yellow-400" /></div>
                    <div>
                       <p className="text-xs font-bold">Reward</p>
                       <p className="text-[10px] text-slate-400">250 XP + Profile Aura</p>
                    </div>
                 </div>
              </div>
              <Trophy className="absolute -bottom-6 -right-6 text-white/5" size={160} />
           </div>

           <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-6">Gamification FAQ</h3>
              <div className="space-y-4">
                 <div className="space-y-1">
                    <p className="text-xs font-black text-blue-600 uppercase tracking-widest">Early Bird Bonus</p>
                    <p className="text-sm text-slate-600 leading-relaxed">Scan your code within the first 120 seconds of class to get +50 XP instead of the standard +10 XP.</p>
                 </div>
                 <div className="space-y-1">
                    <p className="text-xs font-black text-orange-500 uppercase tracking-widest">Punctuality Streaks</p>
                    <p className="text-sm text-slate-600 leading-relaxed">Streaks increase your daily XP multiplier. Don't miss a scan or the multiplier resets!</p>
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
