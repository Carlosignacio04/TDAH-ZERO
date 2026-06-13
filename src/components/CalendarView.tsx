import React, { useState } from 'react';
import { Note } from '../types';
import { Calendar, AlertCircle, ArrowRight, CheckCircle2, Flame, RefreshCw, CalendarDays, Sparkles } from 'lucide-react';

interface CalendarViewProps {
  notes: Note[];
  onToggleComplete: (id: string) => void;
  onPostponeToTomorrow: (id: string) => void;
  onRemoveDate: (id: string) => void;
  streak: number;
}

export default function CalendarView({ notes, onToggleComplete, onPostponeToTomorrow, onRemoveDate, streak }: CalendarViewProps) {
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
    // Default to today/local date in YYYY-MM-DD
    const local = new Date();
    const offset = local.getTimezoneOffset();
    const adjusted = new Date(local.getTime() - (offset * 60 * 1000));
    return adjusted.toISOString().split('T')[0];
  });

  const [viewType, setViewType] = useState<'semanal' | 'mensual'>('semanal');

  // Helper dates generator
  const getDatesForWeek = () => {
    const dates = [];
    const today = new Date();
    const currentDay = today.getDay(); // 0 is Sun, 1 is Mon...
    // Adjust to start on Monday (1)
    const startOfWeek = new Date(today);
    const distanceToMon = currentDay === 0 ? -6 : 1 - currentDay;
    startOfWeek.setDate(today.getDate() + distanceToMon);

    for (let i = 0; i < 7; i++) {
      const nextDay = new Date(startOfWeek);
      nextDay.setDate(startOfWeek.getDate() + i);
      const year = nextDay.getFullYear();
      const month = String(nextDay.getMonth() + 1).padStart(2, '0');
      const date = String(nextDay.getDate()).padStart(2, '0');
      
      dates.push({
        dayName: nextDay.toLocaleDateString('es-ES', { weekday: 'short' }).substring(0, 2).toUpperCase(),
        dayNum: date,
        fullStr: `${year}-${month}-${date}`,
        isToday: nextDay.toDateString() === today.toDateString()
      });
    }
    return dates;
  };

  const getDatesForMonth = () => {
    const dates = [];
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth(); // current month

    // First day of current month
    const firstDay = new Date(year, month, 1);
    const startDayOfWeek = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1; // Adjust Mon-Start

    // Backfill previous month days to align grid
    const prevMonthEnd = new Date(year, month, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const prevDate = prevMonthEnd - i;
      const prevMonth = month === 0 ? 11 : month - 1;
      const prevYear = month === 0 ? year - 1 : year;
      dates.push({
        dayNum: String(prevDate).padStart(2, '0'),
        fullStr: `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(prevDate).padStart(2, '0')}`,
        isCurrentMonth: false,
        isToday: false
      });
    }

    // Current month days
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      dates.push({
        dayNum: String(i).padStart(2, '0'),
        fullStr: dateStr,
        isCurrentMonth: true,
        isToday: new Date(year, month, i).toDateString() === today.toDateString()
      });
    }

    // Pad end of grid (6 weeks is 42 tiles)
    const remaining = 42 - dates.length;
    for (let i = 1; i <= remaining; i++) {
      const nextMonth = month === 11 ? 0 : month + 1;
      const nextYear = month === 11 ? year + 1 : year;
      dates.push({
        dayNum: String(i).padStart(2, '0'),
        fullStr: `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`,
        isCurrentMonth: false,
        isToday: false
      });
    }

    return dates;
  };

  const todayStr = new Date().toISOString().split('T')[0];

  // 1. PENDIENTES URGENTES (Floating top Alerts for uncompleted past/current tasks)
  // Find all uncompleted notes assigned to the calendar with a date <= today
  const urgentNotes = notes.filter(note => {
    if (note.completed || !note.assignedDate) return false;
    return note.assignedDate <= todayStr;
  });

  // Notes assigned specifically to the selected date
  const selectedDateNotes = notes.filter(note => note.assignedDate === selectedDateStr);

  const activeSelectedNotes = selectedDateNotes.filter(n => !n.completed);
  const completedSelectedNotes = selectedDateNotes.filter(n => n.completed);

  return (
    <div id="calendar-panel" className="flex flex-col gap-5 max-w-lg mx-auto w-full px-2" role="region" aria-label="Calendario y Recordatorios">
      
      {/* FOCUS STREAK & CELEBRATION BOX */}
      <div className="bg-gradient-to-br from-zinc-950 to-zinc-900 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 transform translate-x-3 -translate-y-3 opacity-10">
          <Flame size={120} className="text-orange-electric" />
        </div>
        
        <div className="flex items-center gap-3.5 z-10">
          <div className="relative">
            <div className="w-12 h-12 rounded-2xl bg-orange-electric/15 border border-orange-electric/40 flex items-center justify-center text-orange-electric animate-pulse">
              <Flame size={24} />
            </div>
            {streak > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-lime-green text-black text-[10px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center">
                {streak}
              </span>
            )}
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-zinc-100 flex items-center gap-1">
              Racha de Enfoque Activo
            </h3>
            {streak > 0 ? (
              <p className="text-xs text-orange-electric font-semibold mt-0.5 animate-pulse flex items-center gap-1">
                <Sparkles size={11} />
                ¡Llevas {streak} {streak === 1 ? 'día' : 'días'} completando tus metas!
              </p>
            ) : (
              <p className="text-xs text-zinc-400 mt-0.5">Completa tus actividades de hoy para iniciar tu racha.</p>
            )}
          </div>
        </div>

        <div className="z-10 text-right">
          <span className="text-[10px] font-mono text-zinc-500 uppercase block">Rendimienzo</span>
          <span className="text-xs font-bold text-lime-green block font-mono">
            {notes.filter(n => n.completed).length}/{notes.length} logradas
          </span>
        </div>
      </div>

      {/* PENDIENTES URGENTES ("Fuera de la vista, fuera de la mente") */}
      {urgentNotes.length > 0 && (
        <div className="bg-red-950/30 border border-red-500/40 p-3.5 rounded-2xl flex flex-col gap-2 shadow-lg" id="urgent-alerts-panel">
          <div className="flex items-center gap-1.5">
            <AlertCircle size={15} className="text-orange-electric animate-pulse" />
            <h4 className="text-[11px] font-extrabold text-orange-electric uppercase tracking-wider font-mono">
              ⚠️ PENDIENTES FLOTANTES EN ROJO
            </h4>
          </div>
          <p className="text-[11px] text-zinc-300 leading-normal">
            No caigas en <strong className="text-white">"fuera de la vista, fuera de la mente"</strong>. Tienes <strong className="text-orange-electric">{urgentNotes.length}</strong> pendientes acumulados:
          </p>
          <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto pr-1">
            {urgentNotes.map(note => (
              <div 
                key={note.id}
                className="bg-zinc-950/80 rounded-lg p-2 border border-red-500/20 flex items-center justify-between"
                id={`urgent-item-${note.id}`}
              >
                <div className="flex-1 flex flex-wrap gap-1">
                  {note.keywords.map((k, i) => (
                    <span key={i} className="text-[10px] bg-zinc-900 border border-zinc-800 text-zinc-100 font-mono px-1.5 py-0.5 rounded">
                      {k}
                    </span>
                  ))}
                  <span className="text-[9px] text-red-400/80 font-mono self-center mt-0.5">({note.assignedDate})</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onToggleComplete(note.id)}
                    className="bg-lime-green hover:bg-lime-600 text-black text-[9px] font-bold px-2 py-1 rounded"
                    title="Marcar completada"
                    id={`urgent-solve-${note.id}`}
                  >
                    Hecho
                  </button>
                  <button
                    onClick={() => onPostponeToTomorrow(note.id)}
                    className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[9px] font-mono px-2 py-1 rounded"
                    title="Postponer a mañana"
                    id={`urgent-postpone-${note.id}`}
                  >
                    +1D
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Calendar Grid Selector */}
      <div className="bg-zinc-950/60 p-3 rounded-2xl border border-zinc-900 flex flex-col gap-3">
        
        {/* Toggle & Month Title */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="text-blue-neon" size={16} />
            <span className="text-xs font-bold text-white uppercase font-mono">
              {new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
            </span>
          </div>

          <div className="flex gap-1 bg-zinc-900 p-1 rounded-lg">
            <button
              onClick={() => setViewType('semanal')}
              className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition-colors ${
                viewType === 'semanal' ? 'bg-blue-neon text-black' : 'text-zinc-500 hover:text-zinc-300'
              }`}
              id="view-type-semanal"
            >
              Semanal
            </button>
            <button
              onClick={() => setViewType('mensual')}
              className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition-colors ${
                viewType === 'mensual' ? 'bg-blue-neon text-black' : 'text-zinc-500 hover:text-zinc-300'
              }`}
              id="view-type-mensual"
            >
              Mensual
            </button>
          </div>
        </div>

        {/* Weekly View Rendering (Mon-Sun horizontal track) */}
        {viewType === 'semanal' ? (
          <div className="grid grid-cols-7 gap-1.5" id="weekly-grid">
            {getDatesForWeek().map((date, idx) => {
              const isSelected = date.fullStr === selectedDateStr;
              const hasItems = notes.some(n => n.assignedDate === date.fullStr && !n.completed);
              
              return (
                <button
                  key={idx}
                  onClick={() => setSelectedDateStr(date.fullStr)}
                  id={`weekly-day-${date.fullStr}`}
                  className={`flex flex-col items-center p-2 rounded-xl border text-center transition-all ${
                    isSelected 
                      ? 'bg-zinc-100 border-white text-black font-extrabold scale-105 shadow-md'
                      : date.isToday
                        ? 'bg-blue-neon/15 border-blue-neon text-blue-neon font-semibold'
                        : 'bg-zinc-900/60 border-zinc-950 text-zinc-400 hover:border-zinc-800'
                  }`}
                >
                  <span className={`text-[8px] font-mono uppercase ${isSelected ? 'text-black' : 'text-zinc-500'}`}>
                    {date.dayName}
                  </span>
                  <span className="text-sm font-bold mt-0.5">{date.dayNum}</span>
                  {hasItems && (
                    <span className={`w-1.5 h-1.5 rounded-full mt-1 ${isSelected ? 'bg-black' : 'bg-orange-electric'}`}></span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          /* Monthly Grid View (Mon-Sun compact squares) */
          <div className="flex flex-col gap-1" id="monthly-grid">
            {/* Week Headers */}
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((day, dIdx) => (
                <span key={dIdx} className="text-[9px] font-bold font-mono text-zinc-600">{day}</span>
              ))}
            </div>
            
            <div className="grid grid-cols-7 gap-1">
              {getDatesForMonth().map((date, idx) => {
                const isSelected = date.fullStr === selectedDateStr;
                const hasActives = notes.some(n => n.assignedDate === date.fullStr && !n.completed);
                const hasFinished = notes.some(n => n.assignedDate === date.fullStr && n.completed);

                return (
                  <button
                    key={idx}
                    onClick={() => setSelectedDateStr(date.fullStr)}
                    id={`monthly-day-${date.fullStr}-${idx}`}
                    className={`h-9 w-full rounded flex flex-col items-center justify-center text-center text-xs relative ${
                      isSelected 
                        ? 'bg-white text-black font-extrabold'
                        : date.isToday
                          ? 'bg-blue-neon/20 border border-blue-neon text-blue-neon'
                          : date.isCurrentMonth
                            ? 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                            : 'bg-zinc-950 text-zinc-700 hover:bg-zinc-900'
                    }`}
                  >
                    <span>{parseInt(date.dayNum)}</span>
                    <div className="flex gap-0.5 justify-center mt-0.5 w-full">
                      {hasActives && (
                        <span className={`w-1 h-1 rounded-full ${isSelected ? 'bg-black' : 'bg-orange-electric'}`}></span>
                      )}
                      {hasFinished && !hasActives && (
                        <span className={`w-1 h-1 rounded-full ${isSelected ? 'bg-black' : 'bg-lime-green'}`}></span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Selected Date Summary bar */}
        <div className="text-center text-[10px] font-mono text-zinc-500 bg-zinc-900/40 py-1.5 px-3 rounded-lg flex justify-between">
          <span>Vista focalizada: <strong className="text-zinc-300">{selectedDateStr === todayStr ? 'HOY' : selectedDateStr}</strong></span>
          <button 
            onClick={() => setSelectedDateStr(todayStr)} 
            className="text-blue-neon hover:underline cursor-pointer"
            id="jump-to-today"
          >
            Hoy ⏎
          </button>
        </div>

      </div>

      {/* Selected Date activities list */}
      <div className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest font-mono">
          Actividades del Día
        </h3>

        {selectedDateNotes.length === 0 ? (
          <div className="bg-zinc-950/30 rounded-xl py-8 px-4 text-center border border-zinc-900">
            <CalendarDays className="text-zinc-800 mx-auto mb-1.5" size={24} />
            <p className="text-xs text-zinc-500 font-mono">Ninguna actividad agendada para este día.</p>
            <p className="text-[10px] text-zinc-600 mt-1">Sube al panel de 'Mi Almacén' para agendar bloques de memoria.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            
            {/* Actives first */}
            {activeSelectedNotes.map(note => (
              <div 
                key={note.id}
                id={`calendar-note-item-${note.id}`}
                className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3 flex justify-between items-center transition-colors"
              >
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => onToggleComplete(note.id)}
                    className="text-zinc-500 hover:text-lime-green transition-colors"
                    title="Cumplido"
                    id={`calendar-check-${note.id}`}
                  >
                    <CheckCircle2 size={20} className="hover:border-lime-green" />
                  </button>
                  <div className="flex flex-wrap gap-1 cursor-pointer" onClick={() => onToggleComplete(note.id)}>
                    {note.keywords.map((k, i) => (
                      <span key={i} className="text-xs font-mono bg-zinc-950 border border-zinc-850 px-2 py-0.5 rounded text-zinc-200">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Single-click Postpone button tailored for ADHD friction loss */}
                  <button
                    onClick={() => onPostponeToTomorrow(note.id)}
                    className="text-[10px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-mono px-2 py-1 rounded transition-colors flex items-center gap-0.5"
                    title="Mover a mañana"
                    id={`btn-postpone-quick-${note.id}`}
                  >
                    <span>Mañana</span>
                    <ArrowRight size={10} />
                  </button>
                  <button
                    onClick={() => onRemoveDate(note.id)}
                    className="text-[10px] text-zinc-650 hover:text-zinc-400 font-mono px-1"
                    title="Desvincular del calendario"
                    id={`btn-unassign-quick-${note.id}`}
                  >
                    Quitar
                  </button>
                </div>
              </div>
            ))}

            {/* Completed */}
            {completedSelectedNotes.map(note => (
              <div 
                key={note.id}
                className="bg-zinc-950/40 border border-zinc-900/60 rounded-xl p-3 flex justify-between items-center opacity-65"
              >
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => onToggleComplete(note.id)}
                    className="text-lime-green"
                    title="Reabrir"
                  >
                    <CheckCircle2 size={20} />
                  </button>
                  <div className="flex flex-wrap gap-1">
                    {note.keywords.map((k, i) => (
                      <span key={i} className="text-xs font-mono line-through text-zinc-500 bg-zinc-900 px-2 py-0.5 rounded">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>

                <span className="text-[10px] font-mono text-lime-green">
                  Hecho 🏆
                </span>
              </div>
            ))}

          </div>
        )}
      </div>

    </div>
  );
}
