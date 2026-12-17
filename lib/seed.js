// Starting content, from the Schedule & Menu page on wildchildnosara.com (December 2026).
const P = (id, name, role, roleEs, admin) => ({ id, name, role, roleEs, admin: !!admin, phone: '', ver: 1 });
export const STAFF = { people: [
  P('lili', 'Lili', 'Founder', 'Fundadora', true),
  P('alexandra', 'Alexandra', 'Creative Thinking & Entrepreneurship', 'Pensamiento creativo y emprendimiento', true),
  P('benjamin', 'Benjamin', 'Study time, drumming & performance', 'Estudio, percusión y artes escénicas'),
  P('ben', 'Ben', 'Movement, music & mindfulness', 'Movimiento, música y atención plena'),
  P('daniel', 'Daniel', 'Clay', 'Arcilla'),
  P('daniela', 'Daniela', 'Montessori-inspired Spanish', 'Español con inspiración Montessori'),
  P('dunnia', 'Dunnia', 'Ages 1–5 & projects in Spanish', 'Edades 1–5 y proyectos en español'),
  P('flor', 'Flor', 'Art & woodwork', 'Arte y carpintería'),
  P('jennifer', 'Jennifer', 'Stewardship, permaculture & kitchen', 'Cuidado de la tierra, permacultura y cocina'),
  P('julian', 'Julian', 'Capoeira', 'Capoeira'),
  P('karen', 'Karen', 'Cosmic Education & storytime', 'Educación cósmica y cuentos'),
  P('mitch', 'Mitch', 'Ocean awareness', 'Conciencia del océano'),
  P('tefi', 'Tefi', 'Clay', 'Arcilla'),
  P('salvi', 'Salvi', 'Kitchen: lunch prep and help', 'Cocina: preparación y ayuda en el almuerzo'),
  P('crystal', 'Crystal', 'Kitchen: assembling lunch', 'Cocina: armar los platos'),
] };
// People added to the starting list after the site went live. Merged once into the saved team (see withNew in api/do.js).
export const NEW_PEOPLE = ['salvi', 'crystal'];

// One colour per person, all dark enough for white text. New people get the first one nobody has.
export const COLORS = ['#25318D', '#7A2A8C', '#A8321E', '#0F6B6B', '#8A5A00', '#C21E5B', '#2C7A2E', '#BF4A00', '#5C6600', '#0A66C2', '#6B4433', '#007092', '#9A4D94', '#B0304A', '#4A5568', '#3D4FD1', '#1B5E3B', '#7A4B12'];
const BY = { lili: 0, alexandra: 1, benjamin: 2, ben: 3, daniel: 4, daniela: 5, dunnia: 6, flor: 7, jennifer: 8, julian: 9, karen: 10, mitch: 11, tefi: 12, salvi: 14, crystal: 16 };
export const colorOf = (p) => p.color || COLORS[BY[p.id] ?? 13];

// Standing kitchen duties: the newest rule on or before a date wins, so changing one never rewrites past weeks.
export const ROLES = ['snack', 'prep', 'assemble', 'lunch'];
export const DUTY_RULES = [0, 2, 4].flatMap((dow) => [['prep', 'salvi'], ['assemble', 'crystal'], ['lunch', 'salvi']].map(([role, staff]) => ({ from: '2026-12-18', dow, role, staff })));

const M = (snack, snackEs, lunch, lunchEs) => ({ snack, snackEs, lunch, lunchEs });
export const MENU = { weeks: {}, usual: [
  M('Two seasonal fruits, corn crackers with butter', 'Dos frutas de temporada, galletas de maíz con mantequilla', 'Chicken rice with vegetables', 'Arroz con pollo y vegetales'),
  M('Two seasonal fruits, oat milk with cinnamon', 'Dos frutas de temporada, leche de avena y canela', 'Rice and beans with egg and cheese', 'Gallo pinto con huevo y queso'),
  M('Two seasonal fruits, mixed seeds', 'Dos frutas de temporada, semillas mixtas', 'Pasta with white sauce and broccoli', 'Pasta con salsa blanca y brócoli'),
  M('Two seasonal fruits, corn crackers with cheese', 'Dos frutas de temporada, galletas de maíz con queso', 'Sautéed potatoes with meat and vegetables', 'Papas salteadas con tortillas de carne y vegetales'),
  M('Two seasonal fruits, bread with butter and honey', 'Dos frutas de temporada, pan con mantequilla y miel', 'Homemade soup', 'Sopa preparada por las maestras'),
] };

let n = 0;
const I = (from, to, title, es, staff = [], note = '', noteEs = '') => ({ id: 's' + ++n, from, to, title, es, staff, note, noteEs, cover: {} });
const stew = () => I('08:00', '09:00', 'School of Stewardship', 'Escuela del cuidado de la tierra', ['jennifer'], 'In Spanish', 'En español');
const study = (from) => I(from, '11:45', 'Academic Study Time', 'Tiempo de estudio académico', ['karen', 'benjamin', 'daniela'], 'Age groups rotate. Snack at 10:30', 'Los grupos rotan. Merienda a las 10:30');
const spanish = () => I('09:15', '10:15', 'Montessori-inspired Spanish', 'Español con inspiración Montessori', ['daniela']);
const story = () => I('11:45', '12:05', 'Storytime', 'Hora del cuento', ['karen']);
const lunch = () => I('12:05', '12:30', 'Organic lunch', 'Almuerzo orgánico');
const projects = (from = '12:30', to = '14:00') => I(from, to, 'Hands-on projects in Spanish', 'Proyectos prácticos en español', ['dunnia']);
export const WEEKS = { '2026-12-14': { duties: {}, days: {
  '2026-12-14': { theme: 'Stewardship, Study & Enterprise', items: [stew(), I('09:00', '09:15', 'All-ages assembly', 'Asamblea de todas las edades', ['benjamin', 'karen']), study('09:15'), story(), lunch(), I('12:30', '14:00', 'Creative Thinking & Entrepreneurship', 'Pensamiento creativo y emprendimiento', ['alexandra']), projects()] },
  '2026-12-15': { theme: 'Ocean Awareness at Garza', items: [I('07:30', '', 'Meet at Café Estrellitas in Garza', 'Encuentro en Café Estrellitas, Garza', [], 'Or 7:05 at Wild Child', 'O 7:05 en Wild Child'), I('08:30', '10:30', 'Ocean Awareness and Mindfulness', 'Conciencia del océano y atención plena', ['mitch']), I('10:30', '', 'Return to Wild Child', 'Regreso a Wild Child'), I('11:00', '13:30', 'Sciences and Alchemy', 'Ciencias y alquimia', ['benjamin']), projects('11:00', '13:30'), lunch()] },
  '2026-12-16': { theme: 'Movement, Study & Clay', items: [I('08:00', '09:00', 'Movement, mindfulness and team sports', 'Movimiento, atención plena y deportes', ['ben']), I('09:00', '09:15', 'All-ages assembly', 'Asamblea de todas las edades'), study('09:15'), spanish(), story(), lunch(), I('12:30', '14:00', 'Clay: building and functional sculpting', 'Arcilla: construcción y escultura funcional', ['daniel']), projects()] },
  '2026-12-17': { theme: 'Stewardship, Study & Clay', items: [stew(), study('09:00'), spanish(), story(), lunch(), I('12:30', '14:00', 'Clay: beauty, aesthetics and sculpting', 'Arcilla: belleza, estética y escultura', ['tefi']), projects()] },
  '2026-12-18': { theme: 'Stewardship, Drumming & Performance', items: [stew(), I('09:00', '10:00', 'All-ages assembly and drumming', 'Asamblea y percusión', ['benjamin']), I('10:00', '11:45', 'Art and woodwork', 'Arte y carpintería', ['flor'], 'Snack at 10:30', 'Merienda a las 10:30'), I('10:00', '11:45', 'Rotating session', 'Sesión rotativa', ['benjamin']), lunch(), I('12:30', '14:00', 'Voice, poetry, theatre and performance', 'Voz, poesía, teatro y artes escénicas', ['benjamin']), projects()] },
} } };
