import React, { useState, useEffect, useRef } from 'react';
import { Note, CategoryType, Folder } from './types';
import QuickCapture from './components/QuickCapture';
import MyWarehouse from './components/MyWarehouse';
import CalendarView from './components/CalendarView';
import PanicFlashNotification from './components/PanicFlashNotification';
import AssistantControl from './components/AssistantControl';
import { Zap, Archive, Calendar as CalendarIcon, Flame, AlertTriangle, Bell, Smartphone, Settings, X, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const FOLDERS: Folder[] = [
  { name: 'Ideas Locas', icon: '💡', color: '#FF6B35', description: 'Ocurrencias espontáneas y ráfagas creadivas.' },
  { name: 'Consultas/Chats', icon: '💬', color: '#00E5FF', description: 'Búsquedas de internet, dudas o chats pendientes.' },
  { name: 'Tareas del Día', icon: '✅', color: '#AEEA00', description: 'Actividades obligatorias para conquistar hoy.' },
  { name: 'Compras', icon: '🛒', color: '#FF2A85', description: 'Artículos a adquirir, comida o pendientes.' },
  { name: 'General', icon: '📁', color: '#94A3B8', description: 'Elementos capturados de forma ultra-rápida.' }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'Captura Rápida' | 'Mi Almacén' | 'Calendario'>('Captura Rápida');
  const [notes, setNotes] = useState<Note[]>([]);
  const [streak, setStreak] = useState<number>(0);
  const [lastCompletedDate, setLastCompletedDate] = useState<string | null>(null);
  const [activePanicNote, setActivePanicNote] = useState<Note | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  
  // Assistant States
  const [isAssistantEnabled, setIsAssistantEnabled] = useState<boolean>(() => {
    return localStorage.getItem('adhd_assistant_enabled') === 'true';
  });
  const [showPermissionWizard, setShowPermissionWizard] = useState<boolean>(false);
  const [showFloatingOverlay, setShowFloatingOverlay] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  
  const firedNotificationsRef = useRef<Set<string>>(new Set());

  // Dispatch Native Android/OS Notification with actions
  const dispatchNativeNotification = (note: Note) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      const title = `🚨 Emergencia Cognitiva TDAH`;
      const options: any = {
        body: `¡Atención! Regresa al hilo: ${note.keywords.join(' ➔ ')}`,
        tag: note.id,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        vibrate: [200, 100, 200, 100, 400],
        requireInteraction: true,
        silent: false,
        data: {
          noteId: note.id,
          appUrl: window.location.origin
        },
        actions: isAssistantEnabled ? [
          { action: 'complete', title: '✅ ¡Ya lo hice!' },
          { action: 'postpone_30s', title: '🕒 Po. 30s' },
          { action: 'postpone_1m', title: '⏳ Po. 1m' }
        ] : []
      };

      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then(reg => {
          reg.showNotification(title, options);
        }).catch(() => {
          new Notification(title, options);
        });
      } else {
        new Notification(title, options);
      }
    }
  };

  // Dispatch real floating notification shade under requireInteraction = true (Persistente)
  const dispatchPersistentNotificationBar = () => {
    if ('Notification' in window && Notification.permission === 'granted' && isAssistantEnabled) {
      const title = `🔊 TDAH ZERO (Asistente Fijo)`;
      const options: any = {
        body: `Asistente de Barra Fija activo. Toca para abrir Captura Flotante rápida.`,
        tag: 'tdah_zero_persistent_assistant_bar',
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        silent: true,
        requireInteraction: true,
        actions: [
          { action: 'capture_flash', title: '⚡ Captura Flash' },
          { action: 'complete_active', title: '✅ Hecho' },
          { action: 'postpone_active_30s', title: '🕒 +30s' }
        ]
      };
      
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then(reg => {
          reg.showNotification(title, options);
        });
      }
    }
  };

  const clearAllNativeNotifications = () => {
    if ('serviceWorker' in navigator && 'Notification' in window) {
      navigator.serviceWorker.ready.then(reg => {
        reg.getNotifications().then(notifications => {
          notifications.forEach(n => {
            n.close();
          });
        });
      });
    }
  };

  // Check URL query parameters and pending overdue timers
  const checkUrlParamsAndPendingOverdue = (currentNotes: Note[]) => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const triggerId = params.get('triggerPanic');

    if (action && triggerId) {
      if (action === 'complete' || action === 'complete_active') {
        setTimeout(() => handleToggleComplete(triggerId), 100);
      } else if (action === 'postpone_30s' || action === 'postpone_active_30s') {
        setTimeout(() => handlePostponePanic(triggerId, 30), 100);
      } else if (action === 'postpone_1m') {
        setTimeout(() => handlePostponePanic(triggerId, 60), 100);
      } else if (action === 'capture_flash') {
        setShowFloatingOverlay(true);
      }
      
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
      return;
    }

    // 1. Check URL query trigger if launched/focused from notification click
    if (triggerId) {
      const match = currentNotes.find(n => n.id === triggerId);
      if (match && !match.completed) {
        setActivePanicNote(match);
        setActiveTab('Captura Rápida');
        // Clean URL params so refreshes don't auto-popup
        const newUrl = window.location.pathname;
        window.history.replaceState({}, document.title, newUrl);
        return;
      }
    }

    // 2. Scan if any other panic trigger time has already matured while app was closed
    const now = Date.now();
    const overdue = currentNotes.find(note => 
      !note.completed && 
      note.panicTriggeredAt !== null && 
      now >= note.panicTriggeredAt
    );
    if (overdue) {
      if (!activePanicNote || activePanicNote.id !== overdue.id) {
        setActivePanicNote(overdue);
        setActiveTab('Captura Rápida');
      }
    }
  };

  // 1. Initial Load and service worker / notification permission setup
  useEffect(() => {
    try {
      const storedNotes = localStorage.getItem('adhd_working_memory_notes');
      let loadedNotes: Note[] = [];
      if (storedNotes) {
        loadedNotes = JSON.parse(storedNotes);
        setNotes(loadedNotes);
      }

      const storedStreak = localStorage.getItem('adhd_focus_streak');
      if (storedStreak) {
        setStreak(parseInt(storedStreak, 10));
      }

      const storedLastDate = localStorage.getItem('adhd_last_streak_date');
      if (storedLastDate) {
        setLastCompletedDate(storedLastDate);
      }

      // Check URL and backlog after loaded
      setTimeout(() => {
        checkUrlParamsAndPendingOverdue(loadedNotes);
      }, 300);

    } catch (e) {
      console.error("Error loading LocalStorage state", e);
    }

    // Check notification permissions
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }

    // Register PWA service worker with support for notificationclick focus/open
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then(reg => {
          console.log('PWA Service Worker listo y registrado:', reg);
        })
        .catch(err => {
          console.error('Error al registrar Service Worker:', err);
        });
    }
  }, []);

  // Sync of permanent background tray with toggled states
  useEffect(() => {
    if (isAssistantEnabled) {
      const timer = setTimeout(() => {
        dispatchPersistentNotificationBar();
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      clearAllNativeNotifications();
    }
  }, [isAssistantEnabled]);

  // 1.1 Listen to communication from Service Worker (sw.js)
  useEffect(() => {
    const handleServiceWorkerMessage = (event: MessageEvent) => {
      if (!event.data) return;

      if (event.data.type === 'TRIGGER_PANIC') {
        const id = event.data.noteId;
        const targetNote = notes.find(n => n.id === id);
        if (targetNote && !targetNote.completed) {
          setActivePanicNote(targetNote);
          setActiveTab('Captura Rápida');
        }
      } else if (event.data.type === 'NOTIFICATION_ACTION') {
        const { noteId, action } = event.data;
        const targetId = noteId || (activePanicNote ? activePanicNote.id : (notes.find(n => !n.completed && n.panicTriggeredAt !== null)?.id));
        
        if (targetId) {
          if (action === 'complete' || action === 'complete_active') {
            handleToggleComplete(targetId);
          } else if (action === 'postpone_30s' || action === 'postpone_active_30s') {
            handlePostponePanic(targetId, 30);
          } else if (action === 'postpone_1m') {
            handlePostponePanic(targetId, 60);
          }
        }
        
        if (action === 'capture_flash') {
          setShowFloatingOverlay(true);
        }
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage);
    }
    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleServiceWorkerMessage);
      }
    };
  }, [notes, activePanicNote]);

  // 1.2 Monitor document visibility to re-evaluate elapses instantly when app gains focus
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkUrlParamsAndPendingOverdue(notes);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [notes, activePanicNote]);

  // 2. Synchronize whenever notes changes
  const saveNotesToStorage = (updatedNotes: Note[]) => {
    setNotes(updatedNotes);
    localStorage.setItem('adhd_working_memory_notes', JSON.stringify(updatedNotes));
  };

  // 3. Keep ticking to evaluate Short-Loop Panic Timers with offline/minimized fallback
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const triggered = notes.find(note => 
        !note.completed && 
        note.panicTriggeredAt !== null && 
        now >= note.panicTriggeredAt
      );

      if (triggered) {
        if (document.visibilityState === 'visible') {
          // Foreground -> Display giant overlay
          if (!activePanicNote || activePanicNote.id !== triggered.id) {
            setActivePanicNote(triggered);
          }
        } else {
          // Background/Minimized -> Dispatch native push notification exactly once per trigger
          if (!firedNotificationsRef.current.has(triggered.id)) {
            firedNotificationsRef.current.add(triggered.id);
            dispatchNativeNotification(triggered);
          }
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [notes, activePanicNote, isAssistantEnabled]);

  const handleToggleAssistant = (checked: boolean) => {
    if (checked) {
      setShowPermissionWizard(true);
    } else {
      setIsAssistantEnabled(false);
      localStorage.setItem('adhd_assistant_enabled', 'false');
      clearAllNativeNotifications();
    }
  };

  const handleAcceptPermissions = () => {
    setShowPermissionWizard(false);
    setIsAssistantEnabled(true);
    localStorage.setItem('adhd_assistant_enabled', 'true');
    
    if ('Notification' in window) {
      Notification.requestPermission().then(perm => {
        setNotificationPermission(perm);
        if (perm === 'granted') {
          try {
            const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
            if (AudioCtx) {
              const ctx = new AudioCtx();
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.frequency.setValueAtTime(880, ctx.currentTime);
              gain.gain.setValueAtTime(0.04, ctx.currentTime);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start();
              osc.stop(ctx.currentTime + 0.15);
            }
          } catch (e) {}
        }
      });
    }
  };

  // Save new note captured with SPEED Radical option
  const handleSaveNote = (keywords: string[], category: CategoryType, delaySeconds: number | null) => {
    const todayStr = new Date().toISOString().split('T')[0];
    
    const newNote: Note = {
      id: 'note_' + Math.random().toString(36).substr(2, 9),
      keywords,
      category,
      createdAt: new Date().toISOString(),
      completed: false,
      completedAt: null,
      assignedDate: category === 'Tareas del Día' ? todayStr : null, // Auto-assign to today for Tareas del Día!
      panicTimer: delaySeconds,
      panicTriggeredAt: delaySeconds ? Date.now() + (delaySeconds * 1000) : null
    };

    const nextNotes = [newNote, ...notes];
    saveNotesToStorage(nextNotes);
    
    // Play a tiny focus-acknowledgement ping
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      }
    } catch (e) {}
  };

  // Check / uncheck note compliance and trigger dopamine update
  const handleToggleComplete = (id: string) => {
    const nowStr = new Date().toISOString().split('T')[0];
    const isNowCompleted = notes.some(n => n.id === id && !n.completed);

    const updated = notes.map(note => {
      if (note.id === id) {
        const nextCompleted = !note.completed;
        return {
          ...note,
          completed: nextCompleted,
          completedAt: nextCompleted ? new Date().toISOString() : null,
          // If resolved, remove the active panic loop
          panicTriggeredAt: nextCompleted ? null : note.panicTriggeredAt
        };
      }
      return note;
    });

    saveNotesToStorage(updated);

    // If a panic alert was active and is resolved, dismiss overlay
    if (activePanicNote && activePanicNote.id === id && isNowCompleted) {
      setActivePanicNote(null);
    }

    // Evaluate focus streak validation
    // Increase streak if we completed a task today and haven't updated streak today
    if (isNowCompleted && lastCompletedDate !== nowStr) {
      const newStreak = streak + 1;
      setStreak(newStreak);
      setLastCompletedDate(nowStr);
      localStorage.setItem('adhd_focus_streak', String(newStreak));
      localStorage.setItem('adhd_last_streak_date', nowStr);
    }
  };

  const handleDeleteNote = (id: string) => {
    const updated = notes.filter(n => n.id !== id);
    saveNotesToStorage(updated);
    if (activePanicNote && activePanicNote.id === id) {
      setActivePanicNote(null);
    }
  };

  // High-friction loss: quick postpone action
  const handlePostponeNote = (id: string) => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const updated = notes.map(note => {
      if (note.id === id) {
        return { ...note, assignedDate: tomorrowStr };
      }
      return note;
    });
    saveNotesToStorage(updated);

    // Alert feedback
    if (activePanicNote && activePanicNote.id === id) {
      setActivePanicNote(null);
    }
  };

  const handleAssignToDate = (id: string, dateStr: string) => {
    const updated = notes.map(note => {
      if (note.id === id) {
        return { ...note, assignedDate: dateStr };
      }
      return note;
    });
    saveNotesToStorage(updated);
  };

  const handleRemoveDate = (id: string) => {
    const updated = notes.map(note => {
      if (note.id === id) {
        return { ...note, assignedDate: null };
      }
      return note;
    });
    saveNotesToStorage(updated);
  };

  // Triggered when user selects a Postpone option in Panic Overlay
  const handlePostponePanic = (id: string, seconds: number) => {
    const updated = notes.map(note => {
      if (note.id === id) {
        return {
          ...note,
          panicTimer: seconds,
          panicTriggeredAt: Date.now() + (seconds * 1000)
        };
      }
      return note;
    });
    saveNotesToStorage(updated);
    setActivePanicNote(null);
  };

  const requestNotificationPermission = () => {
    if ('Notification' in window) {
      Notification.requestPermission().then(perm => {
        setNotificationPermission(perm);
        if (perm === 'granted') {
          // Play a friendly chime to celebrate and verify audio activation
          try {
            const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
            if (AudioCtx) {
              const ctx = new AudioCtx();
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.frequency.setValueAtTime(880, ctx.currentTime);
              gain.gain.setValueAtTime(0.04, ctx.currentTime);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start();
              osc.stop(ctx.currentTime + 0.15);
            }
          } catch (e) {}
        }
      });
    } else {
      alert("Tu dispositivo o navegador no admite notificaciones locales.");
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg text-zinc-100 flex flex-col justify-between" id="app-root-container">
      
      {/* Absolute top minimal status bar to keep clean UI and focus */}
      <header className="w-full bg-zinc-950/80 border-b border-zinc-900/40 py-3.5 px-4 sticky top-0 z-30 backdrop-blur-md">
        <div className="max-w-lg mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="text-xl">⚡</span>
            <h1 className="text-sm font-black tracking-tight font-sans text-zinc-100">
              Captura <span className="text-orange-electric">TDAH</span>
            </h1>
          </div>
          
          <div className="flex items-center gap-3">
            {streak > 0 && (
              <div className="flex items-center gap-1 bg-orange-electric/10 text-orange-electric px-2.5 py-0.5 rounded-full text-[9px] font-extrabold font-mono border border-orange-electric/20 animate-pulse">
                <Flame size={10} className="fill-orange-electric" />
                <span>{streak}D</span>
              </div>
            )}
            <button
              onClick={() => setShowSettingsModal(true)}
              className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-xl transition-all duration-200 focus:outline-none flex items-center justify-center border border-zinc-800/40 shadow-sm cursor-pointer"
              id="btn-open-settings"
              title="Configuración del Sistema"
            >
              <Settings size={18} className="text-zinc-400 hover:text-white" />
            </button>
          </div>
        </div>
      </header>

      {/* Primary Display Content Container */}
      <main className="flex-1 w-full max-w-lg mx-auto px-1 py-5 pb-24 overflow-y-auto">
        
        {activeTab === 'Captura Rápida' && (
          <QuickCapture 
            onSaveNote={handleSaveNote} 
            existingNotes={notes} 
            folders={FOLDERS} 
          />
        )}
        {activeTab === 'Mi Almacén' && (
          <MyWarehouse 
            notes={notes} 
            folders={FOLDERS} 
            onToggleComplete={handleToggleComplete} 
            onDeleteNote={handleDeleteNote}
            onAssignToDate={handleAssignToDate}
          />
        )}
        {activeTab === 'Calendario' && (
          <CalendarView 
            notes={notes} 
            onToggleComplete={handleToggleComplete}
            onPostponeToTomorrow={handlePostponeNote}
            onRemoveDate={handleRemoveDate}
            streak={streak}
          />
        )}

        {/* PERSISTENT SUB-HANDLER RENDERS PERSISTENT INTERACTIONS */}
        <AssistantControl 
          isAssistantEnabled={isAssistantEnabled}
          notes={notes}
          folders={FOLDERS}
          onSaveNote={handleSaveNote}
          onToggleComplete={handleToggleComplete}
          onPostponePanic={handlePostponePanic}
          showPermissionWizard={showPermissionWizard}
          setShowPermissionWizard={setShowPermissionWizard}
          showFloatingOverlay={showFloatingOverlay}
          setShowFloatingOverlay={setShowFloatingOverlay}
          handleToggleAssistant={handleToggleAssistant}
          handleAcceptPermissions={handleAcceptPermissions}
        />
      </main>

      {/* SYSTEM CONFIGURATION MODAL / OVERLAY */}
      <AnimatePresence>
        {showSettingsModal && (
          <div 
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 shadow-xl"
            id="settings-modal-backdrop"
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 max-w-md w-full shadow-[0_15px_40px_rgba(0,0,0,0.8)] flex flex-col gap-5 text-left"
              id="settings-modal-box"
            >
              {/* Header */}
              <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <Settings size={18} className="text-orange-electric" />
                  <h2 className="text-sm font-black text-zinc-100 uppercase tracking-widest font-mono">
                    Configuración del Sistema
                  </h2>
                </div>
                <button 
                  onClick={() => setShowSettingsModal(false)}
                  className="text-zinc-400 hover:text-white rounded-lg p-1.5 hover:bg-zinc-800 transition-colors cursor-pointer"
                  id="btn-close-settings-modal"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Master Switches & Controls */}
              <div className="flex flex-col gap-4">
                
                {/* 1. ASSISTANT MASTER SWITCH */}
                <div className="bg-zinc-950/60 border border-zinc-800/80 rounded-2xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-neon/10 text-blue-neon flex items-center justify-center flex-shrink-0 border border-blue-neon/20 shadow-[0_0_15px_rgba(0,229,255,0.1)]">
                        <Smartphone size={20} className="text-blue-neon" />
                      </div>
                      <div>
                        <h3 className="text-xs font-black text-zinc-100 uppercase tracking-wider font-mono">Modo Asistente Fijo</h3>
                        <p className="text-[10px] text-zinc-400 mt-0.5 leading-snug">
                          Barra permanente en segundo plano. Fricción Absoluta Cero.
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        const targetState = !isAssistantEnabled;
                        if (targetState) {
                          setShowPermissionWizard(true);
                        } else {
                          setIsAssistantEnabled(false);
                          localStorage.setItem('adhd_assistant_enabled', 'false');
                          clearAllNativeNotifications();
                        }
                      }}
                      className={`relative inline-flex h-6.5 w-12 items-center rounded-full transition-colors duration-300 focus:outline-none cursor-pointer ${
                        isAssistantEnabled ? 'bg-blue-neon' : 'bg-zinc-800'
                      }`}
                      id="modal-toggle-assistant-switch"
                      aria-label="Alternar modo de asistente permanente"
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-black transition-transform duration-300 ${
                          isAssistantEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 mt-1 border-t border-zinc-900 pt-2 text-[10px] text-zinc-500 font-mono">
                    <span className={`w-2 h-2 rounded-full ${isAssistantEnabled ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-700'}`}></span>
                    <span>Estado: {isAssistantEnabled ? 'ASISTENTE DE FONDO ACTIVO' : 'Inactivo'}</span>
                  </div>
                </div>

                {/* 2. EXPLICIT PERMISSION MATRIX */}
                <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800/60 flex flex-col gap-3">
                  <h4 className="text-[10px] font-black text-zinc-400 font-mono tracking-wider uppercase">Matriz de Permisos Android Requeridos</h4>
                  
                  {/* Notification Perm Row */}
                  <div className="flex items-center justify-between bg-zinc-900/50 p-2.5 rounded-xl border border-zinc-800/40">
                    <div className="flex items-center gap-2">
                      <Bell size={14} className={notificationPermission === 'granted' ? 'text-emerald-400' : 'text-orange-electric'} />
                      <div>
                        <p className="text-[11px] font-bold text-zinc-200">Alertas y Notificaciones</p>
                        <p className="text-[9px] text-zinc-500 font-mono uppercase">
                          {notificationPermission === 'granted' ? 'Permitido 🟢' : notificationPermission === 'denied' ? 'Bloqueado 🔴' : 'Pendiente 🟡'}
                        </p>
                      </div>
                    </div>
                    {notificationPermission !== 'granted' ? (
                      <button
                        onClick={requestNotificationPermission}
                        className="bg-orange-electric hover:bg-orange-600 text-black font-extrabold text-[9px] px-2.5 py-1.5 rounded-lg font-mono uppercase tracking-wider cursor-pointer"
                        id="btn-settings-grant-notifications"
                      >
                        Autorizar
                      </button>
                    ) : (
                      <div className="bg-emerald-950 border border-emerald-500/20 text-emerald-400 text-[9px] font-mono px-2 py-1 rounded-lg">
                        Activo
                      </div>
                    )}
                  </div>

                  {/* Overlay Perm Row */}
                  <div className="flex items-center justify-between bg-zinc-900/50 p-2.5 rounded-xl border border-zinc-800/40">
                    <div className="flex items-center gap-2">
                      <Zap size={14} className={isAssistantEnabled ? 'text-blue-neon' : 'text-zinc-500'} />
                      <div>
                        <p className="text-[11px] font-bold text-zinc-200">Superposición de Pantalla</p>
                        <p className="text-[9px] text-zinc-500 font-mono uppercase">
                          {isAssistantEnabled ? 'Autorizado (Simulado)' : 'Desactivado'}
                        </p>
                      </div>
                    </div>
                    {!isAssistantEnabled ? (
                      <button
                        onClick={() => setShowPermissionWizard(true)}
                        className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-extrabold text-[9px] px-2.5 py-1.5 rounded-lg font-mono uppercase cursor-pointer"
                        id="btn-settings-wizard-overlay"
                      >
                        Configurar
                      </button>
                    ) : (
                      <div className="bg-blue-950 border border-blue-500/20 text-blue-neon text-[9px] font-mono px-2 py-1 rounded-lg">
                        Activo
                      </div>
                    )}
                  </div>
                </div>

                {/* Info Tip about zero clutter */}
                <div className="bg-zinc-950/40 p-3 rounded-xl border border-zinc-900 text-[10px] text-zinc-400 leading-relaxed font-sans flex items-start gap-2.5">
                  <Shield size={14} className="text-blue-neon flex-shrink-0 mt-0.5" />
                  <p>
                    Para respetar tu <strong className="text-zinc-100">foco de idea rápida TDAH</strong>, este panel se configura una sola vez. La pantalla de captura se mantiene al 100% libre de distractores.
                  </p>
                </div>

              </div>

              {/* Accept & Return Button */}
              <button
                onClick={() => setShowSettingsModal(false)}
                className="w-full bg-blue-neon hover:bg-cyan-400 active:scale-95 text-black font-extrabold text-xs py-3 rounded-xl transition-all font-mono uppercase tracking-wider text-center cursor-pointer mt-1"
                id="btn-settings-save"
              >
                Volver a la Captura
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* BOTTOM RADICAL SIMPLICITY TABS PANEL */}
      <nav 
        className="fixed bottom-0 left-0 right-0 bg-zinc-950/95 border-t border-zinc-900 shadow-[0_-5px_20px_rgba(0,0,0,0.8)] z-40 py-2.5 backdrop-blur-md"
        id="bottom-tab-navigation"
        aria-label="Menú principal inferior"
      >
        <div className="max-w-lg mx-auto flex justify-around items-center px-4">
          
          {/* TAB 1: CAPTURA RÁPIDA */}
          <button
            onClick={() => setActiveTab('Captura Rápida')}
            id="tab-quick-capture"
            className={`flex flex-col items-center gap-1 transition-all py-1 px-3.5 rounded-xl cursor-pointer ${
              activeTab === 'Captura Rápida' 
                ? 'text-orange-electric font-black bg-orange-electric/5 scale-105' 
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Zap size={21} className={activeTab === 'Captura Rápida' ? 'stroke-[2.5]' : 'stroke-[1.8]'} />
            <span className="text-[10px] font-bold uppercase tracking-wider font-mono">Captura</span>
          </button>

          {/* TAB 2: MI ALMACÉN */}
          <button
            onClick={() => setActiveTab('Mi Almacén')}
            id="tab-my-warehouse"
            className={`flex flex-col items-center gap-1 transition-all py-1 px-3.5 rounded-xl cursor-pointer ${
              activeTab === 'Mi Almacén' 
                ? 'text-blue-neon font-black bg-blue-neon/5 scale-105' 
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Archive size={21} className={activeTab === 'Mi Almacén' ? 'stroke-[2.5]' : 'stroke-[1.8]'} />
            <span className="text-[10px] font-bold uppercase tracking-wider font-mono">Mi Almacén</span>
          </button>

          {/* TAB 3: CALENDARIO */}
          <button
            onClick={() => setActiveTab('Calendario')}
            id="tab-calendar"
            className={`flex flex-col items-center gap-1 transition-all py-1 px-3.5 rounded-xl cursor-pointer ${
              activeTab === 'Calendario' 
                ? 'text-lime-green font-black bg-lime-green/5 scale-105' 
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <CalendarIcon size={21} className={activeTab === 'Calendario' ? 'stroke-[2.5]' : 'stroke-[1.8]'} />
            <span className="text-[10px] font-bold uppercase tracking-wider font-mono">Calendario</span>
          </button>

        </div>
      </nav>

      {/* SHORT-LOOP PANIC COMPULSIVE INTERRUPTING OVERLAY */}
      {activePanicNote && (
        <PanicFlashNotification 
          note={activePanicNote}
          onResolve={handleToggleComplete}
          onPostpone={handlePostponePanic}
        />
      )}

    </div>
  );
}
