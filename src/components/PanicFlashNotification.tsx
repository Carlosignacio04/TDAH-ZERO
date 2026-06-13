import React, { useEffect, useState, useRef } from 'react';
import { Note } from '../types';
import { AlertCircle, Check, Clock, RotateCcw, Volume2 } from 'lucide-react';

interface PanicFlashNotificationProps {
  note: Note;
  onResolve: (id: string) => void;
  onPostpone: (id: string, seconds: number) => void;
}

export default function PanicFlashNotification({ note, onResolve, onPostpone }: PanicFlashNotificationProps) {
  const [phase, setPhase] = useState<'flash' | 'action'>('flash');
  const [accentTick, setAccentTick] = useState(true);
  const soundIntervalRef = useRef<number | null>(null);

  // Play synthetic focus-alert sound sweep
  const playAlertSound = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const audioCtx = new AudioContextClass();
      
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      // Neon alert laser frequency sweep
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(1174.66, audioCtx.currentTime + 0.25); // D6 sweep
      
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
    } catch (err) {
      console.warn("Web Audio interaction limits prevent automatic sound:", err);
    }
  };

  // Sound loop and flash timeline
  useEffect(() => {
    // Initial alarm sounds
    playAlertSound();

    // Flash phase alternates fast background visual highlight
    const flashTimer = setInterval(() => {
      setAccentTick(prev => !prev);
    }, 250);

    // Audio chime rings periodically
    soundIntervalRef.current = window.setInterval(() => {
      playAlertSound();
    }, 1200);

    // Phase transition: 2 seconds of pure flashy text overlay, then actionable control prompt
    const phaseTimer = setTimeout(() => {
      setPhase('action');
    }, 2000);

    return () => {
      clearInterval(flashTimer);
      if (soundIntervalRef.current) clearInterval(soundIntervalRef.current);
      clearTimeout(phaseTimer);
    };
  }, [note.id]);

  const handleResolve = () => {
    onResolve(note.id);
  };

  const handlePostpone30 = () => {
    onPostpone(note.id, 30);
  };

  const handlePostpone1 = () => {
    onPostpone(note.id, 60);
  };

  // Alternate heavy flashing for focus retrieval
  const bgClass = phase === 'flash'
    ? (accentTick ? 'bg-orange-electric text-black font-extrabold' : 'bg-black text-orange-electric font-black')
    : 'bg-zinc-950/98 text-white';

  return (
    <div 
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-4 transition-all duration-300 ${bgClass}`}
      id="panic-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="panic-title"
    >
      
      {/* 1. INITIAL ULTRA-INTRUSIVE FLASH PHASE */}
      {phase === 'flash' ? (
        <div className="text-center flex flex-col items-center justify-center gap-6 max-w-md px-4 animate-bounce">
          <AlertCircle size={72} className="animate-spin text-lime-green mb-2" />
          
          <span className="text-xs uppercase tracking-widest font-mono border border-current px-3 py-1 rounded">
            🚨 CONTROL DE PÁNICO ACTIVO 🚨
          </span>
          
          <h1 id="panic-title" className="text-4xl md:text-5xl font-black tracking-tighter leading-none uppercase select-none">
            {note.keywords.join(' → ')}
          </h1>

          <p className="text-sm font-mono mt-2 animate-pulse uppercase tracking-wide">
            ¡Vuelve aquí! Evita la distracción justo ahora.
          </p>
        </div>
      ) : (
        /* 2. REQUISITE ACTION BUTTONS LOOP CONTROLLER */
        <div 
          className="bg-zinc-900 border-2 border-orange-electric p-6 rounded-3xl max-w-sm w-full mx-auto shadow-[0_0_50px_rgba(255,107,53,0.3)] animate-pulse-fast text-center flex flex-col gap-5"
          id="panic-action-box"
        >
          <div className="flex justify-center">
            <div className="w-14 h-14 bg-orange-electric/20 text-orange-electric rounded-2xl flex items-center justify-center">
              <AlertCircle size={32} className="animate-pulse" />
            </div>
          </div>

          <div>
            <span className="text-[10px] text-orange-electric font-mono font-bold uppercase tracking-widest">
              MEMORIA DE TRABAJO RESCATADA
            </span>
            <h2 className="text-xl font-bold mt-1 text-zinc-100">
              ¿Completaste estas palabras clave?
            </h2>
          </div>

          {/* Display original words plainly and highly readable */}
          <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 flex flex-col gap-1.5 justify-center">
            {note.keywords.map((word, idx) => (
              <span key={idx} className="font-mono text-base text-blue-neon font-bold">
                💡 {word}
              </span>
            ))}
          </div>

          <p className="text-xs text-zinc-400 leading-relaxed">
            El bucle de emergencias seguirá interviniendo tu pantalla de forma persistente hasta que verifiques esta tarea.
          </p>

          {/* 3 Requiste Buttons */}
          <div className="flex flex-col gap-2.5 mt-2">
            <button
              onClick={handleResolve}
              className="w-full bg-lime-green hover:bg-lime-500 text-black font-extrabold py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-transform active:scale-95 text-sm"
              id="btn-resolve-panic"
            >
              <Check size={18} className="stroke-[3]" />
              ✅ ¡Ya lo hice! (Detener Alerta)
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handlePostpone30}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-mono"
                id="btn-postpone-30s"
              >
                <Clock size={14} />
                Posponer 30s
              </button>
              <button
                onClick={handlePostpone1}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-mono"
                id="btn-postpone-1m"
              >
                <Clock size={14} />
                Posponer 1m
              </button>
            </div>
          </div>

          <button 
            type="button" 
            onClick={playAlertSound}
            className="text-[10px] text-zinc-500 hover:text-zinc-300 flex items-center justify-center gap-1 font-mono mt-1"
          >
            <Volume2 size={12} />
            Probar Sonido de Alerta
          </button>
        </div>
      )}

    </div>
  );
}
