/**
 * Gustos de comida: "Me gusta" (en orden) y "No me gusta", deslizando, con botones o con el buscador.
 * Solo se eligen alimentos de esta lista: así el plan nunca tiene que interpretar texto libre.
 * Lo elegido vive en campos ocultos ("1. Papa, 2. Arroz" / "Yuca, Pasta"), que ya guarda el borrador.
 */

// grupo | nombre | otras formas de decirlo | de qué es (para el tipo de dieta) | se muestra sin buscar (1 = siempre, v = solo si no come carne)
const CATALOGO = `
p|Pechuga de pollo|gallina ave filete suprema milanesa|carne|1
p|Pavo|pavita pechuga ave|carne|1
p|Carne de res magra|carne roja vaca bistec bisteck lomo churrasco ternera asado|carne|1
p|Carne molida magra|carne picada res hamburguesa albondiga|carne|1
p|Huevo (enteros y claras)|huevos clara tortilla|huevo|1
p|Cerdo (chancho magro)|carne lomo chuleta puerco|carne|1
p|Atún al agua|atun lata conserva pescado|pescado|1
p|Pescado blanco|merluza tilapia lenguado corvina perico cojinova filete ceviche|pescado|1
p|Lentejas / Menestras|lentejita menestron legumbre|vegetal|1
p|Tofu|soya queso de soja|vegetal|v
p|Garbanzos|menestra legumbre hummus|vegetal|v
p|Frijoles|frejoles porotos judias menestra legumbre canario|vegetal|v
p|Soya texturizada|soja carne vegetal proteina de soya|vegetal|v
p|Proteína vegetal en polvo|suplemento batido vegana arveja|vegetal|v
p|Proteína whey|suero batido suplemento polvo proteina scoop|lacteo|
p|Gallina|pollo ave caldo|carne|
p|Trucha|pescado|pescado|
p|Bonito|pescado|pescado|
p|Jurel|pescado conserva|pescado|
p|Sardinas|pescado conserva lata|pescado|
p|Pallares|menestra legumbre|vegetal|
p|Arvejas|alverjas guisantes menestra legumbre|vegetal|
p|Habas|menestra legumbre|vegetal|
p|Hígado|higadito viscera sangrecita|carne|
p|Jamón de pavo|embutido fiambre jamonada|carne|
p|Cordero|carnero carne roja|carne|
p|Pato|ave|carne|
p|Tempeh|soya|vegetal|
c|Arroz|arroz blanco graneado||1
c|Papa|patata pure sancochada||1
c|Camote (batata)|boniato||1
c|Avena|hojuelas oatmeal||1
c|Pasta / Fideos|tallarines spaguetti espagueti macarrones tallarin||1
c|Pan de molde|tostada blanco||1
c|Tortillas de maíz/trigo|wrap taco burrito fajita||1
c|Choclo / Maíz|elote mazorca cancha mote||1
c|Quinoa|quinua kinua||1
c|Yuca|mandioca casaba||1
c|Pan francés|pan marraqueta baguette||
c|Pan integral|tostada||
c|Pan pita|arabe||
c|Arroz integral|arroz||
c|Plátano bellaco|platano frito verde macho tacacho||
c|Olluco|papa lisa||
c|Galletas de arroz|tortitas de arroz||
c|Cereal integral|cereales||
c|Granola|cereal||
c|Cornflakes sin azúcar|cereal hojuelas de maiz||
c|Trigo|mote de trigo||
c|Cuscús|couscous semola||
c|Kiwicha|amaranto||
g|Palta (aguacate)|guacamole||1
g|Aceite de oliva virgen|oliva extra||1
g|Almendras|frutos secos||1
g|Nueces|nuez frutos secos||1
g|Maní|cacahuate cacahuete frutos secos||1
g|Mantequilla de maní|crema de mani peanut butter cacahuate||1
g|Aceitunas|olivas||1
g|Pecanas|frutos secos nuez||
g|Pistachos|frutos secos||
g|Castañas|frutos secos cashew marañon||
g|Semillas de chía|chia||
g|Linaza|semillas lino||
g|Ajonjolí|sesamo semillas tahini||
g|Mantequilla|margarina|lacteo|
g|Coco|coco rallado aceite de coco||
f|Plátano|banana banano guineo seda||1
f|Manzana|||1
f|Fresas|frutilla||1
f|Arándanos|blueberries berries||1
f|Papaya|||1
f|Mandarina|||1
f|Naranja|||1
f|Piña|anana||1
f|Mango|||1
f|Sandía|||1
f|Uvas|||1
f|Pera|||
f|Durazno|melocoton||
f|Melón|||
f|Kiwi|||
f|Granadilla|||
f|Maracuyá|||
f|Pitahaya|fruta del dragon||
f|Aguaymanto|||
f|Chirimoya|||
f|Lúcuma|||
f|Tuna|||
f|Ciruela|||
f|Toronja|pomelo||
v|Brócoli|brecol||1
v|Betarraga|remolacha||1
v|Zanahoria|||1
v|Espinaca|||1
v|Tomate|||1
v|Cebolla|||1
v|Pepino|pepinillo||1
v|Zapallo|calabaza||1
v|Vainitas|judias verdes ejotes||1
v|Champiñones|hongos setas||1
v|Pimiento|pimenton morron||1
v|Lechuga|||
v|Coliflor|||
v|Espárragos|||
v|Berenjena|||
v|Zapallito italiano|calabacin zucchini||
v|Apio|||
v|Col|repollo||
v|Caigua|||
v|Alcachofa|||
v|Rabanito|rabano||
v|Acelga|||
v|Culantro|cilantro||
o|Galletas dulces|galleta oreo chispas||1
o|Chocolate|cacao bitter tableta||1
o|Helado|helados paleta||1
o|Gaseosa sin azúcar|coca cola zero light bebida||1
o|Pizza|||1
o|Hamburguesa|burger||1
o|Queque|torta pastel keke bizcocho postre||
o|Papas fritas de bolsa|chips snack piqueo lays||
o|Galletas saladas|soda galleta||
o|Canchita|popcorn palomitas pop corn||
o|Mermelada|jalea||
o|Miel|miel de abeja||
o|Gelatina|||
o|Café|cafe expreso americano||
o|Yogur griego|yogurt|lacteo|
o|Yogur natural|yogurt|lacteo|
o|Queso fresco|queso|lacteo|
o|Queso cottage|requeson|lacteo|
o|Leche|leche descremada fresca|lacteo|
o|Kéfir|yogurt|lacteo|
o|Barra de proteína|barrita proteica|lacteo|
o|Embutidos|hot dog salchicha chorizo jamonada|carne|
o|Salchipapa|salchipapas|carne|
o|Pollo a la brasa|pollo brasa||
o|Chifa|arroz chaufa comida china wantan||
o|Mayonesa|cremas salsa||
o|Kétchup|salsa ketchup||
o|Cerveza|alcohol trago||
o|Vino|alcohol||
o|Mariscos|camaron langostino pota calamar pulpo concha|pescado|
o|Salmón|pescado|pescado|
`;
const DIETAS = {
  'Omnívora': [], 'Flexitariana': [], 'Pescetariana': ['carne'], 'Ovolactovegetariana': ['carne', 'pescado'],
  'Lactovegetariana': ['carne', 'pescado', 'huevo'], 'Ovovegetariana': ['carne', 'pescado', 'lacteo'], 'Vegana': ['carne', 'pescado', 'huevo', 'lacteo']
};
const DONDE = { p: 'Proteínas', c: 'Carbohidratos', g: 'Grasas', f: 'Frutas (último paso)', v: 'Verduras (último paso)', o: 'Otros alimentos' };

const sinTildes = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const VACIAS = ['de', 'del', 'la', 'el', 'los', 'las', 'con', 'sin', 'al', 'en', 'un', 'una', 'mi', 'que'];
const palabras = s => sinTildes(s).split(/[^a-z0-9]+/).filter(p => p.length > 1 && !VACIAS.includes(p)).map(p => p.length > 3 ? p.replace(/s$/, '') : p);
const ALIMENTOS = CATALOGO.trim().split('\n').map(l => { const [g, n, otras, de, base] = l.split('|'); return { g, n, de, base, claves: palabras(n + ' ' + otras) }; });

/** Letras que hay que cambiar para pasar de una palabra a otra (perdona errores de dedo). */
function distancia(a, b) {
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    fila = nueva;
  }
  return fila[b.length];
}
/** "pollito sancochado" → Pechuga de pollo: gana el alimento con más palabras en común; las que no conoce se ignoran. */
function buscarAlimentos(texto, lista) {
  const q = palabras(texto);
  const puntuar = igual => {
    const con = lista.map(a => ({ a, pts: q.filter(p => a.claves.some(c => igual(p, c))).length }));
    const max = Math.max(0, ...con.map(x => x.pts));
    return max ? con.filter(x => x.pts === max).map(x => x.a) : [];
  };
  const exactos = puntuar((p, c) => c.startsWith(p));
  return exactos.length ? exactos : puntuar((p, c) => p.length > 3 && distancia(p, c) <= (p.length > 6 ? 2 : 1));
}

const dietaElegida = () => (document.querySelector('input[name="tipoDieta"]:checked') || {}).value;
const permitido = a => !(DIETAS[dietaElegida()] || []).includes(a.de);
const leerGusto = id => id ? document.getElementById(id).value.split(', ').map(x => x.replace(/^\d+\. /, '')).filter(n => ALIMENTOS.some(a => a.n === n)) : [];
function escribirGusto(id, xs, orden) {
  if (id) document.getElementById(id).value = xs.map((n, i) => (orden ? `${i + 1}. ` : '') + n).join(', ');
}
const ICONO = {
  no: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  si: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
};
const VISIBLES = 6;

function pintarGusto(caja) {
  const { si, no, cat, orden, todos } = caja.dataset;
  const gusta = leerGusto(si), evita = leerGusto(no);
  const zona = (tipo, xs, vacio) => {
    const ul = caja.querySelector(`.zona-${tipo} ul`);
    if (!ul) return;
    ul.innerHTML = xs.map((n, i) => {
      const num = tipo === 'si' && orden !== undefined;
      return `<li data-n="${n}">${num ? `<b>${i + 1}</b>` : ''}<span>${n}</span>${num && i ? `<button type="button" data-a="subir" aria-label="Subir ${n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 12l6-6 6 6"/></svg></button>` : ''}<button type="button" data-a="quitar" aria-label="Quitar ${n}">${ICONO.no}</button></li>`;
    }).join('') || `<li class="vacio">${vacio}</li>`;
  };
  zona('si', gusta, 'Aún nada');
  zona('no', evita, si ? 'Aún nada' : 'Nada por ahora');
  const texto = caja.querySelector('.buscar').value.trim();
  const libres = ALIMENTOS.filter(a => a.g === cat && permitido(a) && !gusta.includes(a.n) && !evita.includes(a.n));
  let ver, nota = '';
  if (texto) {
    ver = buscarAlimentos(texto, libres).slice(0, VISIBLES);
    if (!ver.length) {
      const puesto = buscarAlimentos(texto, ALIMENTOS.filter(a => gusta.includes(a.n) || evita.includes(a.n)))[0];
      const otro = buscarAlimentos(texto, ALIMENTOS.filter(a => a.g !== cat && permitido(a)))[0];
      nota = puesto ? `Ya lo tienes elegido: ${puesto.n}.` : otro ? `${otro.n} está en ${DONDE[otro.g]}.` : 'No lo encuentro. Escríbemelo en el último paso, en «¿Algo más que deba saber?».';
    }
  } else {
    const sinCarne = (DIETAS[dietaElegida()] || []).includes('carne');
    const base = libres.filter(a => a.base === '1' || (a.base === 'v' && sinCarne));
    ver = si && todos === undefined ? base.slice(0, VISIBLES) : base;
    if (base.length > ver.length) nota = `<button type="button" class="ver-mas" data-a="todos">Ver ${base.length - ver.length} más</button>`;
  }
  caja.querySelector('.lista').innerHTML = ver.map(a => si
    ? `<li class="alim" data-n="${a.n}"><button type="button" data-a="no" aria-label="No me gusta: ${a.n}">${ICONO.no}</button><span>${a.n}</span><button type="button" data-a="si" aria-label="Me gusta: ${a.n}">${ICONO.si}</button></li>`
    : `<li data-n="${a.n}"><button type="button" class="tocar" data-a="no">${a.n}</button></li>`).join('');
  caja.querySelector('.nota').innerHTML = nota;
}

function decidirGusto(caja, n, accion) {
  const { si, no, orden } = caja.dataset;
  let gusta = leerGusto(si), evita = leerGusto(no);
  if (accion === 'subir') {
    const i = gusta.indexOf(n);
    [gusta[i - 1], gusta[i]] = [gusta[i], gusta[i - 1]];
  } else {
    gusta = gusta.filter(x => x !== n);
    evita = evita.filter(x => x !== n);
    if (accion === 'si') gusta.push(n);
    if (accion === 'no') evita.push(n);
  }
  escribirGusto(si, gusta, orden !== undefined);
  escribirGusto(no, evita);
  caja.querySelector('.buscar').value = '';
  pintarGusto(caja);
  caja.querySelector('.dicho').textContent = { si: `${n}: me gusta`, no: `${n}: ${si ? 'no me gusta' : 'lo evito'}`, quitar: `${n}: quitado`, subir: `${n}: ahora es tu ${gusta.indexOf(n) + 1}.ª opción` }[accion];
  document.getElementById(no).dispatchEvent(new Event('change', { bubbles: true }));
}

/** Arrastrar una fila: a la derecha me gusta, a la izquierda no. En vertical la página baja con normalidad. */
function deslizar(caja) {
  let fila, x0, dx;
  const soltar = decide => {
    if (!fila) return;
    const f = fila, d = dx;
    fila = null;
    f.classList.remove('va-si', 'va-no', 'moviendo');
    f.style.transform = '';
    if (decide && Math.abs(d) > 70) decidirGusto(caja, f.dataset.n, d > 0 ? 'si' : 'no');
  };
  caja.addEventListener('pointerdown', e => { fila = e.target.closest('button') ? null : e.target.closest('.alim'); x0 = e.clientX; dx = 0; });
  caja.addEventListener('pointermove', e => {
    if (!fila) return;
    dx = e.clientX - x0;
    if (Math.abs(dx) < 6) return;
    if (!fila.classList.contains('moviendo')) { fila.classList.add('moviendo'); fila.setPointerCapture(e.pointerId); }
    fila.style.transform = `translateX(${dx}px)`;
    fila.classList.toggle('va-si', dx > 70);
    fila.classList.toggle('va-no', dx < -70);
  });
  caja.addEventListener('pointerup', () => soltar(true));
  caja.addEventListener('pointercancel', () => soltar(false));
}

/** Al cambiar el tipo de dieta desaparece lo que no come, también si ya lo había elegido. */
function aplicarDieta() {
  document.querySelectorAll('[data-gusto]').forEach(caja => {
    const { si, no, orden } = caja.dataset, vale = n => permitido(ALIMENTOS.find(a => a.n === n));
    escribirGusto(si, leerGusto(si).filter(vale), orden !== undefined);
    escribirGusto(no, leerGusto(no).filter(vale));
    pintarGusto(caja);
  });
  const sinLacteos = (DIETAS[dietaElegida()] || []).includes('lacteo'), bloque = document.getElementById('bloqueLacteos');
  if (sinLacteos !== bloque.hidden) document.querySelectorAll('input[name="lacteos"]').forEach(r => { r.checked = sinLacteos && r.value.startsWith('No consumo'); });
  bloque.hidden = sinLacteos;
}

function initGustos() {
  document.querySelectorAll('[data-gusto]').forEach(caja => {
    const { si, gusto } = caja.dataset;
    caja.innerHTML = `<div class="zonas${si ? '' : ' una'}"><div class="zona zona-no"><h4>${si ? 'No me gusta' : 'Prefiero evitar'}</h4><ul></ul></div>${si ? '<div class="zona zona-si"><h4>Me gusta</h4><ul></ul></div>' : ''}</div>
      <input type="text" class="buscar" autocomplete="off" enterkeyhint="search" aria-label="Buscar ${gusto}" placeholder="${si ? 'Buscar o añadir' : 'Buscar'} ${gusto}">
      <ul class="lista${si ? '' : ' toques'}"></ul><div class="nota"></div><p class="dicho" role="status"></p>`;
    caja.addEventListener('click', e => {
      const b = e.target.closest('button[data-a]');
      if (!b) return;
      if (b.dataset.a === 'todos') { caja.dataset.todos = ''; return pintarGusto(caja); }
      const enLista = b.closest('.lista'), pos = enLista ? [...enLista.children].indexOf(b.closest('li')) : 0;
      decidirGusto(caja, b.closest('li').dataset.n, b.dataset.a);
      // Con teclado, el foco sigue en la fila que ocupa su lugar
      const filas = caja.querySelectorAll('.lista li'), sig = filas[Math.min(pos, filas.length - 1)];
      const foco = sig && sig.querySelector(`[data-a="${b.dataset.a}"]`);
      if (enLista && foco) foco.focus({ preventScroll: true });
    });
    const buscar = caja.querySelector('.buscar');
    buscar.addEventListener('input', () => pintarGusto(caja));
    buscar.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
    if (si) deslizar(caja);
  });
  document.querySelectorAll('input[name="tipoDieta"]').forEach(r => r.addEventListener('change', aplicarDieta));
  aplicarDieta();
}
