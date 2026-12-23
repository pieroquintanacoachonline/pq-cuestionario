/**
 * PQ COACH ONLINE · CONTROLADOR DE LA APLICACIÓN WEB
 * Conexión directa a Google Sheets mediante Google Apps Script Web App
 */

// URL del Webhook de Google Apps Script (Conexión activa con Google Sheets)
let SPREADSHEET_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbzTcYeMO610XLqb2nJJdSJLRzZd5e2ZrTbsadgWKV67HirPgeRZ7fW5drXb37UrfB41/exec"; 

let currentStep = 1;
const totalSteps = 6;

// ==========================================
// AUTOGUARDADO Y RESTAURACIÓN (LocalStorage)
// ==========================================
// ===== Preguntas con botones y detalle: al marcar una opción se abre su detalle; llega a la app como un solo texto =====
const DETALLES = {
  antecedentes: {
    opciones: ['Diabetes o prediabetes', 'Resistencia a la insulina', 'Presión alta', 'Colesterol o triglicéridos altos', 'Tiroides', 'Ovario poliquístico', 'Hígado graso', 'Gastritis o colon irritable', 'Corazón', 'Riñón', 'Asma', 'Anemia', 'Ansiedad o depresión', 'Otra'],
    campos: [
      { k: 'detalle', t: '¿Desde cuándo?', ph: 'Ej: desde 2023' },
      { k: 'control', t: '¿Cómo lo controlas?', op: ['Con medicamento', 'Con alimentación y ejercicio', 'Solo con controles médicos', 'Sin tratamiento'] },
      { k: 'medicina', t: '¿Qué medicamento tomas y en qué dosis?', ph: 'Ej: metformina 850 mg, 1 al día', pre: 'toma ', si: ['control', 'Con medicamento'] }
    ]
  },
  alergias: {
    opciones: ['Lactosa', 'Gluten', 'Huevo', 'Frutos secos', 'Maní', 'Mariscos', 'Pescado', 'Soya', 'Otra'],
    campos: [
      { k: 'detalle', t: '¿Qué te pasa cuando lo comes?', ph: 'Ej: me hincho a la hora, me salen ronchas' },
      { k: 'medico', t: '¿Te lo diagnosticó un médico?', op: ['Sí', 'No'], di: { 'Sí': 'con diagnóstico médico', 'No': 'sin diagnóstico médico' } }
    ]
  },
  lesiones: {
    opciones: ['Cuello', 'Hombro', 'Codo', 'Muñeca', 'Espalda alta', 'Zona lumbar', 'Cadera', 'Rodilla', 'Tobillo', 'Otra'],
    campos: [
      { k: 'lado', t: '¿De qué lado?', op: ['Derecho', 'Izquierdo', 'Ambos'], pre: 'lado ' },
      { k: 'detalle', t: '¿Qué ejercicio o movimiento te duele?', ph: 'Ej: press inclinado con mancuernas', pre: 'duele en ' },
      { k: 'parte', t: '¿En qué parte del movimiento?', op: ['Al bajar', 'Abajo del todo', 'Al subir', 'En todo momento', 'Ya no me duele'] },
      { k: 'medico', t: '¿Qué te dijo un médico o fisioterapeuta? (opcional)', ph: 'Ej: tendinitis, hice 10 sesiones de terapia', pre: 'diagnóstico: ' }
    ]
  }
};

function pintarDetalles() {
  Object.entries(DETALLES).forEach(([g, d]) => {
    const chip = (v, extra) => `<label class="chip-item"><input type="checkbox" name="${g}" value="${v}"${extra || ''}><span>${v}</span></label>`;
    const si = (n, c) => c.si ? ` data-si="${n.replace(/[^_]+$/, c.si[0])}" data-vale="${c.si[1]}" hidden` : '';
    const campo = (n, c) => c.op
      ? `<div class="det-campo" role="group" aria-label="${c.t}"><span>${c.t}</span><div class="chips-container">${c.op.map(o => `<label class="chip-item"><input type="radio" name="${n}" value="${o}"><span>${o}</span></label>`).join('')}</div></div>`
      : `<label class="det-campo"${si(n, c)}><span>${c.t}</span><input type="text" name="${n}" maxlength="250" placeholder="${c.ph}"></label>`;
    document.querySelector(`[data-detalle="${g}"]`).innerHTML =
      `<div class="chips-container">${chip('Ninguna', ' data-ninguna')}${d.opciones.map(o => chip(o)).join('')}</div>` +
      d.opciones.map((o, i) => `<fieldset class="detalle" data-de="${o}" hidden><legend>${o}</legend>${o === 'Otra' ? campo(`${g}_${i}_cual`, { t: '¿Cuál? Si son varias, sepáralas con comas', ph: 'Escríbelas aquí' }) : ''}${d.campos.map(c => campo(`${g}_${i}_${c.k}`, c)).join('')}</fieldset>`).join('');
  });
}
function abrirDetalles() {
  Object.keys(DETALLES).forEach(g => {
    const si = marcados(g);
    document.querySelectorAll(`[data-detalle="${g}"] fieldset`).forEach(f => { f.hidden = !si.includes(f.dataset.de); });
  });
  document.querySelectorAll('[data-si]').forEach(c => { c.hidden = marcados(c.dataset.si)[0] !== c.dataset.vale; });
  const ver = (id, si) => { document.getElementById(id).hidden = !si; };
  ver('bloqueEstres', marcados('nivelEstres').length && marcados('nivelEstres')[0] !== 'Bajo');
  ver('pasosSi', marcados('sabePasos')[0] === 'Sí');
  ver('pasosNo', marcados('sabePasos')[0] === 'No');
  const min = minutosEntre(document.getElementById('entrenoDesde').value, document.getElementById('entrenoHasta').value);
  document.getElementById('tiempoCalc').textContent = min > 0 ? `Tiempo disponible para tu sesión: ${textoTiempo(min)}. Si vas a entrenar menos, ajusta la hora final.` : '';
}
const marcados = (name) => Array.from(document.querySelectorAll(`input[name="${name}"]:checked`)).map(c => c.value);

/** "Hombro; lado derecho; duele en press inclinado; al bajar · Rodilla; …". Los ";" y "·" los usa la app para separar lo que se evita. */
function textoDetalle(g, valores) {
  const d = DETALLES[g];
  const elegidas = marcados(g);
  if (elegidas.includes('Ninguna')) return 'Ninguna';
  return d.opciones.map((o, i) => {
    if (!elegidas.includes(o)) return '';
    const v = k => String(valores.get(`${g}_${i}_${k}`) || '').trim();
    return [o === 'Otra' ? (v('cual') || 'Otra') : o, ...d.campos.map(c => {
      const x = v(c.k);
      if (!x || (c.si && v(c.si[0]) !== c.si[1])) return '';
      return c.di ? c.di[x] : (c.pre || '') + (c.op ? x.toLowerCase() : x);
    })].filter(Boolean).join('; ');
  }).filter(Boolean).join(' · ');
}

/** "Noche (19 h a 21 h 30)": con la franja escrita, porque la hoja antigua la busca. */
function textoHorario(desde, hasta) {
  const h = t => Number(t.slice(0, 2)) + ' h' + (t.slice(3) === '00' ? '' : ' ' + t.slice(3));
  const n = Number(desde.slice(0, 2));
  return (n < 12 ? 'Mañana' : n < 14 ? 'Mediodía' : n < 18 ? 'Tarde' : 'Noche') + ` (${h(desde)} a ${h(hasta)})`;
}

const minutosEntre = (a, b) => { const m = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)); return a && b ? m(b) - m(a) : 0; };
/** 90 → "1 h 30": así lo lee la app para avisar si una rutina no le alcanza. */
const textoTiempo = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');

/** Lo que escribió más los medicamentos de sus diagnósticos, para que lleguen juntos a su ficha. */
function textoMedicamentos(valores) {
  const escrito = String(valores.get('medicamentos') || '').trim();
  const d = DETALLES.antecedentes, si = marcados('antecedentes');
  const suyos = d.opciones.map((o, i) => si.includes(o) && valores.get(`antecedentes_${i}_control`) === 'Con medicamento' ? String(valores.get(`antecedentes_${i}_medicina`) || '').trim() : '')
    .filter(x => x && !escrito.toLowerCase().includes(x.toLowerCase()));
  return suyos.length ? [/^(ningun[oa]?|no|nada)?\.?$/i.test(escrito) ? '' : escrito, ...suyos].filter(Boolean).join(', ') : escrito;
}

// ===== Fechas importantes: se tocan en el calendario y se escribe qué es. Se guardan como "2027-02-14: Matrimonio", una por línea =====
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const FECHAS_MAX = 15;
const iso = (a, m, d) => `${a}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const hoyIso = () => { const h = new Date(); return iso(h.getFullYear(), h.getMonth(), h.getDate()); };
let mesVisto = hoyIso().slice(0, 7);
const leerFechas = () => (document.getElementById('fechasImportantes').value.match(/.+/g) || []).map(l => ({ f: l.slice(0, 10), t: l.slice(12) }));
function guardarFechas(xs) {
  document.getElementById('fechasImportantes').value = xs.sort((a, b) => a.f < b.f ? -1 : 1).map(x => x.f + ': ' + x.t).join('\n');
  saveDraft();
}
function pintarFechas(foco) {
  const [a, m] = mesVisto.split('-').map(Number), hoy = hoyIso(), fechas = leerFechas(), puestas = fechas.map(x => x.f);
  const dias = new Date(a, m, 0).getDate(), hueco = (new Date(a, m - 1, 1).getDay() + 6) % 7;
  const cal = document.getElementById('calendario');
  cal.innerHTML = `<div class="cal-mes"><button type="button" data-mover="-1" aria-label="Mes anterior"${mesVisto <= hoy.slice(0, 7) ? ' disabled' : ''}>‹</button><strong aria-live="polite">${MESES[m - 1]} ${a}</strong><button type="button" data-mover="1" aria-label="Mes siguiente">›</button></div><div class="cal-dias">` +
    ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map(d => `<span>${d}</span>`).join('') +
    Array.from({ length: dias }, (_, i) => { const f = iso(a, m - 1, i + 1); return `<button type="button" data-dia="${f}" aria-pressed="${puestas.includes(f)}" aria-label="${i + 1} de ${MESES[m - 1]}"${i ? '' : ` style="grid-column-start:${hueco + 1}"`}${f < hoy ? ' disabled' : ''}>${i + 1}</button>`; }).join('') + '</div>';
  const lista = document.getElementById('fechasLista');
  lista.innerHTML = '';
  fechas.forEach(x => {
    const texto = Number(x.f.slice(8)) + ' de ' + MESES[Number(x.f.slice(5, 7)) - 1] + (x.f.slice(0, 4) === hoy.slice(0, 4) ? '' : ' de ' + x.f.slice(0, 4));
    const fila = document.createElement('div');
    fila.className = 'fecha-fila';
    fila.innerHTML = '<label><span></span><input type="text" maxlength="120" placeholder="¿Qué tienes ese día? Ej: viaje hasta el 20"></label><button type="button">×</button>';
    fila.querySelector('span').textContent = texto;
    const campo = fila.querySelector('input');
    campo.value = x.t;
    campo.dataset.fecha = x.f;
    campo.addEventListener('input', () => { campo.style.borderColor = ''; guardarFechas(leerFechas().map(y => y.f === x.f ? { f: y.f, t: campo.value } : y)); });
    const quitar = fila.querySelector('button');
    quitar.setAttribute('aria-label', 'Quitar el ' + texto);
    quitar.addEventListener('click', () => { guardarFechas(leerFechas().filter(y => y.f !== x.f)); pintarFechas(); });
    lista.appendChild(fila);
    if (foco === x.f) campo.focus();
  });
}
function initFechas() {
  document.getElementById('calendario').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.mover) {
      const [a, m] = mesVisto.split('-').map(Number), d = new Date(a, m - 1 + Number(b.dataset.mover), 1);
      mesVisto = iso(d.getFullYear(), d.getMonth(), 1).slice(0, 7);
      return pintarFechas();
    }
    const f = b.dataset.dia, xs = leerFechas();
    // Una fecha ya escrita no se borra al tocarla de nuevo: para quitarla está la ×.
    if (!xs.some(x => x.f === f) && xs.length < FECHAS_MAX) guardarFechas([...xs, { f, t: '' }]);
    pintarFechas(f);
  });
  pintarFechas();
}

// ===== Horarios distintos: una fila por horario. Se guardan como "Martes, Jueves: 06:00 a 07:30", una por línea =====
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const HORARIOS_MAX = 4;
function guardarHorarios() {
  document.getElementById('horariosDistintos').value = Array.from(document.querySelectorAll('.horario-fila')).map(f => {
    const [desde, hasta] = Array.from(f.querySelectorAll('input[type="time"]')).map(i => i.value);
    return Array.from(f.querySelectorAll('input:checked')).map(c => c.value).join(', ') + ': ' + desde + ' a ' + hasta;
  }).join('\n');
}
function pintarHorarios() {
  const lista = document.getElementById('horariosLista');
  const filas = (document.getElementById('horariosDistintos').value.match(/.+/g) || []).map(l => l.match(/^([^:]*): ([\d:]*) a ([\d:]*)$/)).filter(Boolean);
  lista.innerHTML = filas.map(([, dias, desde, hasta], i) => `<div class="horario-fila" role="group" aria-label="Otro horario ${i + 1}"><div class="horario-cab"><strong>Otro horario</strong><button type="button" data-quitar="${i}" aria-label="Quitar este horario">×</button></div>
    <div class="dias-mini">${DIAS.map(d => `<label class="chip-item"><input type="checkbox" value="${d}" aria-label="${d}"${dias.split(', ').includes(d) ? ' checked' : ''}><span aria-hidden="true">${d[0]}</span></label>`).join('')}</div>
    <div class="margen-horas"><span>Desde</span><input type="time" value="${desde}" aria-label="Desde"><span>hasta</span><input type="time" value="${hasta}" aria-label="Hasta"></div></div>`).join('');
  document.getElementById('btnAddHorario').hidden = filas.length >= HORARIOS_MAX;
}
function initHorarios() {
  const lista = document.getElementById('horariosLista'), campo = document.getElementById('horariosDistintos');
  const cambiar = lineas => { campo.value = lineas.join('\n'); pintarHorarios(); saveDraft(); };
  lista.addEventListener('input', guardarHorarios);
  lista.addEventListener('click', e => {
    const b = e.target.closest('[data-quitar]');
    if (b) cambiar(campo.value.split('\n').filter((_, i) => i !== Number(b.dataset.quitar)));
  });
  document.getElementById('btnAddHorario').addEventListener('click', () => {
    cambiar([...(campo.value.match(/.+/g) || []), ':  a ']);
    lista.lastElementChild.querySelector('input').focus();
  });
  pintarHorarios();
  guardarHorarios(); // un borrador antiguo podía traer texto libre
}
/** La primera fila sin día, sin horas o con las horas al revés: [qué falta, dónde]. */
function horarioIncompleto() {
  for (const f of document.querySelectorAll('.horario-fila')) {
    const [desde, hasta] = f.querySelectorAll('input[type="time"]');
    if (!f.querySelector('input:checked')) return ['Marca qué días entrenas en ese otro horario.', f.querySelector('input')];
    if (!desde.value || !hasta.value) return ['Completa desde y hasta qué hora en tu otro horario.', desde.value ? hasta : desde];
    if (hasta.value <= desde.value) return ['En tu otro horario, la segunda hora debe ser más tarde que la primera.', hasta];
  }
}

// ===== Un día habitual, comida por comida (mín. 3 casillas, máx. 6) =====
const EJEMPLOS_DIA = ['Ej: 1 pan francés con 2 huevos fritos y 1 taza de café con 2 cucharaditas de azúcar', 'Ej: medio plato de arroz, 1 filete de pollo del tamaño de mi palma y ensalada con 1 cucharada de aceite', 'Ej: ¼ de plato de arroz, 1 lata de atún y 1 vaso de jugo', 'Ej: 1 yogur y 1 puñado de maní'];
function addHabitual() {
  const caja = document.getElementById('habitual'), n = caja.children.length;
  if (n >= 6) return;
  const l = document.createElement('label');
  l.className = 'det-campo';
  l.innerHTML = `<span>Comida ${n + 1}</span><textarea name="habitual${n}" rows="3" maxlength="600" placeholder="${EJEMPLOS_DIA[Math.min(n, 3)]}"></textarea>`;
  caja.appendChild(l);
  const b = document.getElementById('btnAddHabitual');
  b.textContent = 'Añadir comida ' + (n + 2);
  b.hidden = n + 1 >= 6;
}
const textoHabitual = valores => [0, 1, 2, 3, 4, 5].map(i => [i, String(valores.get('habitual' + i) || '').trim()]).filter(([, t]) => t).map(([i, t]) => `Comida ${i + 1}: ${t}`).join('\n');

// ===== Entrenamiento =====
const TERMINOS = ['Volumen de entrenamiento', 'Series efectivas', 'Series de aproximación', 'Intensidad (grado de esfuerzo)', 'Repeticiones en reserva (RIR)'];
const MUSCULOS = ['Pectoral', 'Espalda alta', 'Dorsal ancho', 'Bíceps', 'Tríceps', 'Deltoide lateral', 'Deltoide posterior', 'Deltoide anterior', 'Abdominal', 'Cuádriceps', 'Aductores', 'Glúteo', 'Isquiosurales', 'Gemelos'];
function pintarEntreno() {
  document.getElementById('terms').innerHTML = TERMINOS.map((t, i) =>
    `<div class="term-row" role="group" aria-label="${t}"><b>${t}</b><div class="chips-container">${['Sí', 'No'].map(n => `<label class="chip-item"><input type="radio" name="term${i}" value="${n}"><span>${n}</span></label>`).join('')}</div></div>`).join('');
  document.getElementById('chipsPrioridad').innerHTML = MUSCULOS.map(m => `<label class="chip-item"><input type="checkbox" name="prioridad" value="${m}"><span>${m}</span></label>`).join('');
  document.getElementById('chipsPrioridad').addEventListener('change', e => { if (marcados('prioridad').length > 3) e.target.checked = false; });
}

/** "Ninguna" / "Puedo cualquier día" y las demás opciones del grupo se excluyen. */
function excluirNinguna(e) {
  const c = e.target;
  if (c.type !== 'checkbox' || !c.checked) return;
  document.querySelectorAll(`input[name="${c.name}"]`).forEach(o => {
    if (o !== c && (c.hasAttribute('data-ninguna') || o.hasAttribute('data-ninguna'))) o.checked = false;
  });
}
const DRAFT_KEY = 'pq_cuestionario_draft';

function saveDraft() {
  try {
    const form = document.getElementById('onboardingForm');
    if (!form) return;
    const draft = {
      values: {},
      radios: {},
      checkboxes: {},
      paso: currentStep,
      updatedAt: new Date().toISOString()
    };

    // Text, number, date, select, textarea
    form.querySelectorAll('input:not([type="radio"]):not([type="checkbox"]), select, textarea').forEach(el => {
      if (el.name) {
        draft.values[el.name] = el.value;
      }
    });

    // Radios
    form.querySelectorAll('input[type="radio"]:checked').forEach(el => {
      if (el.name) {
        draft.radios[el.name] = el.value;
      }
    });

    // Checkboxes
    form.querySelectorAll('input[type="checkbox"]').forEach(el => {
      if (el.name) {
        if (!draft.checkboxes[el.name]) draft.checkboxes[el.name] = [];
        if (el.checked) draft.checkboxes[el.name].push(el.value);
      }
    });
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch (e) {
    console.warn("No se pudo autoguardar borrador en localStorage", e);
  }
}

function restoreDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    const draft = JSON.parse(raw);
    const form = document.getElementById('onboardingForm');
    if (!form) return;

    // Restaurar campos de texto, números, fechas, selects y textareas
    if (draft.values) {
      // Las comidas que añadió necesitan su casilla antes de devolverles el valor
      for (let i = 3; i < 6; i++) {
        if (draft.values['mealTime' + i] !== undefined) addMealRow();
        if (draft.values['habitual' + i] !== undefined) addHabitual();
      }
      Object.keys(draft.values).forEach(name => {
        const el = form.querySelector(`[name="${name}"]`);
        if (el && el.type !== 'radio' && el.type !== 'checkbox') {
          el.value = draft.values[name];
        }
      });
    }

    // Restaurar radios
    if (draft.radios) {
      Object.keys(draft.radios).forEach(name => {
        const val = draft.radios[name];
        const radio = form.querySelector(`input[name="${name}"][value="${val}"]`);
        if (radio) {
          radio.checked = true;
        }
      });
    }

    // Restaurar checkboxes
    if (draft.checkboxes) {
      Object.keys(draft.checkboxes).forEach(name => {
        const checkedList = draft.checkboxes[name] || [];
        form.querySelectorAll(`input[name="${name}"]`).forEach(cb => {
          cb.checked = checkedList.includes(cb.value);
        });
      });
    }
  } catch (e) {
    console.warn("No se pudo restaurar borrador de localStorage", e);
  }
}

// Inicialización de la aplicación
document.addEventListener('DOMContentLoaded', () => {
  // 1. Restaurar borrador previo si existe
  initMeals();
  pintarDetalles();
  pintarEntreno();
  for (let i = 0; i < 3; i++) addHabitual();
  document.getElementById('btnAddHabitual').addEventListener('click', () => { addHabitual(); document.getElementById('habitual').lastElementChild.querySelector('textarea').focus(); });
  restoreDraft();
  initFechas();
  initHorarios();
  abrirDetalles();
  syncMeals();
  initGustos();
  const ayuda = document.getElementById('btnDietas');
  ayuda.addEventListener('click', () => {
    const texto = document.getElementById('ayudaDietas');
    texto.hidden = !texto.hidden;
    ayuda.setAttribute('aria-expanded', String(!texto.hidden));
  });

  const form = document.getElementById('onboardingForm');
  if (form) {
    form.addEventListener('input', saveDraft);
    form.addEventListener('change', e => {
      if (DETALLES[e.target.name] || ['alEsforzarse', 'diasNo'].includes(e.target.name)) excluirNinguna(e);
      abrirDetalles();
      const grupo = e.target.closest('.form-group');
      if (grupo) grupo.classList.remove('falta');
      saveDraft();
    });
  }

  // Manejo de la selección de "Todos los días"
  const chkTodos = document.getElementById('chkTodosLosDias');
  const dayCheckboxes = document.querySelectorAll('input[name="diasPesaje"]:not(#chkTodosLosDias)');

  if (chkTodos) {
    chkTodos.addEventListener('change', (e) => {
      if (e.target.checked) {
        dayCheckboxes.forEach(cb => cb.checked = true);
      }
      saveDraft();
    });

    dayCheckboxes.forEach(cb => {
      cb.addEventListener('change', () => {
        if (!cb.checked && chkTodos.checked) {
          chkTodos.checked = false;
        }
        saveDraft();
      });
    });
  }

  // Limpiar bordes rojos al interactuar con cualquier campo
  document.querySelectorAll('input, select, textarea').forEach(elem => {
    elem.addEventListener('input', () => { elem.style.borderColor = ''; });
    elem.addEventListener('change', () => { elem.style.borderColor = ''; });
  });

  // Mostrar / ocultar sección de ciclo menstrual según el sexo seleccionado
  // La cadera solo hace falta en mujeres; sin cinta métrica, no se piden
  function mostrarMedidas() {
    const mujer = marcados('sexo')[0] === 'Mujer';
    document.getElementById('grupoCadera').style.display = mujer ? '' : 'none';
    document.getElementById('tituloCintura').textContent = mujer ? 'Cintura y cadera:' : 'Cintura:';
    document.getElementById('dondeCuello').textContent = mujer ? 'a media altura del cuello' : 'justo por debajo de la nuez de Adán';
    document.getElementById('camposMedidas').style.display = document.getElementById('sinCinta').checked ? 'none' : '';
  }
  document.getElementById('sinCinta').addEventListener('change', mostrarMedidas);

  function toggleCicloMenstrual() {
    mostrarMedidas();
    const sexoRadio = document.querySelector('input[name="sexo"]:checked');
    const secCiclo = document.getElementById('seccionCicloMenstrual');
    const selRegularidad = document.getElementById('regularidadCiclo');
    if (!secCiclo) return;

    if (sexoRadio && sexoRadio.value === 'Mujer') {
      secCiclo.style.display = 'block';
      if (selRegularidad) selRegularidad.required = true;
      // Con anticonceptivos o sin periodo activo no se preguntan los síntomas del periodo
      const grupoSint = document.getElementById('grupoSintomasPeriodo');
      if (grupoSint) {
        const v = selRegularidad ? selRegularidad.value : '';
        grupoSint.style.display = /anticonceptivos|No tengo periodo/i.test(v) ? 'none' : '';
      }
    } else {
      secCiclo.style.display = 'none';
      if (selRegularidad) {
        selRegularidad.required = false;
        selRegularidad.style.borderColor = '';
      }
    }
  }

  document.querySelectorAll('input[name="sexo"]').forEach(r => {
    r.addEventListener('change', () => {
      toggleCicloMenstrual();
      saveDraft();
    });
  });
  toggleCicloMenstrual();
  const selRegCiclo = document.getElementById('regularidadCiclo');
  if (selRegCiclo) selRegCiclo.addEventListener('change', toggleCicloMenstrual);

  // Mostrar / ocultar sección de cantidad de comidas dulces
  function toggleComidaDulce() {
    const dulceRadio = document.querySelector('input[name="gustaDulce"]:checked');
    const secDulce = document.getElementById('seccionCantidadDulce');
    if (!secDulce) return;

    if (dulceRadio && dulceRadio.value === 'Si') {
      secDulce.style.display = '';
    } else {
      secDulce.style.display = 'none';
    }
  }

  document.querySelectorAll('input[name="gustaDulce"]').forEach(r => {
    r.addEventListener('change', () => {
      toggleComidaDulce();
      saveDraft();
    });
  });
  toggleComidaDulce();

  form.addEventListener('input', pintarAvance);
  form.addEventListener('change', pintarAvance);
  form.addEventListener('click', () => setTimeout(pintarAvance)); // filas que se añaden o se quitan
  pintarAvance();
  initPortada();
});

/**
 * Avanza al siguiente paso con validación previa
 */
/** De la portada al cuestionario: si ya había empezado, vuelve al paso donde se quedó. */
function initPortada() {
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(DRAFT_KEY)); } catch (e) { /* sin borrador */ }
  const sigue = !!(draft && draft.values && draft.values.nombre);
  const boton = document.getElementById('btnEmpezar');
  if (sigue) {
    boton.textContent = 'Continuar cuestionario';
    document.getElementById('portadaNota').textContent = 'Tus respuestas siguen guardadas en este teléfono.';
  }
  boton.addEventListener('click', () => {
    document.body.classList.remove('en-portada');
    irAlPaso(sigue && draft.paso || 1);
  });
}

function nextStep(step) {
  if (!validateStep(step)) {
    return;
  }

  if (step < totalSteps) {
    irAlPaso(step + 1);
  }
}

/**
 * Retrocede al paso anterior
 */
function prevStep(step) {
  if (step > 1) {
    irAlPaso(step - 1);
  }
}

const NOMBRES_PASO = ['Tus datos', 'Salud y descanso', 'Tu día a día', 'Lo que te gusta comer', 'Tu entrenamiento', 'Lo último'];
function irAlPaso(n) {
  document.getElementById('onboardingForm').dataset.va = n > currentStep ? 'adelante' : 'atras';
  document.getElementById(`step-${currentStep}`).classList.remove('active');
  currentStep = n;
  const paso = document.getElementById(`step-${n}`);
  paso.classList.add('active');
  document.body.dataset.paso = n;
  document.getElementById('avancePaso').textContent = NOMBRES_PASO[n - 1];
  document.getElementById('avanceNum').textContent = `${n} de ${totalSteps}`;
  const barra = document.querySelector('.avance-barra');
  barra.setAttribute('aria-valuenow', n);
  Array.from(barra.children).forEach((b, i) => b.classList.toggle('lleno', i < n - 1));
  pintarAvance();
  window.scrollTo({ top: 0, behavior: 'instant' });
  const titulo = paso.querySelector('h2');
  titulo.tabIndex = -1;
  titulo.focus({ preventScroll: true });
}

/** El tramo del paso actual se va llenando con cada pregunta obligatoria que responde. */
function pintarAvance() {
  const preguntas = [...document.querySelectorAll('.form-step.active .form-group')].filter(g => g.offsetParent && g.querySelector('.req'));
  const hechas = preguntas.filter(g => [...g.querySelectorAll('[name]')].some(c => /radio|checkbox/.test(c.type) ? c.checked : c.value.trim()));
  const tramo = document.querySelectorAll('.avance-barra i')[currentStep - 1];
  tramo.style.setProperty('--va', Math.max(8, Math.round(hechas.length / (preguntas.length || 1) * 100)) + '%');
}

/** Aviso breve dentro de la página, en lugar de la ventana gris del navegador. */
let relojAviso;
function avisar(texto) {
  const a = document.getElementById('avisoFlotante');
  a.textContent = texto;
  a.classList.add('ver');
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => a.classList.remove('ver'), 3000 + texto.length * 45);
}

/**
 * Valida que los campos obligatorios del paso actual estén completos y con valores válidos
 */
function validateStep(step) {
  const stepContainer = document.getElementById(`step-${step}`);
  const requiredInputs = stepContainer.querySelectorAll('[required]');
  let isValid = true;
  let firstInvalid = null;

  requiredInputs.forEach(input => {
    if (input.type === 'radio') {
      const radioGroup = stepContainer.querySelectorAll(`input[name="${input.name}"]`);
      const anyChecked = Array.from(radioGroup).some(r => r.checked);
      if (!anyChecked) {
        input.closest('.form-group').classList.add('falta');
        isValid = false;
        if (!firstInvalid) firstInvalid = input;
      }
    } else if (!input.value || input.value.trim() === '') {
      input.style.borderColor = '#EF5350';
      isValid = false;
      if (!firstInvalid) firstInvalid = input;
    } else {
      input.style.borderColor = '';
    }
  });

  // Validaciones específicas de Paso 1 (Datos Básicos)
  if (step === 1) {
    const sexoChecked = stepContainer.querySelector('input[name="sexo"]:checked');
    if (!sexoChecked) {
      avisar('Por favor selecciona tu Sexo Biológico (Hombre o Mujer).');
      const radioGrp = stepContainer.querySelector('.radio-toggle-group');
      if (radioGrp) radioGrp.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }

    const pesoInput = document.getElementById('peso');
    if (pesoInput) {
      const pVal = parseFloat(pesoInput.value);
      if (isNaN(pVal) || pVal < 35 || pVal > 250) {
        pesoInput.style.borderColor = '#EF5350';
        avisar('Por favor ingresa un peso válido entre 35 kg y 250 kg.');
        pesoInput.focus();
        return false;
      }
    }

    const estInput = document.getElementById('estatura');
    if (estInput) {
      const eVal = parseFloat(estInput.value);
      if (isNaN(eVal) || eVal < 120 || eVal > 230) {
        estInput.style.borderColor = '#EF5350';
        avisar('Por favor ingresa una estatura válida entre 120 cm y 230 cm.');
        estInput.focus();
        return false;
      }
    }

    // Medidas: solo las que están a la vista
    const medidas = ['cintura', 'cadera', 'cuello'].map(id => document.getElementById(id)).filter(i => i.offsetParent !== null);
    const mala = medidas.find(i => !i.value || !(i.valueAsNumber >= Number(i.min) && i.valueAsNumber <= Number(i.max)));
    if (mala) {
      mala.style.borderColor = '#EF5350';
      avisar(`Escribe tu medida de ${mala.id} en centímetros (entre ${mala.min} y ${mala.max}). Si no tienes cinta métrica, marca la casilla de abajo.`);
      mala.focus();
      return false;
    }
    if (medidas.length && document.getElementById('cintura').valueAsNumber <= document.getElementById('cuello').valueAsNumber) {
      avisar('Revisa tus medidas: la cintura tiene que ser mayor que el cuello.');
      document.getElementById('cintura').focus();
      return false;
    }
  }

  // Preguntas que solo aparecen según lo que marcó: si están a la vista, se completan
  const vacio = Array.from(stepContainer.querySelectorAll('[data-fecha], input[name$="_cual"], input[name$="_medicina"], #motivoEstres, #pasosDia'))
    .find(i => i.offsetParent !== null && (!i.value.trim() || !i.checkValidity()));
  if (vacio && isValid) {
    vacio.style.borderColor = '#EF5350';
    vacio.focus();
    return false;
  }

  // Paso 2 y 5: preguntas de botones que no pueden quedar vacías
  const faltaGrupo = (name) => {
    const c = stepContainer.querySelector(`input[name="${name}"]`);
    if (!c || marcados(name).length) return;
    c.closest('.form-group').classList.add('falta');
    isValid = false;
    if (!firstInvalid || c.compareDocumentPosition(firstInvalid) & Node.DOCUMENT_POSITION_FOLLOWING) firstInvalid = c;
  };
  ['antecedentes', 'alEsforzarse', 'alergias', 'lesiones', 'digestion', 'diasNo'].forEach(faltaGrupo);
  if (step === 5 && marcados('diasNo').length >= 7) {
    avisar('Necesitas al menos un día libre para entrenar.');
    return false;
  }

  // Validación especial para los días de pesaje en Paso 3
  if (step === 3) {
    const pesajeCheckboxes = stepContainer.querySelectorAll('input[name="diasPesaje"]:checked');
    if (pesajeCheckboxes.length === 0) {
      avisar('Elige al menos un día para pesarte en ayunas.');
      document.getElementById('chipsDiasPesaje').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    const falta = isValid && horarioIncompleto();
    if (falta) {
      avisar(falta[0]);
      falta[1].focus();
      return false;
    }
    const desde = document.getElementById('entrenoDesde'), hasta = document.getElementById('entrenoHasta');
    if (desde.value && hasta.value && hasta.value <= desde.value) {
      hasta.style.borderColor = '#EF5350';
      avisar('Revisa tu margen para entrenar: la segunda hora debe ser más tarde que la primera.');
      hasta.focus();
      return false;
    }
  }

  // Al menos un "Me gusta" en cada grupo que lo necesita
  stepContainer.querySelectorAll('.gusto[data-orden], .gusto[data-cat="f"]').forEach(caja => {
    if (leerGusto(caja.dataset.si).length) return;
    caja.closest('.form-group').classList.add('falta');
    isValid = false;
    const b = caja.querySelector('.buscar');
    if (!firstInvalid || b.compareDocumentPosition(firstInvalid) & Node.DOCUMENT_POSITION_FOLLOWING) firstInvalid = b;
  });

  if (!isValid && firstInvalid) {
    firstInvalid.focus({ preventScroll: true });
    (firstInvalid.closest('.form-group') || firstInvalid).scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return isValid;
}

/** Enfermedades + lo que siente al esforzarse + su familia, en un solo texto. */
function textoAntecedentes(valores) {
  const alerta = marcados('alEsforzarse').filter(x => x !== 'Ninguna');
  const familia = String(valores.get('antecedentesFamilia') || '').trim();
  const propias = textoDetalle('antecedentes', valores);
  const mas = [alerta.length ? 'Al entrenar: ' + alerta.join(', ') : '', familia ? 'Familia: ' + familia : ''].filter(Boolean);
  return [propias === 'Ninguna' && mas.length ? '' : propias, ...mas].filter(Boolean).join(' · ');
}

/** Primero nutrición (crea su carpeta) y después entrenamiento, que la necesita. */
async function enviarAGoogle(nutricion, entreno) {
  const manda = (d) => fetch(SPREADSHEET_WEBHOOK_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) });
  await manda(nutricion);
  await manda(entreno);
}

/**
 * Envío final: las respuestas van a la app y una copia a Google
 */
async function submitOnboarding() {
  if (!validateStep(6)) {
    return;
  }

  const btnSubmit = document.getElementById('btnSubmit');
  btnSubmit.disabled = true;
  btnSubmit.innerHTML = 'Enviando…';

  // Recolectar datos
  const form = document.getElementById('onboardingForm');
  const formData = new FormData(form);

  function getCheckboxValues(name) {
    const checked = document.querySelectorAll(`input[name="${name}"]:checked`);
    return Array.from(checked).map(c => c.value).join(', ');
  }

  const payload = {
    timestamp: new Date().toISOString(),
    nombre: formData.get('nombre') || '',
    objetivo: [formData.get('objetivoTipo'), String(formData.get('objetivo') || '').trim()].filter(Boolean).join(': '),
    email: formData.get('email') || '',
    fechaNacimiento: formData.get('fechaNacimiento') || '',
    sexo: formData.get('sexo') || '',
    peso: formData.get('peso') || '',
    estatura: formData.get('estatura') || '',
    cintura: formData.get('sinCinta') ? '' : formData.get('cintura') || '',
    cuello: formData.get('sinCinta') ? '' : formData.get('cuello') || '',
    cadera: formData.get('sinCinta') || formData.get('sexo') !== 'Mujer' ? '' : formData.get('cadera') || '',
    whatsapp: formData.get('whatsapp') || '',
    instagram: formData.get('instagram') || '',
    ocupacion: formData.get('ocupacion') || '',
    fechasImportantes: formData.get('fechasImportantes') || '',
    antecedentes: textoAntecedentes(formData),
    horasSueno: formData.get('horasSueno') || '',
    calidadSueno: formData.get('calidadSueno') || '',
    nivelEstres: formData.get('nivelEstres') || '',
    motivoEstres: marcados('nivelEstres')[0] === 'Bajo' ? '' : formData.get('motivoEstres') || '',
    alergias: textoDetalle('alergias', formData),
    digestion: getCheckboxValues('digestion'),
    medicamentos: textoMedicamentos(formData),
    regularidadCiclo: formData.get('regularidadCiclo') || '',
    fechaUltimaRegla: formData.get('fechaUltimaRegla') || '',
    sintomasLutea: getCheckboxValues('sintomasLutea'),
    energiaFolicular: formData.get('energiaFolicular') || '',
    comidasAlDia: formData.get('comidasAlDia') || '',
    momentoHambre: formData.get('momentoHambre') || '',
    kcalActual: formData.get('kcalActual') || '',
    protActual: formData.get('protActual') || '',
    carboActual: formData.get('carboActual') || '',
    grasaActual: formData.get('grasaActual') || '',
    dietaActual: textoHabitual(formData),
    horariosComidas: formData.get('horariosComidas') || '',
    menuCliente: formData.get('menuCliente') || '',
    horarioDesayuno: formData.get('horarioDesayuno') || '',
    horarioAlmuerzo: formData.get('horarioAlmuerzo') || '',
    horarioCena: formData.get('horarioCena') || '',
    balanzaCocina: formData.get('balanzaCocina') || '',
    modoPesajeAlimentos: formData.get('modoPesajeAlimentos') || '',
    diasPesaje: getCheckboxValues('diasPesaje'), // DÍAS DE PESAJE ACORDADOS
    horarioEntreno: textoHorario(formData.get('entrenoDesde'), formData.get('entrenoHasta')),
    horariosDistintos: formData.get('horariosDistintos') || '',
    preEntreno: formData.get('preEntreno') || '',
    tipoDieta: formData.get('tipoDieta') || '',
    proteinasFav: formData.get('proteinasFav') || '',
    proteinasEvitar: formData.get('proteinasEvitar') || '',
    carbosFav: formData.get('carbosFav') || '',
    carbosEvitar: formData.get('carbosEvitar') || '',
    grasasFav: formData.get('grasasFav') || '',
    grasasEvitar: formData.get('grasasEvitar') || '',
    otrosAlimentos: formData.get('otrosAlimentos') || '',
    lacteos: formData.get('lacteos') || '',
    gustaDulce: formData.get('gustaDulce') || '',
    numComidasDulces: (formData.get('gustaDulce') === 'Si') ? (formData.get('numComidasDulces') || '1 comida dulce al día') : '0 (Prefiere 100% salado)',
    porcionesFruta: formData.get('porcionesFruta') || '',
    frutasFav: formData.get('frutasFav') || '',
    frutasEvitar: formData.get('frutasEvitar') || '',
    verdurasEvitar: formData.get('verdurasEvitar') || '',
    indispensables: formData.get('indispensables') || '',
    notas: formData.get('notas') || '',
    opinion: formData.get('opinion') || ''
  };

  const entreno = {
    tipo: 'entrenamiento',
    nombre: payload.nombre, email: payload.email,
    tiempoEntrenando: formData.get('tiempoEntrenando') || '',
    terminos: Object.fromEntries(TERMINOS.map((t, i) => [t, formData.get('term' + i) || ''])),
    lesiones: textoDetalle('lesiones', formData),
    tiempoSesion: textoTiempo(minutosEntre(formData.get('entrenoDesde'), formData.get('entrenoHasta'))),
    cardioPasos: formData.get('sabePasos') === 'Sí' ? formData.get('pasosDia') : 'No los sabe: los medirá un día y los enviará por WhatsApp',
    prioridad: marcados('prioridad'), diasNo: marcados('diasNo')
  };
  ['rutinaActual', 'ejerciciosMolestan', 'favEspalda', 'favPechoHombro', 'favBicepsTriceps', 'favPierna'].forEach(k => { entreno[k] = String(formData.get(k) || '').trim(); });

  try {
    const enLaApp = (await enviarALaApp(payload)) && (await enviarALaApp(entreno));
    // Google crea la carpeta de sus fotos y tarda uno o dos minutos: si la app ya tiene todo, el atleta no espera.
    const google = enviarAGoogle(payload, entreno);
    if (!enLaApp) await google;
    const estado = document.getElementById('estadoCarpeta');
    estado.textContent = 'Estoy preparando tu carpeta de fotos: espera unos 2 minutos antes de subirlas y no cierres esta página.';
    google.then(() => { estado.textContent = 'Tu carpeta está lista: ya puedes subir tus fotos.'; }, () => { estado.textContent = 'Tus respuestas ya llegaron. Si al subir las fotos te dice que no encuentra tu correo, inténtalo más tarde.'; });

    document.getElementById('avisoFlotante').classList.remove('ver');
    // Éxito: Limpiar borrador guardado
    localStorage.removeItem(DRAFT_KEY);

    // Ocultar formulario y mostrar pantalla de celebración
    form.style.display = 'none';
    const successScreen = document.getElementById('successScreen');
    successScreen.style.display = 'block';

    // Sus dos enlaces de fotos: se abren, se copian o quedan guardados en el chat de WhatsApp
    const correo = encodeURIComponent(String(payload.email).trim().toLowerCase());
    document.getElementById('btnFotosFisico').href = 'fotos-fisico.html?e=' + correo;
    document.getElementById('btnFotosGym').href = 'fotos.html?e=' + correo;
    const fisico = document.getElementById('btnFotosFisico').href, gym = document.getElementById('btnFotosGym').href;
    document.querySelectorAll('[data-copiar]').forEach(b => b.addEventListener('click', async () => {
      const link = document.getElementById(b.dataset.copiar).href;
      const msg = b.closest('.tarjeta').querySelector('.copiado');
      try { await navigator.clipboard.writeText(link); msg.textContent = 'Enlace copiado. Pégalo donde no se te pierda.'; }
      catch (e) { msg.textContent = link; }
    }));
    const faltanPasos = formData.get('sabePasos') === 'No';
    document.getElementById('tareaPasos').hidden = !faltanPasos;
    document.getElementById('btnEnviarPasos').href = 'https://wa.me/51990601120?text=' + encodeURIComponent(`Hola, Piero. Soy ${payload.nombre.trim()}. Medí mis pasos de un día normal: `);
    document.getElementById('btnAvisarWhatsApp').href = 'https://wa.me/51990601120?text=' + encodeURIComponent(
      `Hola, Piero. Soy ${payload.nombre.trim()} y ya completé mi cuestionario inicial.\n\nMis enlaces para subir mis fotos:\n\nFotos de mi físico:\n${fisico}\n\nFotos de mi gimnasio:\n${gym}` + (faltanPasos ? '\n\nMe falta medir mis pasos de un día normal. Te los envío por aquí.' : '') + (payload.cintura ? '' : '\n\nMe faltan mis medidas (cintura y cuello' + (payload.sexo === 'Mujer' ? ' y cadera' : '') + '). Te las envío por aquí.'));
    document.querySelector('.progress-container').style.display = 'none';
    document.getElementById('exitoTitulo').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });

  } catch (error) {
    console.error("Error al enviar el formulario:", error);
    avisar("No pudimos enviar tus respuestas por un problema de conexión. No se perdieron: siguen en esta página. Revisa tu internet y toca «Reintentar envío». Si no funciona, escríbeme por WhatsApp.");
    btnSubmit.disabled = false;
    btnSubmit.innerHTML = 'Reintentar envío';
  }
}

/* ===== Comidas del día con su hora (mín. 3, máx. 6) ===== */
const MEALS_MIN = 3, MEALS_MAX = 6;
function addMealRow(valor) {
  const list = document.getElementById('mealsList');
  if (!list) return;
  const n = list.children.length;
  if (n >= MEALS_MAX) return;
  const row = document.createElement('div');
  row.className = 'meal-row';
  const lbl = document.createElement('span');
  lbl.className = 'meal-label';
  lbl.textContent = 'Comida ' + (n + 1);
  const inp = document.createElement('input');
  inp.type = 'time';
  inp.name = 'mealTime' + n;
  if (n < MEALS_MIN) inp.required = true;
  if (valor) inp.value = valor;
  inp.addEventListener('input', syncMeals);
  row.appendChild(lbl);
  row.appendChild(inp);
  list.appendChild(row);
  const btn = document.getElementById('btnAddMeal');
  if (btn) { btn.style.display = list.children.length >= MEALS_MAX ? 'none' : ''; btn.textContent = 'Añadir comida ' + (list.children.length + 1); }
}
function initMeals() {
  const list = document.getElementById('mealsList');
  if (!list) return;
  for (let i = 0; i < MEALS_MIN; i++) addMealRow();
  const btn = document.getElementById('btnAddMeal');
  if (btn) btn.addEventListener('click', () => { addMealRow(); syncMeals(); });
}
function syncMeals() {
  const list = document.getElementById('mealsList');
  if (!list) return;
  const horas = Array.from(list.querySelectorAll('input[type="time"]')).map(i => i.value).filter(Boolean).sort();
  const dec = h => { const [a, b] = h.split(':'); return Number(a) + Number(b) / 60; };
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  set('comidasAlDia', horas.length ? horas.length + ' comidas' : '');
  set('horariosComidas', horas.map((h, i) => 'Comida ' + (i + 1) + ': ' + h).join(' · '));
  set('horarioDesayuno', horas[0] || '');
  set('horarioCena', horas.length ? horas[horas.length - 1] : '');
  let alm = horas[0] || '';
  horas.forEach(h => { if (Math.abs(dec(h) - 13.5) < Math.abs(dec(alm) - 13.5)) alm = h; });
  set('horarioAlmuerzo', alm);
}
