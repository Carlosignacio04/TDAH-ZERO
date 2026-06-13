import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Zap, X, Shield, Settings, Check, Clock, Play, Smartphone, Sparkles, MessageSquare, Award, ArrowUpRight } from 'lucide-react';
import { Note, CategoryType, Folder } from '../types';

interface AssistantControlProps {
  isAssistantEnabled: boolean;
  notes: Note[];
  folders: Folder[];
  onSaveNote: (keywords: string[], category: CategoryType, delaySeconds: number | null) => void;
  onToggleComplete: (id: string) => void;
  onPostponePanic: (id: string, seconds: number) => void;
  
  showPermissionWizard: boolean;
  setShowPermissionWizard: (val: boolean) => void;
  showFloatingOverlay: boolean;
  setShowFloatingOverlay: (val: boolean) => void;
  
  handleToggleAssistant: (checked: boolean) => void;
  handleAcceptPermissions: () => void;
}

export default function AssistantControl({
  isAssistantEnabled,
  notes,
  folders,
  onSaveNote,
  onToggleComplete,
  onPostponePanic,
  showPermissionWizard,
  setShowPermissionWizard,
  showFloatingOverlay,
  setShowFloatingOverlay,
  handleToggleAssistant,
  handleAcceptPermissions
}: AssistantControlProps) {
  
  // Floating overlay state
  const [overlayWord, setOverlayWord] = useState('');
  const [overlayKeywords, setOverlayKeywords] = useState<string[]>([]);
  const [overlayPanicSeconds, setOverlayPanicSeconds] = useState<number | null>(30); // 30s default for instant captures
  const [overlayCategory, setOverlayCategory] = useState<CategoryType>('General');
  const [showMockBackdrop, setShowMockBackdrop] = useState(true); // Toggle simulating YouTube/chat feeds
  const [mockApp, setMockApp] = useState<'youtube' | 'chat'>('youtube');
  
  const floatingInputRef = useRef<HTMLInputElement>(null);

  // Auto-focus the input instantly when overlay opens
  useEffect(() => {
    if (showFloatingOverlay) {
      setTimeout(() => {
        if (floatingInputRef.current) {
          floatingInputRef.current.focus();
        }
      }, 300);
    } else {
      setOverlayKeywords([]);
      setOverlayWord('');
    }
  }, [showFloatingOverlay]);

  // Handle word inputs inside overlay
  const handleOverlayAddKeyword = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const word = overlayWord.trim();
    if (word) {
      const words = word.split(',').map(w => w.trim()).filter(Boolean);
      setOverlayKeywords(prev => [...prev, ...words]);
      setOverlayWord('');
    }
    if (floatingInputRef.current) {
      floatingInputRef.current.focus();
    }
  };

  const handleOverlayKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === ',' || e.key === ';') {
      e.preventDefault();
      handleOverlayAddKeyword();
    }
  };

  const handleOverlaySave = () => {
    if (overlayKeywords.length === 0 && overlayWord.trim() === '') return;
    
    // Fallback: if there are no keywords listed, but text is written, add it
    const finalKeywords = [...overlayKeywords];
    if (overlayWord.trim() !== '') {
      finalKeywords.push(overlayWord.trim());
    }
    
    onSaveNote(finalKeywords, overlayCategory, overlayPanicSeconds);
    setShowFloatingOverlay(false);
    
    // Play quick feedback toast sound locally
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
      }
    } catch (e) {}
  };

  // Find the current active alert note (if any) to perform inline postpones
  const activeAlertNote = notes.find(n => !n.completed && n.panicTriggeredAt !== null && Date.now() < n.panicTriggeredAt) 
    || notes.find(n => !n.completed && n.panicTriggeredAt !== null);

  return (
    <>
      {/* 1. PERMISSION EDUCATIONAL WIZARD MODAL */}
      <AnimatePresence>
        {showPermissionWizard && (
          <div 
            className="fixed inset-0 bg-black/90 backdrop-blur-lg z-50 flex items-center justify-center p-4 overflow-y-auto"
            id="permission-wizard-backdrop"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: 'spring', damping: 25 }}
              className="bg-zinc-900 border-2 border-orange-electric rounded-3xl p-6 max-w-md w-full shadow-[0_0_50px_rgba(255,107,53,0.25)] flex flex-col gap-5 text-left"
              id="permission-wizard-box"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2 bg-orange-electric/10 text-orange-electric px-3 py-1 rounded-full text-[10px] font-black font-mono border border-orange-electric/30">
                  <Shield size={12} />
                  <span>PERMISOS CRÍTICOS REQUERIDOS</span>
                </div>
                <button 
                  onClick={() => setShowPermissionWizard(false)}
                  className="text-zinc-500 hover:text-white rounded-lg p-1 hover:bg-zinc-800"
                  id="btn-close-wizard"
                >
                  <X size={18} />
                </button>
              </div>

              <div>
                <h2 className="text-xl font-extrabold text-zinc-100 tracking-tight leading-tight">
                  Activación del Canal de Superposición & Alarma
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Para otorgar una barrera impenetrable de <span className="text-orange-electric font-semibold">Fricción Cero</span> y vencer el TDAH, el navegador necesita simular dos configuraciones del sistema operativo Android:
                </p>
              </div>

              {/* Bento cards describing why permissions are needed */}
              <div className="flex flex-col gap-3">
                {/* Perm 1: Notifications */}
                <div className="bg-zinc-950 p-3.5 rounded-2xl border border-zinc-800 flex gap-3.5 items-start">
                  <div className="w-10 h-10 rounded-xl bg-orange-electric/10 text-orange-electric flex items-center justify-center flex-shrink-0">
                    <Bell size={20} className="stroke-[2.5]" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-zinc-100 uppercase tracking-wider font-mono">1. Notificaciones Android (Sistema de Alertas)</h3>
                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                      Permite enviar alarmas auditivas y vibratorias incluso cuando tu teléfono esté bloqueado o con la aplicación cerrada en segundo plano.
                    </p>
                  </div>
                </div>

                {/* Perm 2: Overlays */}
                <div className="bg-zinc-950 p-3.5 rounded-2xl border border-zinc-800 flex gap-3.5 items-start">
                  <div className="w-10 h-10 rounded-xl bg-blue-neon/10 text-blue-neon flex items-center justify-center flex-shrink-0">
                    <Zap size={20} className="stroke-[2.5]" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-zinc-100 uppercase tracking-wider font-mono">2. Superposición de Pantalla (Draw over apps)</h3>
                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                      Permite abrir al instante la pequeña Ventana Flotante de Captura de ráfaga encima de cualquier juego, video de YouTube o red social que te esté distrayendo.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2 mt-2">
                <button
                  onClick={handleAcceptPermissions}
                  className="w-full bg-orange-electric hover:bg-orange-600 active:scale-95 text-black font-extrabold text-xs py-3.5 px-4 rounded-xl transition-all tracking-wider font-mono uppercase cursor-pointer flex items-center justify-center gap-2"
                  id="btn-wizard-grant-active"
                >
                  🔔 SOLICITAR Y COMPLEMENTAR PERMISOS
                </button>
                <button
                  onClick={() => {
                    // Turn on simulated anyway for ease
                    setShowPermissionWizard(false);
                    handleToggleAssistant(true);
                    handleAcceptPermissions();
                  }}
                  className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs py-2.5 px-4 rounded-xl transition-all tracking-wider font-mono uppercase cursor-pointer"
                  id="btn-wizard-simulate-only"
                >
                  🔋 Omitir y usar simulación visual
                </button>
              </div>

              <span className="text-[10px] text-center text-zinc-500 font-mono">
                Puedes apagar esta barra fija y borrarla del sistema de un solo toque en cualquier momento.
              </span>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. VENTANA FLOTANTE DE SUPERPOSICIÓN (MODAL WITH SIMULATED ANDROID DEVICE AMBIENT FEED) */}
      <AnimatePresence>
        {showFloatingOverlay && (
          <div 
            className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4 overflow-y-auto"
            id="floating-overlay-backdrop"
          >
            {/* Split layout: Mock Smartphone Backdrop representing draw-over-apps visually on top of YouTube or Chats */}
            <div className="max-w-md w-full relative flex flex-col items-center justify-center">
              
              {showMockBackdrop && (
                <div className="absolute inset-0 bg-zinc-950 rounded-[40px] border-[12px] border-zinc-800 overflow-hidden shadow-2xl pointer-events-none opacity-40 select-none flex flex-col" id="mock-smartphone-canvas">
                  {/* Status Bar */}
                  <div className="h-6 bg-black flex justify-between items-center px-4 text-[10px] text-zinc-500 font-mono">
                    <span>19:50 🛜</span>
                    <span className="text-blue-neon">TDAH ZERO activo</span>
                    <span>🔋 99%</span>
                  </div>
                  
                  {/* Mock Screen Feeds depending on Choice */}
                  {mockApp === 'youtube' ? (
                    <div className="flex-1 flex flex-col bg-zinc-900 justify-between">
                      {/* Video Player */}
                      <div className="aspect-video bg-black flex items-center justify-center text-zinc-600 flex-col gap-1">
                        <span className="text-2xl">🍿</span>
                        <span className="text-[10px] font-bold">REPRODUCIENDO EN SEGUNDO PLANO</span>
                        <div className="h-1 w-48 bg-zinc-800 rounded-full overflow-hidden mt-1"><div className="h-full bg-red-600 w-2/3"></div></div>
                      </div>
                      {/* Video info */}
                      <div className="p-3 flex-1 flex flex-col gap-2">
                        <div className="h-4 bg-zinc-800 rounded w-4/5 animate-pulse"></div>
                        <div className="h-3 bg-zinc-800 rounded w-1/2 animate-pulse"></div>
                        <div className="grid grid-cols-4 gap-2 mt-2">
                          <div className="h-8 bg-zinc-800 rounded-full"></div>
                          <div className="h-8 bg-zinc-800 rounded-full"></div>
                          <div className="h-8 bg-zinc-800 rounded-full"></div>
                          <div className="h-8 bg-zinc-800 rounded-full"></div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 bg-[#0b141a] flex flex-col">
                      {/* Chat Header */}
                      <div className="h-12 bg-zinc-900 border-b border-zinc-800 flex items-center gap-2 px-3">
                        <div className="w-8 h-8 rounded-full bg-zinc-700"></div>
                        <div className="flex-1">
                          <div className="h-3 bg-zinc-700 rounded w-1/3"></div>
                          <div className="h-2 bg-zinc-800 rounded w-1/4 mt-1"></div>
                        </div>
                      </div>
                      {/* Chat Bubble List */}
                      <div className="flex-1 p-3 flex flex-col gap-3 justify-end">
                        <div className="bg-zinc-800 text-white text-[11px] p-2 rounded-2xl rounded-tl-none max-w-[80%] self-start">
                          Oye, ¿viste el artículo sobre redes neuronales? Te mandé un enlace...
                        </div>
                        <div className="bg-emerald-950 text-white text-[11px] p-2 rounded-2xl rounded-tr-none max-w-[80%] self-end">
                          Sí, pero me distraje viéndolo y perdí la noción de la tarea de hoy.
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* True Floating Capture Widget positioned visually above the feed */}
              <motion.div 
                initial={{ scale: 0.95, y: 15, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.95, y: 15, opacity: 0 }}
                className="bg-zinc-900 border-2 border-blue-neon rounded-2xl p-4 max-w-sm w-full shadow-[0_10px_40px_rgba(0,229,255,0.35)] relative z-10 flex flex-col gap-4 m-4"
                id="floating-popup-box"
              >
                {/* Mini Header */}
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg animate-bounce">⚡</span>
                    <span className="text-xs font-black text-blue-neon tracking-widest font-mono uppercase">SUPERPOSICIÓN TDAH ZERO</span>
                  </div>
                  <button 
                    onClick={() => setShowFloatingOverlay(false)}
                    className="text-zinc-500 hover:text-white rounded-lg p-1 hover:bg-zinc-800"
                    id="btn-close-floating"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Subtitle / Description */}
                <div>
                  <h3 className="text-sm font-bold text-zinc-100">Captura Flash de Fricción Cero</h3>
                  <p className="text-[10px] text-zinc-400 mt-0.5">La captura se dibuja encima para rescatar tu idea al instante sin abrir la interfaz de la app.</p>
                </div>

                {/* Input Area */}
                <form onSubmit={handleOverlayAddKeyword} className="flex flex-col gap-2">
                  <div className="relative">
                    <input
                      id="floating-keyword-input"
                      ref={floatingInputRef}
                      type="text"
                      value={overlayWord}
                      onChange={(e) => setOverlayWord(e.target.value)}
                      onKeyDown={handleOverlayKeyDown}
                      placeholder="Escribe palabra clave + enter..."
                      className="w-full bg-zinc-950 text-white rounded-xl border border-zinc-800 focus:border-blue-neon focus:outline-none py-2.5 pl-3 pr-10 font-mono text-sm placeholder-zinc-600 transition-all font-bold"
                      autoComplete="off"
                    />
                    <button
                      type="submit"
                      className="absolute right-1.5 top-1.5 h-7 w-7 flex items-center justify-center rounded-lg bg-blue-neon hover:bg-cyan-500 text-black font-semibold text-xs transition-colors"
                      id="btn-add-floating-word"
                    >
                      ⏎
                    </button>
                  </div>

                  {/* Keywords container inside overlay */}
                  {overlayKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1 max-h-24 overflow-y-auto bg-zinc-950 p-2 rounded-xl border border-zinc-800/80" id="floating-tags-container">
                      {overlayKeywords.map((word, idx) => (
                        <div 
                          key={idx} 
                          className="bg-blue-neon/10 border border-blue-neon/30 text-blue-neon px-2 py-0.5 rounded-lg flex items-center gap-1 text-[11px] font-mono font-bold animate-fade-in"
                        >
                          <span>{word}</span>
                          <button 
                            type="button" 
                            onClick={() => setOverlayKeywords(prev => prev.filter((_, i) => i !== idx))}
                            className="hover:text-red-400"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </form>

                {/* Selection of Delay Loop */}
                <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800/50 flex flex-col gap-2" id="floating-timer-config">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-zinc-400 tracking-wider font-mono flex items-center gap-1">
                      <Clock size={11} className="text-orange-electric" />
                      ALERTA DE PÁNICO EN:
                    </span>
                    <span className="text-xs font-black text-orange-electric font-mono">
                      {overlayPanicSeconds ? `${overlayPanicSeconds}s (Instantáneo)` : 'Desactivado 📁'}
                    </span>
                  </div>

                  {/* Slider or mini buttons */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { l: '15s ⚡', v: 15 },
                      { l: '30s 🕒', v: 30 },
                      { l: '1m ⏳', v: 60 },
                      { l: 'Sin pánico', v: null }
                    ].map((btn, idx) => (
                      <button
                        key={idx}
                        onClick={() => setOverlayPanicSeconds(btn.v)}
                        className={`text-[9px] py-1.5 rounded-lg font-black font-mono transition-all ${
                          overlayPanicSeconds === btn.v
                            ? 'bg-orange-electric text-black shadow-[0_2px_8px_rgba(255,107,53,0.3)]'
                            : 'bg-zinc-900 hover:bg-zinc-850 text-zinc-400'
                        }`}
                        id={`btn-fixed-timer-${btn.v}`}
                        type="button"
                      >
                        {btn.l}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Category TagSelector */}
                <div className="flex gap-2 items-center justify-between">
                  <span className="text-[10px] font-bold text-zinc-400 font-mono">ARCHIVAR EN:</span>
                  <div className="flex gap-1">
                    {['General', 'Ideas Locas', 'Tareas del Día'].map((fld) => (
                      <button
                        key={fld}
                        onClick={() => setOverlayCategory(fld as CategoryType)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                          overlayCategory === fld 
                            ? 'bg-blue-neon text-black font-black'
                            : 'bg-zinc-950 text-zinc-500 hover:text-zinc-300'
                        }`}
                        id={`btn-overlay-folder-${fld}`}
                        type="button"
                      >
                        {fld}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Save and Close core controller */}
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button
                    onClick={handleOverlaySave}
                    className="bg-blue-neon hover:bg-cyan-400 text-black font-extrabold text-xs py-2.5 px-3 rounded-xl transition-all cursor-pointer uppercase font-mono tracking-wider text-center"
                    id="btn-overlay-save-close"
                  >
                    💾 GUARDAR Y CERRAR
                  </button>
                  <button
                    onClick={() => setShowFloatingOverlay(false)}
                    className="bg-zinc-800 hover:bg-zinc-750 text-zinc-300 font-bold text-xs py-2.5 px-3 rounded-xl transition-all uppercase font-mono text-center"
                    id="btn-overlay-cancel"
                  >
                    Cancelar
                  </button>
                </div>

                {/* Simulated Backdrop Controller inside custom overlay */}
                <div className="border-t border-zinc-800/80 pt-2 flex items-center justify-between text-[9px] font-mono text-zinc-500">
                  <button
                    onClick={() => setShowMockBackdrop(p => !p)}
                    className="hover:text-blue-neon underline flex items-center gap-1"
                    id="btn-toggle-smartphone-bg"
                    type="button"
                  >
                    <Smartphone size={10} />
                    {showMockBackdrop ? 'Ocultar Fondo Android' : 'Mostrar Fondo Android'}
                  </button>
                  {showMockBackdrop && (
                    <div className="flex gap-1.5">
                      <button 
                        onClick={() => setMockApp('youtube')}
                        className={`hover:text-blue-neon ${mockApp === 'youtube' ? 'text-white' : ''}`}
                        id="btn-mock-app-yt"
                        type="button"
                      >
                        YouTube
                      </button>
                      <span>|</span>
                      <button 
                        onClick={() => setMockApp('chat')}
                        className={`hover:text-blue-neon ${mockApp === 'chat' ? 'text-white' : ''}`}
                        id="btn-mock-app-whatsapp"
                        type="button"
                      >
                        WhatsApp
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. SIMULATED PERSISTENT ANDROID NOTIFICATION BAR (TDAH ZERO CORE DRAWER PANEL ACTION INTERACTIVE IN-APP EXPOSURE) */}
      {isAssistantEnabled && (
        <div className="mx-2 mb-5 animate-fade-in" id="simulated-notification-tray-integration">
          <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-4 flex flex-col gap-3 shadow-[0_4px_25px_rgba(0,0,0,0.6)]">
            
            {/* Header row resembling the Android Notification Panel header */}
            <div className="flex justify-between items-center border-b border-zinc-900/60 pb-2">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-blue-neon/20 text-blue-neon flex items-center justify-center text-xs animate-pulse">
                  ⚡
                </div>
                <div>
                  <h3 className="text-xs font-black text-zinc-200 tracking-wider font-mono">TDAH ZERO <span className="text-emerald-400 text-[10px] uppercase font-bold px-1.5 py-0.5 bg-emerald-950/40 rounded ml-1">Fijo</span></h3>
                  <p className="text-[9px] text-zinc-500">Operando con Fricción Absoluta Cero en Segundo Plano</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                <span className="text-[9px] text-zinc-400 font-mono">Conectado</span>
              </div>
            </div>

            {/* Active alert controller link or idle status */}
            <div className="bg-zinc-900/50 p-2.5 rounded-xl border border-zinc-800/40 flex items-center justify-between">
              {activeAlertNote ? (
                <div className="flex-1">
                  <p className="text-[10px] text-orange-electric font-bold font-mono">Temporizador de Pánico Activo:</p>
                  <p className="text-xs text-white max-w-[200px] truncate font-medium mt-0.5">
                    🔑 {activeAlertNote.keywords.join(' → ')}
                  </p>
                </div>
              ) : (
                <div className="flex-1">
                  <p className="text-[10px] text-zinc-500 font-mono">Memoria de Trabajo Libre:</p>
                  <p className="text-xs text-zinc-400 mt-0.5">Listo para el siguiente brote cognitivo</p>
                </div>
              )}
              
              <button
                onClick={() => setShowFloatingOverlay(true)}
                className="bg-blue-neon text-black font-extrabold text-[10px] py-1 px-2.5 rounded-lg font-mono flex items-center gap-1 active:scale-95 transition-all text-center"
                id="btn-flash-trigger-from-tray"
              >
                <span>⚡ Captura Flash</span>
              </button>
            </div>

            {/* Simulated tray notification actions */}
            <div className="grid grid-cols-3 gap-2 text-center" id="simulated-tray-actions">
              
              {/* Button 1: Captura Flash */}
              <button
                onClick={() => setShowFloatingOverlay(true)}
                className="bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 text-blue-neon font-bold text-[10px] py-2 px-2.5 rounded-xl flex flex-col items-center justify-center gap-1 transition-all"
                id="tray-action-flash-btn"
                title="Abre el popup de superposición sobre cualquier app"
              >
                <Smartphone size={14} className="stroke-[2.5]" />
                <span className="font-mono">⚡ Captura Flash</span>
              </button>

              {/* Button 2: Hecho */}
              <button
                onClick={() => {
                  if (activeAlertNote) {
                    onToggleComplete(activeAlertNote.id);
                  } else {
                    // Completes the last unchecked note with a panic timer if any
                    const lastNote = notes.find(n => !n.completed);
                    if (lastNote) {
                      onToggleComplete(lastNote.id);
                    }
                  }
                }}
                className={`border text-[10px] py-2 px-2.5 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
                  activeAlertNote 
                    ? 'bg-emerald-950/20 hover:bg-emerald-950/40 border-emerald-500/35 text-emerald-400' 
                    : 'bg-zinc-900 border-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
                disabled={!activeAlertNote && !notes.some(n => !n.completed)}
                id="tray-action-complete-btn"
                title="Marca el recordatorio o tarea activa actual como completado instantáneamente"
              >
                <Check size={14} className="stroke-[2.5]" />
                <span className="font-mono">✅ Hecho</span>
              </button>

              {/* Button 3: Posponer +30s o +1m */}
              <button
                onClick={() => {
                  if (activeAlertNote) {
                    onPostponePanic(activeAlertNote.id, 30);
                  }
                }}
                className={`border text-[10px] py-2 px-2.5 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
                  activeAlertNote 
                    ? 'bg-orange-950/20 hover:bg-orange-950/40 border-orange-500/35 text-orange-400'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
                disabled={!activeAlertNote}
                id="tray-action-postpone-btn"
                title="Pospone el temporizador de alerta actual 30s directamente desde el fondo"
              >
                <Clock size={14} className="stroke-[2.5]" />
                <span className="font-mono">🕒 +30s / +1m</span>
              </button>

            </div>

          </div>
        </div>
      )}
    </>
  );
}
