// Starting content, from the Schedule & Menu page on wildchildnosara.com (December 2026).
// Maintenance and grounds (Xan, Dec 18): ask them for help with building, water, compost and repairs.
export const MAINT = 'Maintenance & grounds: building, water, compost', MAINT_ES = 'Mantenimiento y terreno: construcción, agua, compost';
export const isMaint = (p) => /^Maintenance/i.test(p.role || '');
const P = (id, name, role, roleEs, admin) => ({ id, name, role, roleEs, admin: !!admin, phone: '', ver: 1 });
export const STAFF = { people: [
  P('lili', 'Lili', 'Founder', 'Fundadora', true),
  P('alexandra', 'Alexandra', 'Creative Thinking & Entrepreneurship', 'Pensamiento creativo y emprendimiento', true),
  P('benjamin', 'Benjamin', 'Study time, drumming & performance', 'Estudio, percusión y artes escénicas'),
  P('ben', 'Ben', 'Movement, music & mindfulness', 'Movimiento, música y atención plena'),
  P('daniel', 'Daniel', 'Clay', 'Arcilla'),
  P('daniel-m', 'Daniel (music)', 'Music & drumming', 'Música y percusión'),
  P('daniela', 'Daniela', 'Montessori-inspired Spanish', 'Español con inspiración Montessori'),
  P('dunnia', 'Dunnia', 'Ages 1–5 & projects in Spanish', 'Edades 1–5 y proyectos en español'),
  P('flor', 'Flor', 'Art & woodwork', 'Arte y carpintería'),
  P('jennifer', 'Jennifer', 'Stewardship, permaculture & kitchen', 'Cuidado de la tierra, permacultura y cocina'),
  P('julian', 'Julian', 'Capoeira', 'Capoeira'),
  P('mitch', 'Mitch', 'Ocean awareness', 'Conciencia del océano'),
  P('tefi', 'Tefi', 'Clay', 'Arcilla'),
  P('salvi', 'Salvi', 'Kitchen: lunch prep', 'Cocina: preparar el almuerzo'),
  P('crystal', 'Crystal', 'Kitchen: snack prep', 'Cocina: preparar la merienda'),
  P('dictor', 'Dictor', MAINT, MAINT_ES),
  P('isias', 'Isias', MAINT, MAINT_ES),
  P('john', 'John', 'Presence & Play', 'Presencia y juego'),
  P('noah', 'Noah', 'French, sports & assistant', 'Francés, deportes y asistente'),
  P('augusta', 'Augusta', 'Assistant, ages 1–5, with Dunnia (from Jan 4)', 'Asistente, 1–5 años, con Dunnia (desde el 4 de enero)'),
  P('diana', 'Diana', 'Art: textiles, design & visual storytelling', 'Arte: textiles, diseño y narrativa visual'),
  P('ruben', 'Ruben', 'Music', 'Música'),
  P('fabi', 'Fabi', 'Spanish & regenerative projects', 'Español y proyectos regenerativos'),
] };
// People added to the starting list after the site went live. Merged once into the saved team (see withNew in api/do.js).
export const NEW_PEOPLE = ['salvi', 'crystal'];
// Added Dec 18 (merged once into the saved team, see withNew in api/do.js).
export const NEW_PEOPLE_2 = ['dictor', 'isias'];
// No longer on the team (Xan, Dec 18). Removed once from the saved team, and hidden from every page, past weeks included (Dec 20).
export const GONE = ['karen'];
// Off the team list for now (Xan, Dec 30): away, may come back. Not on the Team page, sign-in, pickers or who's out; past schedules keep their names.
// Nothing saved is deleted: take an id out of this list to bring the person back.
export const HIDDEN = ['jennifer', 'benjamin'];
// Added Dec 18: Daniel, new music & drumming teacher (a different person from Daniel who teaches clay). Bio and photo to come.
export const NEW_PEOPLE_3 = ['daniel-m'];
// Added Dec 18 (Xan): John (Presence & Play) and Noah (French, sports, assisting Dunnia).
export const NEW_PEOPLE_4 = ['john', 'noah'];
// Added Dec 20 (Xan): Augusta, helping Dunnia with ages 1–5 from Jan 4, 2027.
export const NEW_PEOPLE_5 = ['augusta'];
// Added Dec 27 (Xan): Diana, Ruben and Fabi, from Jan 4, 2027.
export const NEW_PEOPLE_6 = ['diana', 'ruben', 'fabi'];

// Photos from the Meet Our Educators section on wildchildnosara.com (served by Wix). No photo there yet: Julian, Daniela, Salvi, Crystal.
const PHOTOS = {
  lili: 'd5e4c3_af5050d95939410cbbf147d1110307ff~mv2.png', dunnia: 'b80b05_3bb220337e794061a428d6c57c3955c9~mv2.jpg', jennifer: 'd5e4c3_0f36f8250a6a44babc16e29a512d8b1e~mv2.png',
  benjamin: 'b80b05_75bfde31ef6d4f1b84510846aefaf896~mv2.jpg', ben: 'b80b05_320ee6183b7e48ed8b4c2410e3fa4418~mv2.jpg',
  mitch: 'b80b05_c2d613d37d5645b9a0466ae36cea7d37~mv2.jpg', daniel: 'b80b05_ea83eeaf15c94fc8bd3394f815689df6~mv2.jpg', tefi: 'b80b05_f48da285d4514d9d879683c47913277c~mv2.jpg',
  flor: 'b80b05_78ec0159ea6e446c9f0d068e7c440897~mv2.jpg', alexandra: 'b80b05_ae22e25df3774b2ab6e0a2075f56778d~mv2.jpeg',
};
export const photoOf = (p) => (PHOTOS[p.id] ? `https://static.wixstatic.com/media/${PHOTOS[p.id]}/v1/fill/w_240,h_240,al_c,q_85/photo.jpg` : '');

// One colour per person, all dark enough for white text. New people get the first one nobody has.
export const COLORS = ['#25318D', '#7A2A8C', '#A8321E', '#0F6B6B', '#8A5A00', '#C21E5B', '#2C7A2E', '#BF4A00', '#5C6600', '#0A66C2', '#6B4433', '#007092', '#9A4D94', '#B0304A', '#4A5568', '#3D4FD1', '#1B5E3B', '#7A4B12', '#8E3B5E', '#2F6F4F'];
const BY = { lili: 0, alexandra: 1, benjamin: 2, ben: 3, daniel: 4, daniela: 5, dunnia: 6, flor: 7, jennifer: 8, julian: 9, mitch: 11, tefi: 12, salvi: 14, crystal: 16, dictor: 15, isias: 17, 'daniel-m': 13, john: 18, noah: 19, augusta: 10 };
// Colors from the January schedule Xan approved (Dec 27), all different; a few people who aren't on it moved to a free color.
const JAN = { ruben: '#25318D', alexandra: '#7A2A8C', dunnia: '#5C6600', mitch: '#0077A3', fabi: '#CF1F78', daniel: '#6B4423', ben: '#C0262D', tefi: '#0F766E', diana: '#B35900', flor: '#2C7A2E', noah: '#6D5BD0', john: '#701A35', julian: '#4A5568',
  lili: '#10163F', jennifer: '#2F6F4F', salvi: '#6B7280', augusta: '#9A4D94' };
export const colorOf = (p) => p.color || JAN[p.id] || COLORS[BY[p.id] ?? 13];

// Standing kitchen duties: the newest rule on or before a date wins, so changing one never rewrites past weeks.
// Serving (before) and cleanup (after) are assigned week by week, so they have no standing rule.
// Days the school is closed: no kitchen duties at all (Xan, Dec 20).
export const CLOSED = ['2026-12-25'];
// What the site says on a closed day.
export const CLOSED_NOTE = { '2026-12-25': ['Merry Christmas!', '¡Feliz Navidad!'] };
// One-time duty settings, each applied once when its week is opened, so they can still be changed on the site afterwards.
export const ONCE_DUTIES = [
  { key: 'xmas-eve-2026-kitchen', date: '2026-12-24', set: { snack: ['dunnia'], prep: ['dunnia'] } }, // Xan, Dec 20: Dunnia and assistants prep snack and lunch on Christmas Eve
];
// One-time class changes (Xan, Dec 21), each applied once when its week is opened: `drop` removes standing classes by key
// on that date, `add` puts in a class. Still editable on the site afterwards.
export const ONCE_CLASSES = [
  // Xan, Dec 30: no clay today; John's Presence & Play takes the 10:30–12:00 slot; Dunnia arrived at 10:30.
  { key: 'dec30-day', date: '2026-12-30', drop: 'daniel-clay-wed-xmas' },
  { key: 'dec30-day', date: '2026-12-30', std: 'john-wed-xmas', set: { from: '10:30', to: '12:00', note: 'Moved from 12:30 today', noteEs: 'Hoy se cambió de las 12:30' } },
  // Xan, Dec 27: Daniel (music) no longer teaches here. Takes his classes off weeks that were already opened (Dec 29, then Fridays from Jan 8).
  { key: 'daniel-music-off', date: '2026-12-29', drop: 'daniel-music-xmas' },
  ...Array.from({ length: 24 }, (_, i) => ({ key: 'daniel-music-off', date: new Date(Date.UTC(2027, 0, 8 + 7 * i)).toISOString().slice(0, 10), drop: 'daniel-music-fri' })),
  // Tefi is at the market Tue Dec 22, so her clay class is today, Mon Dec 21, 12:30–2:00.
  { key: 'tefi-moved-dec21', date: '2026-12-21', add: { from: '12:30', to: '14:00', title: 'Clay with Tefi', es: 'Arcilla con Tefi', staff: ['tefi'], note: 'Moved from Tuesday', noteEs: 'Cambiada del martes' } },
  { key: 'tefi-moved-dec21', date: '2026-12-22', drop: 'tefi-tue-xmas' },
  // Xan, Dec 21: Diana teaches art in Tefi's Tuesday slot.
  { key: 'diana-art-dec22', date: '2026-12-22', add: { from: '10:30', to: '12:00', title: 'Art with Diana', es: 'Arte con Diana', staff: [], note: '', noteEs: '' } },
  // Xan, Dec 21: John's Presence & Play on Tuesday Dec 22 too.
  { key: 'john-dec22', date: '2026-12-22', add: { from: '12:30', to: '14:00', title: 'Presence & Play', es: 'Presencia y juego', staff: ['john'], note: '', noteEs: '' } },
  // Xan, Dec 21: special Ocean Awareness camp with Mitch on Dec 24, 25, 31 and Jan 1 (no set times yet).
  { key: 'mitch-camp-xmas', date: '2026-12-24', add: { from: '', to: '', title: 'Special camp: Ocean Awareness with Mitch', es: 'Campamento especial: Conciencia del océano con Mitch', staff: ['mitch'], note: 'Message Mitch directly for details: WhatsApp +61 497 025 134', noteEs: 'Escribe a Mitch para más detalles: WhatsApp +61 497 025 134' } },
  { key: 'mitch-camp-xmas', date: '2026-12-25', add: { from: '', to: '', title: 'Special camp: Ocean Awareness with Mitch', es: 'Campamento especial: Conciencia del océano con Mitch', staff: ['mitch'], note: 'Message Mitch directly for details: WhatsApp +61 497 025 134', noteEs: 'Escribe a Mitch para más detalles: WhatsApp +61 497 025 134' } },
  { key: 'mitch-camp-xmas', date: '2026-12-31', add: { from: '', to: '', title: 'Special camp: Ocean Awareness with Mitch', es: 'Campamento especial: Conciencia del océano con Mitch', staff: ['mitch'], note: 'Message Mitch directly for details: WhatsApp +61 497 025 134', noteEs: 'Escribe a Mitch para más detalles: WhatsApp +61 497 025 134' } },
  { key: 'mitch-camp-xmas', date: '2027-01-01', add: { from: '', to: '', title: 'Special camp: Ocean Awareness with Mitch', es: 'Campamento especial: Conciencia del océano con Mitch', staff: ['mitch'], note: 'Message Mitch directly for details: WhatsApp +61 497 025 134', noteEs: 'Escribe a Mitch para más detalles: WhatsApp +61 497 025 134' } },
  // Xan, Dec 21: snack and lunch at their usual times on every Christmas-break school day (same as the Wix schedule).
  { key: 'meals-xmas', date: '2026-12-21', add: { from: '10:30', to: '', title: 'Snack', es: 'Merienda', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-21', add: { from: '12:05', to: '12:30', title: 'Organic lunch', es: 'Almuerzo orgánico', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-22', add: { from: '10:30', to: '', title: 'Snack', es: 'Merienda', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-22', add: { from: '12:05', to: '12:30', title: 'Organic lunch', es: 'Almuerzo orgánico', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-23', add: { from: '10:30', to: '', title: 'Snack', es: 'Merienda', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-23', add: { from: '12:05', to: '12:30', title: 'Organic lunch', es: 'Almuerzo orgánico', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-24', add: { from: '10:30', to: '', title: 'Snack', es: 'Merienda', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-24', add: { from: '12:05', to: '12:30', title: 'Organic lunch', es: 'Almuerzo orgánico', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-28', add: { from: '10:30', to: '', title: 'Snack', es: 'Merienda', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-28', add: { from: '12:05', to: '12:30', title: 'Organic lunch', es: 'Almuerzo orgánico', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-29', add: { from: '10:30', to: '', title: 'Snack', es: 'Merienda', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-29', add: { from: '12:05', to: '12:30', title: 'Organic lunch', es: 'Almuerzo orgánico', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-30', add: { from: '10:30', to: '', title: 'Snack', es: 'Merienda', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-30', add: { from: '12:05', to: '12:30', title: 'Organic lunch', es: 'Almuerzo orgánico', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-31', add: { from: '10:30', to: '', title: 'Snack', es: 'Merienda', staff: [], note: '', noteEs: '' } },
  { key: 'meals-xmas', date: '2026-12-31', add: { from: '12:05', to: '12:30', title: 'Organic lunch', es: 'Almuerzo orgánico', staff: [], note: '', noteEs: '' } },
  // Xan, Dec 21: the all-day line is now Dunnia's weaving, felt, nature projects & stories between special classes (weeks already opened get the new text).
  { key: 'dunnia-line-v2', date: '2026-12-21', std: 'lead-dunnia-xmas', set: { title: 'Weaving, felt, nature projects & stories with Dunnia', es: 'Tejido, fieltro, proyectos de naturaleza y cuentos con Dunnia', note: 'Between special classes, Dunnia is with the children, assisted by Noah (French & sports).', noteEs: 'Entre las clases especiales, Dunnia está con los niños, con Noah de asistente (francés y deportes).' } },
  { key: 'dunnia-line-v2', date: '2026-12-22', std: 'lead-dunnia-xmas', set: { title: 'Weaving, felt, nature projects & stories with Dunnia', es: 'Tejido, fieltro, proyectos de naturaleza y cuentos con Dunnia', note: 'Between special classes, Dunnia is with the children, assisted by Noah (French & sports).', noteEs: 'Entre las clases especiales, Dunnia está con los niños, con Noah de asistente (francés y deportes).' } },
  { key: 'dunnia-line-v2', date: '2026-12-23', std: 'lead-dunnia-xmas', set: { title: 'Weaving, felt, nature projects & stories with Dunnia', es: 'Tejido, fieltro, proyectos de naturaleza y cuentos con Dunnia', note: 'Between special classes, Dunnia is with the children, assisted by Noah (French & sports).', noteEs: 'Entre las clases especiales, Dunnia está con los niños, con Noah de asistente (francés y deportes).' } },
  { key: 'dunnia-line-v2', date: '2026-12-28', std: 'lead-dunnia-xmas', set: { title: 'Weaving, felt, nature projects & stories with Dunnia', es: 'Tejido, fieltro, proyectos de naturaleza y cuentos con Dunnia', note: 'Between special classes, Dunnia is with the children, assisted by Noah (French & sports).', noteEs: 'Entre las clases especiales, Dunnia está con los niños, con Noah de asistente (francés y deportes).' } },
  { key: 'dunnia-line-v2', date: '2026-12-29', std: 'lead-dunnia-xmas', set: { title: 'Weaving, felt, nature projects & stories with Dunnia', es: 'Tejido, fieltro, proyectos de naturaleza y cuentos con Dunnia', note: 'Between special classes, Dunnia is with the children, assisted by Noah (French & sports).', noteEs: 'Entre las clases especiales, Dunnia está con los niños, con Noah de asistente (francés y deportes).' } },
  { key: 'dunnia-line-v2', date: '2026-12-30', std: 'lead-dunnia-xmas', set: { title: 'Weaving, felt, nature projects & stories with Dunnia', es: 'Tejido, fieltro, proyectos de naturaleza y cuentos con Dunnia', note: 'Between special classes, Dunnia is with the children, assisted by Noah (French & sports).', noteEs: 'Entre las clases especiales, Dunnia está con los niños, con Noah de asistente (francés y deportes).' } },
  { key: 'dunnia-line-v2', date: '2026-12-31', std: 'lead-dunnia-xmas', set: { title: 'Weaving, felt, nature projects & stories with Dunnia', es: 'Tejido, fieltro, proyectos de naturaleza y cuentos con Dunnia', note: 'Between special classes, Dunnia is with the children, assisted by Noah (French & sports).', noteEs: 'Entre las clases especiales, Dunnia está con los niños, con Noah de asistente (francés y deportes).' } },
  { key: 'dec30-dunnia', date: '2026-12-30', std: 'lead-dunnia-xmas', set: { note: 'Dunnia was in from 10:30 today. Between special classes she is with the children, assisted by Noah (French & sports).', noteEs: 'Hoy Dunnia llegó a las 10:30. Entre las clases especiales está con los niños, con Noah de asistente (francés y deportes).' } },
];
export const ROLES = ['snack', 'snackServe', 'snackClean', 'prep', 'lunchServe', 'lunch', 'lunchClean'];
const rule = (dow, role, ...staff) => ({ from: '2026-12-17', dow, role, staff });
export const DUTY_RULES = [0, 1, 2, 3, 4].flatMap((d) => { const mwf = d % 2 === 0; return [...(mwf ? [rule(d, 'snack', 'crystal'), rule(d, 'prep', 'salvi')] : []), rule(d, 'lunch', 'dunnia', ...(mwf ? ['alexandra'] : []))]; });
// The first version of the standing duties, replaced on Dec 17. Saved copies are swapped once (see withRules in api/do.js).
export const isOldRule = (r) => r.from === '2026-12-18' && [0, 2, 4].includes(r.dow) && { prep: 'salvi', assemble: 'crystal', lunch: 'salvi' }[r.role] === r.staff;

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
const study = (from) => I(from, '11:45', 'Academic Study Time', 'Tiempo de estudio académico', ['benjamin', 'daniela'], 'Age groups rotate. Snack at 10:30', 'Los grupos rotan. Merienda a las 10:30');
const spanish = () => I('09:15', '10:15', 'Montessori-inspired Spanish', 'Español con inspiración Montessori', ['daniela']);
const story = () => I('11:45', '12:05', 'Storytime', 'Hora del cuento', []);
const lunch = () => I('12:05', '12:30', 'Organic lunch', 'Almuerzo orgánico');
const projects = (from = '12:30', to = '14:00') => I(from, to, 'Hands-on projects in Spanish', 'Proyectos prácticos en español', ['dunnia']);
export const WEEKS = { '2026-12-14': { duties: {}, days: {
  '2026-12-14': { theme: 'Stewardship, Study & Enterprise', items: [stew(), I('09:00', '09:15', 'All-ages assembly', 'Asamblea de todas las edades', ['benjamin']), study('09:15'), story(), lunch(), I('12:30', '14:00', 'Creative Thinking & Entrepreneurship', 'Pensamiento creativo y emprendimiento', ['alexandra']), projects()] },
  '2026-12-15': { theme: 'Ocean Awareness at Garza', items: [I('07:30', '', 'Meet at Café Estrellitas in Garza', 'Encuentro en Café Estrellitas, Garza', [], 'Or 7:05 at Wild Child', 'O 7:05 en Wild Child'), I('08:30', '10:30', 'Ocean Awareness and Mindfulness', 'Conciencia del océano y atención plena', ['mitch']), I('10:30', '', 'Return to Wild Child', 'Regreso a Wild Child'), I('11:00', '13:30', 'Sciences and Alchemy', 'Ciencias y alquimia', ['benjamin']), projects('11:00', '13:30'), lunch()] },
  '2026-12-16': { theme: 'Movement, Study & Clay', items: [I('08:00', '09:00', 'Movement, mindfulness and team sports', 'Movimiento, atención plena y deportes', ['ben']), I('09:00', '09:15', 'All-ages assembly', 'Asamblea de todas las edades'), study('09:15'), spanish(), story(), lunch(), I('12:30', '14:00', 'Clay: building and functional sculpting', 'Arcilla: construcción y escultura funcional', ['daniel']), projects()] },
  '2026-12-17': { theme: 'Stewardship, Study & Clay', items: [stew(), study('09:00'), spanish(), story(), lunch(), I('12:30', '14:00', 'Clay: beauty, aesthetics and sculpting', 'Arcilla: belleza, estética y escultura', ['tefi']), projects()] },
  '2026-12-18': { theme: 'Stewardship, Drumming & Performance', items: [stew(), I('09:00', '10:00', 'All-ages assembly and drumming', 'Asamblea y percusión', ['benjamin']), I('10:00', '11:45', 'Art and woodwork', 'Arte y carpintería', ['flor'], 'Snack at 10:30', 'Merienda a las 10:30'), I('10:00', '11:45', 'Rotating session', 'Sesión rotativa', ['benjamin']), lunch(), I('12:30', '14:00', 'Voice, poetry, theatre and performance', 'Voz, poesía, teatro y artes escénicas', ['benjamin']), projects()] },
} } };

// Standing classes (Xan, Dec 18): added once to every matching weekday from `from` (to `to`, if given) when that week is opened.
// Each is added only once per date, so a teacher can still change or remove it for one week.
const MUSIC = { from: '09:00', to: '10:00', title: 'Music & drumming', es: 'Música y percusión', staff: ['daniel-m'], note: '', noteEs: '' };
const TBC = 'To confirm', TBC_ES = 'Por confirmar';
export const STANDING = [
  { key: 'daniel-music-xmas', from: '2026-12-22', to: '2026-12-22', dow: 1, item: MUSIC },
  // Xan, Dec 18: only Dunnia and an assistant on Christmas Eve; no school on Christmas Day.
  { key: 'xmas-eve-2026', from: '2026-12-24', to: '2026-12-24', dow: 3, item: { from: '08:00', to: '14:00', title: 'Dunnia and an assistant with the kids', es: 'Dunnia y una asistente con los niños', staff: ['dunnia'], note: 'Christmas Eve', noteEs: 'Nochebuena' } },
  // Xan, Dec 18, for the weeks of Dec 21 and Dec 28: Tefi Tuesdays (Dec 22 moved to Mon Dec 21, see ONCE_CLASSES), Daniel (clay) and John Wednesdays, Dunnia lead teacher for all ages with Noah.
  { key: 'tefi-tue-xmas', from: '2026-12-29', to: '2026-12-29', dow: 1, item: { from: '10:30', to: '12:00', title: 'Clay with Tefi', es: 'Arcilla con Tefi', staff: ['tefi'], note: '', noteEs: '' } },
  { key: 'daniel-clay-wed-xmas', from: '2026-12-23', to: '2026-12-30', dow: 2, item: { from: '10:30', to: '12:00', title: 'Clay with Daniel', es: 'Arcilla con Daniel', staff: ['daniel'], note: '', noteEs: '' } },
  { key: 'john-wed-xmas', from: '2026-12-23', to: '2026-12-30', dow: 2, item: { from: '12:30', to: '14:00', title: 'Presence & Play', es: 'Presencia y juego', staff: ['john'], note: '', noteEs: '' } },
  ...[[0, '2026-12-21', '2026-12-28'], [1, '2026-12-22', '2026-12-29'], [2, '2026-12-23', '2026-12-30'], [3, '2026-12-31', '2026-12-31']].map(([dow, from, to]) => ({ key: 'lead-dunnia-xmas', from, to, dow, item: { from: '08:00', to: '14:00', title: 'Weaving, felt, nature projects & stories with Dunnia', es: 'Tejido, fieltro, proyectos de naturaleza y cuentos con Dunnia', staff: ['dunnia', 'noah'], note: 'Between special classes, Dunnia is with the children, assisted by Noah (French & sports).', noteEs: 'Entre las clases especiales, Dunnia está con los niños, con Noah de asistente (francés y deportes).' } })),
  { key: 'xmas-day-2026', from: '2026-12-25', to: '2026-12-25', dow: 4, item: { from: '08:00', to: '', title: 'No school: Christmas Day', es: 'No hay escuela: Navidad', staff: [], note: '', noteEs: '' } },
  // Xan, Dec 27: January 4-14. Sessions 9-10:30, 11-12:30, 1-2:30. "To confirm" stays until Lili answers. Academics: 45-minute groups that swap with the class beside it.
  ...[
    ...[0, 1, 2, 3, 4].flatMap((dow) => [
      ['noah-jan', dow, '09:00', '14:30', 'Transitions, French & academics support', 'Transiciones, francés y apoyo académico', ['noah'], 'Transitions all day; French and academics support 9:00–12:00', 'Transiciones todo el día; francés y apoyo académico de 9:00 a 12:00'],
      ['snack-jan', dow, '10:30', '', 'Snack', 'Merienda', [], '', ''],
      ['lunch-jan', dow, '12:30', '13:00', 'Organic lunch', 'Almuerzo orgánico', [], '', ''],
      ['dunnia-jan', dow, '13:00', '14:30', 'Hands-on projects', 'Proyectos prácticos', ['dunnia'], '', ''],
    ]),
    ...[[0, 1], [2, 2], [3, 2]].map(([dow, s]) => ['john-jan', dow, ...(s === 1 ? ['09:00', '10:30'] : ['11:00', '12:30']), 'Presence & Play', 'Presencia y juego', ['john'], TBC, TBC_ES]),
    ['julian-jan', 0, '09:00', '10:30', 'Capoeira', 'Capoeira', ['julian'], TBC, TBC_ES],
    ...[0, 4].map((dow) => ['ruben-jan', dow, '11:00', '12:30', 'Music', 'Música', ['ruben'], '', '']),
    ['alexandra-jan', 0, '13:00', '14:30', 'Creative Thinking & Entrepreneurship', 'Pensamiento creativo y emprendimiento', ['alexandra'], '', ''],
    ['mitch-jan', 1, '09:00', '10:30', 'Ocean awareness in Garza', 'Conciencia del océano en Garza', ['mitch'], 'Meet-up and pick-up times to confirm', 'Horas de encuentro y recogida por confirmar'],
    ['fabi-projects-jan', 1, '11:00', '12:30', 'Regenerative projects', 'Proyectos regenerativos', ['fabi'], '', ''],
    ['daniel-clay-jan', 1, '13:00', '14:30', 'Clay', 'Arcilla', ['daniel'], TBC, TBC_ES],
    ['fabi-69-jan', 2, '09:00', '10:30', 'Spanish, ages 6–9', 'Español, 6–9 años', ['fabi'], TBC, TBC_ES],
    ['fabi-1013-jan', 3, '09:00', '10:30', 'Spanish, ages 10–13', 'Español, 10–13 años', ['fabi'], TBC, TBC_ES],
    ['ben-jan', 2, '09:00', '10:30', 'Movement & sports', 'Movimiento y deportes', ['ben'], TBC, TBC_ES],
    ['tefi-jan', 2, '13:00', '14:30', 'Clay', 'Arcilla', ['tefi'], '', ''],
    ['diana-thu-jan', 3, '13:00', '14:30', 'Textile creation, design & creative thinking', 'Creación textil, diseño y pensamiento creativo', ['diana'], '', ''],
    ['diana-fri-jan', 4, '13:00', '14:30', 'Visual storytelling', 'Narrativa visual', ['diana'], '', ''],
    ['flor-jan', 4, '11:00', '12:30', 'Art & woodwork', 'Arte y carpintería', ['flor'], '', ''],
    ['noah-sports-jan', 4, '09:00', '10:30', 'Sports', 'Deportes', ['noah'], '', ''],
    ...[[0, 2], [1, 2], [2, 2], [3, 1], [3, 2], [4, 1]].map(([dow, s]) => [`academics-${s}-jan`, dow, ...(s === 1 ? ['09:00', '10:30'] : ['11:00', '12:30']), 'Academics (potential class)', 'Académico (clase posible)', [], 'Teacher to confirm. 45-minute groups, rotating.', 'Maestra por confirmar. Grupos de 45 minutos, rotando.']),
  ].map(([key, dow, from, to, title, es, staff, note, noteEs]) => ({ key, from: '2027-01-04', to: '2027-01-14', dow, item: { from, to, title, es, staff, note, noteEs } })),
];
