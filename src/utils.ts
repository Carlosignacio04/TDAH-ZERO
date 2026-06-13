import { Note, CategoryType } from './types';

// Simple check to find similar notes and warn the ADHD user in real-time
export function detectSimilarNote(currentKeywords: string[], existingNotes: Note[]): { isSimilar: boolean; matchingKeyword: string; matchingNoteId: string } | null {
  if (currentKeywords.length === 0 || existingNotes.length === 0) return null;

  // Normalize helper
  const normalize = (s: string) => s.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const activeNotes = existingNotes.filter(n => !n.completed);

  for (const keyword of currentKeywords) {
    const normKey = normalize(keyword);
    if (!normKey) continue;

    for (const note of activeNotes) {
      for (const existingKey of note.keywords) {
        const normExisting = normalize(existingKey);
        
        // Match exact or substring similarity
        if (normKey === normExisting || 
            (normKey.length > 3 && normExisting.includes(normKey)) || 
            (normExisting.length > 3 && normKey.includes(normExisting))) {
          return {
            isSimilar: true,
            matchingKeyword: existingKey,
            matchingNoteId: note.id
          };
        }
      }
    }
  }

  return null;
}

// Simulated Intelligent Automated Categorizer
export function suggestCategory(keywords: string[]): CategoryType {
  if (keywords.length === 0) return 'General';

  const text = keywords.join(' ').toLowerCase();

  const rules: { pat: RegExp[]; cat: CategoryType }[] = [
    {
      pat: [/compra/, /super/, /comida/, /fruta/, /súper/, /leche/, /merca/, /tienda/, /precio/, /comprar/, /gastar/, /mercado/],
      cat: 'Compras'
    },
    {
      pat: [/tarea/, /dia/, /hoy/, /hacer/, /reunion/, /mail/, /correo/, /informe/, /llamar/, /escribir/, /pendiente/, /trabajar/, /urgente/],
      cat: 'Tareas del Día'
    },
    {
      pat: [/idea/, /crear/, /app/, /proyecto/, /diseñar/, /inventar/, /loca/, /pensamiento/, /ocurrencia/, /boceto/],
      cat: 'Ideas Locas'
    },
    {
      pat: [/consulta/, /chat/, /preguntar/, /buscar/, /google/, /saber/, /foro/, /reddit/, /wiki/, /aprender/, /revisar/],
      cat: 'Consultas/Chats'
    }
  ];

  for (const rule of rules) {
    for (const regex of rule.pat) {
      if (regex.test(text)) {
        return rule.cat;
      }
    }
  }

  return 'General';
}
