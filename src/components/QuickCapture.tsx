import React, { useState, useEffect, useRef } from 'react';
import { Note, CategoryType, Folder } from '../types';
import { suggestCategory, detectSimilarNote } from '../utils';
import { Sparkles, Save, Clock, Trash2, HelpCircle, AlertTriangle, Play } from 'lucide-react';

interface QuickCaptureProps {
  onSaveNote: (keywords: string[], category: CategoryType, delaySeconds: number | null) => void;
  existingNotes: Note[];
  folders: Folder[];
}

export default function QuickCapture({ onSaveNote, existingNotes, folders }: QuickCaptureProps) {
  const [currentWord, setCurrentWord] = useState('');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | null>(null);
  const [panicSeconds, setPanicSeconds] = useState<number | null>(null); // null means disabled
  const [showInsiteTip, setShowInsiteTip] = useState(true);

  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus input when the tab loads
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  // Handle adding current word to the keywords list
  const handleAddKeyword = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const word = currentWord.trim();
    if (word) {
      // Split by commas optionally if they brain dump multiple separated by commas
      const words = word.split(',').map(w => w.trim()).filter(Boolean);
      setKeywords(prev => [...prev, ...words]);
      setCurrentWord('');
    }
    // Maintain focus
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Add on space if they input just one word, or on comma, or Enter
    if (e.key === ',' || e.key === ';') {
      e.preventDefault();
      handleAddKeyword();
    }
  };

  // Smart suggestions
  const autoSuggestedCategory = suggestCategory(keywords);
  // Default to auto-suggested unless the user manually selected something
  const activeCategory = selectedCategory || autoSuggestedCategory;

  // Real-time similarity warning
  const duplicateWarning = detectSimilarNote(keywords, existingNotes);

  const handleSave = () => {
    if (keywords.length === 0) return;
    onSaveNote(keywords, activeCategory, panicSeconds);
    // Reset state
    setKeywords([]);
    setCurrentWord('');
    setSelectedCategory(null);
    setPanicSeconds(null);
    
    // Maintain focus
    setTimeout(() => {
      if (inputRef.current) inputRef.current.focus();
    }, 50);
  };

  const removeKeyword = (index: number) => {
    setKeywords(prev => prev.filter((_, i) => i !== index));
  };

  const handleClearAll = () => {
    setKeywords([]);
    setCurrentWord('');
    setSelectedCategory(null);
    setPanicSeconds(null);
    if (inputRef.current) inputRef.current.focus();
  };

  const quickPanicTimes = [
    { label: '15s ⚡', val: 15 },
    { label: '30s 🕒', val: 30 },
    { label: '1min ⏳', val: 60 },
    { label: '5min 🚨', val: 300 }
  ];

  return (
    <div id="quick-capture-panel" className="flex flex-col gap-5 max-w-lg mx-auto w-full px-2" role="region" aria-label="Captura Rápida">
      
      {/* Zero friction Brain-dump header */}
      <div className="flex justify-between items-center bg-zinc-900/60 p-4 rounded-xl border border-zinc-800/80">
        <div>
          <h2 className="text-lg font-bold text-orange-electric tracking-tight flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-electric animate-pulse"></span>
            Vuelque de Memoria de Trabajo
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">Captura radical e instantánea. Sin filtros.</p>
        </div>
        <button 
          onClick={handleClearAll}
          className="text-zinc-500 hover:text-red-400 transition-colors p-2 rounded-lg hover:bg-zinc-800"
          title="Limpiar captura actual"
          id="btn-clear-brain-dump"
        >
          <Trash2 size={18} />
        </button>
      </div>

      {/* Real-time ADHD Help advice */}
      {showInsiteTip && (
        <div className="bg-zinc-900/40 border-l-2 border-blue-neon p-3 rounded-r-xl relative flex gap-2">
          <div className="text-blue-neon mt-0.5 flex-shrink-0">
            <Sparkles size={16} />
          </div>
          <div>
            <p className="text-xs text-zinc-300 leading-relaxed font-medium">
              Escribe cualquier palabra, concepto o recordatorio rápido y pulsa <kbd className="bg-zinc-800 px-1 py-0.5 rounded text-zinc-300 font-mono text-[10px]">Enter</kbd> o <kbd className="bg-zinc-800 px-1 py-0.5 rounded text-zinc-300 font-mono text-[10px]">,</kbd>. Vierte ideas consecutivas sin ordenarse aún. ¡Velocidad radical!
            </p>
          </div>
          <button 
            onClick={() => setShowInsiteTip(false)}
            className="absolute top-1 right-2 text-zinc-500 hover:text-zinc-300 text-xs"
            id="close-tip-btn"
          >
            ×
          </button>
        </div>
      )}

      {/* Input Form Area */}
      <form onSubmit={handleAddKeyword} className="flex flex-col gap-3">
        <label htmlFor="rapid-keyword-input" className="sr-only">Escribe una palabra clave y presiona enter</label>
        <div className="relative">
          <input
            id="rapid-keyword-input"
            ref={inputRef}
            type="text"
            value={currentWord}
            onChange={(e) => setCurrentWord(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Escribe palabra clave + enter..."
            className="w-full bg-zinc-950 text-white rounded-xl border-2 border-zinc-800 focus:border-orange-electric focus:outline-none py-3.5 pl-4 pr-12 font-mono text-base placeholder-zinc-600 transition-all shadow-md focus:shadow-[0_0_15px_rgba(255,107,53,0.15)]"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
          />
          <button
            type="submit"
            className="absolute right-2 top-2 h-9 w-9 flex items-center justify-center rounded-lg bg-orange-electric hover:bg-orange-600 text-black font-semibold text-sm transition-colors"
            id="add-word-btn"
          >
            ⏎
          </button>
        </div>
      </form>

      {/* Keywords Buffer (Active list in progress) */}
      <div className="min-h-[90px] bg-zinc-950/80 rounded-2xl border border-zinc-900 p-3 flex flex-wrap gap-2.5 items-center align-top relative">
        {keywords.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center text-zinc-600 font-mono text-xs pointer-events-none gap-2">
            <span>[Vacío. Esperando descarga mental]</span>
          </div>
        ) : (
          keywords.map((key, index) => (
            <div 
              key={index} 
              className="inline-flex items-center gap-1.5 bg-orange-electric/10 border border-orange-electric/30 text-orange-electric font-medium font-mono text-sm px-3 py-1.5 rounded-full select-none"
            >
              <span>{key}</span>
              <button 
                type="button" 
                onClick={() => removeKeyword(index)} 
                className="hover:text-white text-orange-electric/60 hover:bg-orange-electric/20 rounded-full w-4 h-4 flex items-center justify-center text-xs ml-0.5"
                title="Quitar palabra clave"
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>

      {/* Real-time DUPLICATE AND THINKING LOOP WARNING */}
      {duplicateWarning && (
        <div className="bg-red-950/40 border border-red-500/40 p-3 rounded-xl flex items-start gap-2.5 animate-pulse" id="duplicate-warning-box">
          <AlertTriangle className="text-orange-electric flex-shrink-0 mt-0.5" size={18} />
          <div className="flex-1">
            <h4 className="text-xs font-bold text-orange-electric uppercase tracking-wider font-mono">¡Bucle de Pensamiento Detectado!</h4>
            <p className="text-xs text-zinc-300 mt-0.5">
              Ya habías anotado algo similar anteriormente: <span className="text-white underline font-bold font-mono">"{duplicateWarning.matchingKeyword}"</span>. ¿Es necesario repetirlo o estamos en un bucle mental?
            </p>
          </div>
        </div>
      )}

      {/* Suggested categories list */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest font-mono">Clasificación Dinámica Sugerida:</span>
        <div className="grid grid-cols-2 gap-2">
          {folders.map(folder => {
            const isAutoSuggested = autoSuggestedCategory === folder.name;
            const isManuallySelected = selectedCategory === folder.name;
            const isCurrentlyActive = selectedCategory ? isManuallySelected : isAutoSuggested;

            return (
              <button
                key={folder.name}
                type="button"
                onClick={() => setSelectedCategory(folder.name)}
                id={`cat-select-${folder.name.replace(/\s+/g, '-').toLowerCase()}`}
                className={`flex items-center gap-2 p-2.5 rounded-xl border text-left font-sans text-xs transition-all relative overflow-hidden ${
                  isCurrentlyActive 
                    ? `bg-zinc-900 border-[2px] border-[${folder.color}] text-[${folder.color}] shadow-md shadow-zinc-950/60`
                    : 'bg-zinc-900/40 border-zinc-800/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-300'
                }`}
                style={{ 
                  borderColor: isCurrentlyActive ? folder.color : undefined,
                  color: isCurrentlyActive ? folder.color : undefined
                }}
              >
                <span className="text-xs">{folder.icon}</span>
                <div className="flex flex-col">
                  <span className="font-bold">{folder.name}</span>
                  {isAutoSuggested && !selectedCategory && (
                    <span 
                      className="text-[9px] uppercase tracking-wider font-mono select-none"
                      style={{ color: folder.color }}
                    >
                      ★ Auto-Sugerido
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* SHORT-LOOP PANIC EMERGENCY REMINDER SELECTOR */}
      <div className="bg-zinc-900/60 border border-zinc-800 p-4 rounded-2xl flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5 font-mono">
            <Clock size={14} className="text-blue-neon" />
            Control de Pánico (Bucle Corto)
          </label>
          <span className="text-[10px] text-zinc-500 font-mono">Evita que tu cerebro divague</span>
        </div>
        <p className="text-[11px] text-zinc-400 leading-relaxed">
          Si te distraes fácilmente, la app lanzará una alerta intrusiva intermitente en el plazo indicado para devolverte al presente.
        </p>
        <div className="grid grid-cols-5 gap-1.5 mt-1">
          <button
            type="button"
            onClick={() => setPanicSeconds(null)}
            className={`py-2 px-1 rounded-lg text-[10px] font-mono font-bold text-center transition-all ${
              panicSeconds === null 
                ? 'bg-zinc-800 border border-zinc-600 text-zinc-300'
                : 'bg-zinc-950 border border-zinc-900 text-zinc-600 hover:text-zinc-500 hover:border-zinc-800'
            }`}
            id="panic-off"
          >
            OFF
          </button>
          {quickPanicTimes.map((item) => (
            <button
              key={item.val}
              type="button"
              onClick={() => setPanicSeconds(item.val)}
              className={`py-2 px-1 rounded-lg text-[10px] font-mono font-bold text-center transition-all ${
                panicSeconds === item.val
                  ? 'bg-gradient-to-r from-orange-electric to-yellow-500 text-black border border-orange-electric shadow-lg'
                  : 'bg-zinc-950 border border-zinc-900 text-zinc-400 hover:text-zinc-200 hover:border-zinc-800'
              }`}
              id={`panic-select-${item.val}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Save Action Bar */}
      <button
        onClick={handleSave}
        disabled={keywords.length === 0}
        type="button"
        id="btn-save-note"
        className={`w-full py-4 px-6 rounded-2xl font-bold text-base tracking-wide flex items-center justify-center gap-2.5 shadow-xl transition-all h-14 ${
          keywords.length === 0 
            ? 'bg-zinc-850 text-zinc-600 border border-zinc-900/60 cursor-not-allowed'
            : 'bg-gradient-to-r from-orange-electric hover:from-orange-600 to-lime-green hover:to-lime-600 text-black font-extrabold active:scale-95 cursor-pointer shadow-[0_0_20px_rgba(255,107,53,0.3)]'
        }`}
      >
        <Save size={20} />
        SALVAR EN MEMORIA DE TRABAJO
        {panicSeconds && (
          <span className="bg-black/30 text-white font-mono text-[10px] px-2 py-0.5 rounded-full ml-1 animate-pulse">
            + ALERTA {panicSeconds}s
          </span>
        )}
      </button>

    </div>
  );
}
