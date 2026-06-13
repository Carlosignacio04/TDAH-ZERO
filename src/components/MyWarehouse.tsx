import React, { useState } from 'react';
import { Note, CategoryType, Folder } from '../types';
import { FolderHeart, Search, Trophy, CheckSquare, Trash2, Calendar, Square, ArrowUpRight } from 'lucide-react';

interface MyWarehouseProps {
  notes: Note[];
  folders: Folder[];
  onToggleComplete: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onAssignToDate: (id: string, dateStr: string) => void;
}

export default function MyWarehouse({ notes, folders, onToggleComplete, onDeleteNote, onAssignToDate }: MyWarehouseProps) {
  const [selectedFolder, setSelectedFolder] = useState<CategoryType | 'Todos'>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNoteForAssign, setSelectedNoteForAssign] = useState<string | null>(null);
  const [tempDate, setTempDate] = useState('');

  // Filter notes that are active (not completed)
  const activeNotes = notes.filter(n => !n.completed);
  // Filter notes that are completed for the Achievements Log at the bottom
  const achievedNotes = notes.filter(n => n.completed);

  // Apply folder filter & search to active notes
  const filteredActiveNotes = activeNotes.filter(note => {
    const matchesFolder = selectedFolder === 'Todos' || note.category === selectedFolder;
    const matchesSearch = searchQuery.trim() === '' || 
      note.keywords.some(key => key.toLowerCase().includes(searchQuery.toLowerCase())) ||
      note.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFolder && matchesSearch;
  });

  // Helper to count active notes in each category
  const getNoteCount = (category: CategoryType) => {
    return activeNotes.filter(n => n.category === category).length;
  };

  const handleDateAssignSubmit = (id: string) => {
    if (tempDate) {
      onAssignToDate(id, tempDate);
      setSelectedNoteForAssign(null);
      setTempDate('');
    }
  };

  return (
    <div id="warehouse-panel" className="flex flex-col gap-5 max-w-lg mx-auto w-full px-2" role="region" aria-label="Mi Almacén">
      
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3.5 top-3.5 text-zinc-500" size={18} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar palabras clave en tu cerebro..."
          className="w-full bg-zinc-950 text-white rounded-xl border border-zinc-800 focus:border-blue-neon focus:outline-none py-3 pl-11 pr-4 font-sans text-sm transition-all"
          id="warehouse-search"
        />
        {searchQuery && (
          <button 
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-3 text-xs text-zinc-500 hover:text-zinc-200"
            id="clear-search"
          >
            Clear
          </button>
        )}
      </div>

      {/* Visual Folder/Category Bento Boxes */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center px-1">
          <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest font-mono">Carpetas de Memoria</span>
          <span className="text-xs text-zinc-400 font-mono">{activeNotes.length} bloques activos</span>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {/* TO DOS FOLDER */}
          <button
            onClick={() => setSelectedFolder('Todos')}
            className={`p-2 rounded-xl border flex flex-col items-center justify-center text-center transition-all ${
              selectedFolder === 'Todos'
                ? 'bg-zinc-900 border-white text-white shadow-md shadow-zinc-950/40'
                : 'bg-zinc-900/40 border-zinc-950 text-zinc-400 hover:border-zinc-800'
            }`}
            id="folder-select-todos"
          >
            <span className="text-lg mb-1">📂</span>
            <span className="text-[10px] font-bold truncate max-w-full">Todos</span>
            <span className="text-[9px] bg-zinc-800 px-1.5 py-0.5 rounded-full mt-1 text-zinc-300 font-mono">{activeNotes.length}</span>
          </button>

          {folders.map(folder => {
            const isActive = selectedFolder === folder.name;
            const count = getNoteCount(folder.name);
            return (
              <button
                key={folder.name}
                onClick={() => setSelectedFolder(folder.name)}
                className={`p-2 rounded-xl border flex flex-col items-center justify-center text-center transition-all ${
                  isActive
                    ? 'bg-zinc-900 text-white shadow-md shadow-zinc-900/60 font-semibold'
                    : 'bg-zinc-900/40 border-zinc-950 text-zinc-400 hover:border-zinc-800'
                }`}
                style={{ borderColor: isActive ? folder.color : 'transparent' }}
                id={`folder-select-${folder.name.replace(/\s+/g, '-').toLowerCase()}`}
              >
                <span className="text-lg mb-1">{folder.icon}</span>
                <span className="text-[10px] font-bold truncate max-w-full">{folder.name.split(' ')[0]}</span>
                <span 
                  className="text-[9px] px-1.5 py-0.5 rounded-full mt-1 font-mono text-black font-extrabold"
                  style={{ backgroundColor: folder.color || '#AEEA00' }}
                >
                  {count}
                </span>
                <span className="sr-only">{folder.name} folder with {count} items</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main active Notes List */}
      <div className="flex flex-col gap-3 min-h-[180px]">
        <div className="flex justify-between items-center px-1">
          <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest font-mono">
            {selectedFolder === 'Todos' ? 'Todos los bloques activos' : `Categoría: ${selectedFolder}`}
          </span>
        </div>

        {filteredActiveNotes.length === 0 ? (
          <div className="bg-zinc-950/40 rounded-2xl border border-zinc-900 py-10 px-4 text-center">
            <FolderHeart className="text-zinc-700 mx-auto mb-2" size={32} />
            <h3 className="text-sm font-semibold text-zinc-400">Ningún bloque activo aquí</h3>
            <p className="text-xs text-zinc-600 mt-1">Los pensamientos organizados o completados despejan tu mente.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {filteredActiveNotes.map(note => {
              const folderDetails = folders.find(f => f.name === note.category) || { color: '#ffffff', icon: '❓' };
              const isAssigning = selectedNoteForAssign === note.id;

              return (
                <div 
                  key={note.id}
                  id={`note-card-${note.id}`}
                  className="bg-zinc-900/40 hover:bg-zinc-900/70 border border-zinc-800/80 rounded-xl p-3.5 flex flex-col gap-3 transition-colors relative"
                >
                  {/* Note header: Category & timestamp */}
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs">{folderDetails.icon}</span>
                      <span className="text-[10px] font-extrabold uppercase font-mono tracking-wider" style={{ color: folderDetails.color }}>
                        {note.category}
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-500 font-mono">
                      {new Date(note.createdAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {/* Main content: Keywords with direct check */}
                  <div className="flex items-start gap-3">
                    <button 
                      onClick={() => onToggleComplete(note.id)}
                      id={`check-note-${note.id}`}
                      className="text-zinc-500 hover:text-lime-green transition-colors mt-0.5"
                      title="Marcar como cumplido"
                    >
                      <Square size={20} className="hover:border-lime-green" />
                    </button>
                    
                    <div className="flex-1 flex flex-wrap gap-1.5">
                      {note.keywords.map((key, i) => (
                        <span 
                          key={i} 
                          className="bg-zinc-950 border border-zinc-850 px-2.5 py-1 rounded-lg text-sm text-zinc-200 font-mono font-medium"
                        >
                          {key}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Note Footer actions */}
                  <div className="flex justify-between items-center border-t border-zinc-850 pt-2.5 mt-0.5">
                    {/* Assigned Date or Calendar Action */}
                    <div>
                      {note.assignedDate ? (
                        <div className="flex items-center gap-1 text-[11px] text-blue-neon font-mono bg-blue-neon/10 px-2 py-0.5 rounded-md">
                          <Calendar size={11} />
                          <span>Agendado: {note.assignedDate}</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => setSelectedNoteForAssign(isAssigning ? null : note.id)}
                          className="text-[11px] text-zinc-500 hover:text-blue-neon font-mono flex items-center gap-1 transition-colors"
                          id={`btn-assign-toggle-${note.id}`}
                        >
                          <Calendar size={11} />
                          <span>Agendar al Calendario</span>
                        </button>
                      )}
                    </div>

                    <button
                      onClick={() => onDeleteNote(note.id)}
                      className="text-zinc-600 hover:text-red-400 p-1.5 rounded transition-colors"
                      id={`btn-delete-note-${note.id}`}
                      title="Eliminar de forma permanente"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  {/* Inline Date Assignment Slider for frictionless ADHD control */}
                  {isAssigning && (
                    <div className="bg-zinc-950 p-2.5 rounded-lg border border-blue-neon/30 flex flex-col gap-2 mt-1" id={`assign-form-${note.id}`}>
                      <label className="text-[10px] text-blue-neon font-mono font-bold uppercase">Seleccionar fecha para realizar:</label>
                      <div className="flex gap-2">
                        <input
                          type="date"
                          value={tempDate}
                          onChange={(e) => setTempDate(e.target.value)}
                          className="bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-xs text-white uppercase"
                        />
                        <button
                          onClick={() => handleDateAssignSubmit(note.id)}
                          disabled={!tempDate}
                          className="bg-blue-neon text-black text-xs font-bold px-3 py-1 rounded hover:opacity-90 disabled:opacity-50"
                          id={`btn-assign-save-${note.id}`}
                        >
                          Confirmar
                        </button>
                        <button
                          onClick={() => setSelectedNoteForAssign(null)}
                          className="text-zinc-400 text-xs hover:text-white px-2"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}

                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* DOPAMINE LOOP: Achievements Bitácora de Logros */}
      <div className="mt-4 border-t-2 border-dashed border-zinc-800 pt-5">
        <div className="flex items-center justify-between mb-3 bg-zinc-950/60 p-3.5 rounded-xl border border-lime-green/20">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-lime-green/20 flex items-center justify-center text-lime-green">
              <Trophy size={18} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-lime-green tracking-wide">Bitácora de Logros</h3>
              <p className="text-[10px] text-zinc-400">Satisfacción visual de tu cerebro liberado</p>
            </div>
          </div>
          <span className="text-xs bg-lime-green text-black font-extrabold font-mono px-2.5 py-1 rounded-full shadow-lg">
            +{achievedNotes.length} ¡Completado!
          </span>
        </div>

        {achievedNotes.length === 0 ? (
          <div className="bg-zinc-950/20 text-center py-6 px-4 rounded-xl border border-zinc-900 text-zinc-600 font-mono text-xs">
            Aún sin logros hoy. ¡Completa una tarea para recibir dopamina! ⚡
          </div>
        ) : (
          <div className="flex flex-col gap-2 opacity-75">
            {achievedNotes.map(note => {
              const folderDetails = folders.find(f => f.name === note.category) || { color: '#555555', icon: '📁' };
              return (
                <div 
                  key={note.id}
                  id={`achieved-note-${note.id}`}
                  className="bg-zinc-950/50 border border-zinc-900/60 rounded-xl p-3 flex flex-col gap-1.5 select-none"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1">
                      <span className="text-xs">{folderDetails.icon}</span>
                      <span className="text-[9px] font-mono tracking-wider uppercase text-zinc-500">
                        {note.category}
                      </span>
                    </div>
                    <span className="text-[9px] text-lime-green font-mono">
                      🏆 ¡Logrado hoy!
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onToggleComplete(note.id)}
                      className="text-lime-green mr-1"
                      title="Regresar a activos"
                      id={`uncheck-note-${note.id}`}
                    >
                      <CheckSquare size={16} />
                    </button>
                    <div className="flex-1 flex flex-wrap gap-1">
                      {note.keywords.map((key, i) => (
                        <span 
                          key={i} 
                          className="line-through text-zinc-500 bg-zinc-900 px-2 py-0.5 rounded text-xs font-mono"
                        >
                          {key}
                        </span>
                      ))}
                    </div>
                    <button
                      onClick={() => onDeleteNote(note.id)}
                      className="text-zinc-700 hover:text-red-400 p-1"
                      title="Eliminar registro"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
