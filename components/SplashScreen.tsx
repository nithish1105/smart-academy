
import React, { useEffect, useState } from 'react';

export const SplashScreen: React.FC<{ onFinish: () => void }> = ({ onFinish }) => {
   const [animate, setAnimate] = useState(false);

   useEffect(() => {
      const animTimer = setTimeout(() => setAnimate(true), 100);
      const finishTimer = setTimeout(() => onFinish(), 3500);
      return () => {
         clearTimeout(animTimer);
         clearTimeout(finishTimer);
      };
   }, [onFinish]);

   return (
      <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center z-[1000] overflow-hidden">
         {/* Immersive Lighting Effects */}
         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent opacity-50"></div>
         <div className="absolute top-[-20%] left-[-10%] w-[80%] h-[80%] bg-indigo-600 rounded-full blur-[200px] opacity-[0.15] animate-pulse-soft"></div>
         <div className="absolute bottom-[-20%] right-[-10%] w-[80%] h-[80%] bg-emerald-600 rounded-full blur-[200px] opacity-[0.15] animate-pulse-soft delay-1000"></div>

         <div className={`transition-all duration-[1200ms] cubic-bezier(0.16, 1, 0.3, 1) transform ${animate ? 'scale-100 opacity-100' : 'scale-[0.85] opacity-0'} flex flex-col items-center relative z-10`}>
            <div className="relative group mb-16">
               <div className="bg-white p-8 rounded-[3.5rem] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] relative z-10 border border-white/20">
                  <img
                     src="/logo.jpg"
                     alt="ACEM Official"
                     className="w-32 h-32 md:w-56 md:h-56 rounded-[2rem] object-contain transition-transform group-hover:scale-105 duration-700"
                  />
               </div>
               {/* Visual Aura */}
               <div className="absolute -inset-4 bg-gradient-to-tr from-indigo-500 via-purple-500 to-emerald-500 rounded-[4rem] blur-[30px] opacity-[0.15] group-hover:opacity-40 transition-opacity duration-1000 animate-pulse"></div>
            </div>

            <div className="text-center space-y-6">
               <h1 className="text-4xl md:text-7xl font-black text-white tracking-tighter max-w-5xl px-8 leading-[0.9] uppercase">
                  Aditya College <br /> <span className="text-white/30 italic">Of Engineering</span>
               </h1>

               <div className="flex flex-col items-center gap-8 mt-12">
                  <div className="flex items-center gap-6">
                     <div className="h-[1px] w-16 bg-gradient-to-r from-transparent to-white/20"></div>
                     <h2 className="text-xl md:text-2xl font-bold text-indigo-400 tracking-[0.6em] uppercase">
                        Madanapalle
                     </h2>
                     <div className="h-[1px] w-16 bg-gradient-to-l from-transparent to-white/20"></div>
                  </div>

                  {/* Elegant Progress Indicator */}
                  <div className="flex items-center gap-3">
                     <div className="w-1.5 h-1.5 rounded-full bg-white animate-bounce [animation-delay:-.4s]"></div>
                     <div className="w-1.5 h-1.5 rounded-full bg-white/60 animate-bounce [animation-delay:-.2s]"></div>
                     <div className="w-1.5 h-1.5 rounded-full bg-white/20 animate-bounce"></div>
                  </div>
               </div>
            </div>
         </div>

         {/* Brand Footer */}
         <div className="absolute bottom-12 left-1/2 -translate-x-1/2 opacity-20">
            <p className="text-[10px] font-black uppercase tracking-[0.8em] text-white whitespace-nowrap">Academic Portal v3.0 • Neural Core Enabled</p>
         </div>
      </div>
   );
};
