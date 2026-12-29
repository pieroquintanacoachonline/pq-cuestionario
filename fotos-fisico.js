// Fotos de estado físico · PQ Coach Online
// Mínimo 4 fotos (las de la guía) y las extras que quiera; el coach las selecciona.
const WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbzTcYeMO610XLqb2nJJdSJLRzZd5e2ZrTbsadgWKV67HirPgeRZ7fW5drXb37UrfB41/exec";
const MAX_FOTOS = 24;
const LADO_MAX = 1600;
const CALIDAD = 0.8;

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
if (params.get('e')) $('email').value = params.get('e');
$('grupoCorreo').hidden = !!params.get('e') && $('email').checkValidity(); // solo se pide si el enlace vino sin él

function reducir(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, LADO_MAX / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => b ? resolve(b) : reject(new Error('No se pudo reducir la foto')), 'image/jpeg', CALIDAD);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la foto')); };
    img.src = url;
  });
}
function aBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = () => reject(new Error('No se pudo leer la foto'));
    r.readAsDataURL(blob);
  });
}
// La foto va a dos sitios: la app (queda en su cuenta) y Drive (respaldo). Con que llegue a uno, cuenta como subida.
async function aLaApp(email, tipo, blob) {
  const f = new FormData();
  f.append('email', email); f.append('tipo', tipo); f.append('foto', blob, 'foto.jpg');
  const r = await fetch('https://app.pqcoachonline.com/api/cuestionario/foto', { method: 'POST', body: f, signal: AbortSignal.timeout(40000) });
  return r.ok;
}
async function enviar(payload) {
  const resp = await fetch(WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) });
  return resp.json();
}

$('btnSubir').addEventListener('click', async () => {
  const email = $('email').value.trim().toLowerCase();
  const err = $('err'); err.textContent = '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = 'Escribe un correo válido.'; return; }
  const files = [...$('fotos').files].slice(0, MAX_FOTOS);
  if (files.length < 4) { err.textContent = 'Sube al menos las 4 fotos de la guía.'; return; }
  const cola = files.map((f, i) => ({ file: f, nombre: 'foto-' + (i + 1) }));  const lista = $('lista'); lista.innerHTML = '';
  cola.forEach((c, i) => { const li = document.createElement('li'); li.id = 'f_' + i; li.innerHTML = '<span></span><span class="wait">En espera</span>'; li.firstChild.textContent = c.nombre; lista.appendChild(li); });
  const btn = $('btnSubir'); btn.disabled = true; btn.textContent = 'Subiendo…';
  let ok = 0, fallos = 0, detener = '';
  for (let i = 0; i < cola.length && !detener; i++) {
    const estado = document.querySelector('#f_' + i + ' span:last-child');
    estado.className = 'wait'; estado.textContent = 'Subiendo…';
    try {
      const blob = await reducir(cola[i].file);
      const data = await aBase64(blob);
      const [drive, app] = await Promise.allSettled([enviar({ tipo: 'foto_gimnasio', categoria: 'fisico', email, nombre: cola[i].nombre + '.jpg', mime: 'image/jpeg', data, ultima: i === cola.length - 1 }), aLaApp(email, 'fisico', blob)]);
      const r = app.value ? { status: 'ok' } : drive.value || { message: 'Falló, reintenta' };
      if (r.status === 'ok') { ok++; estado.className = 'ok'; estado.textContent = 'Subida'; }
      else { fallos++; estado.className = 'bad'; estado.textContent = r.message || 'Error'; if (r.fatal) detener = r.message; }
    } catch (e) { fallos++; estado.className = 'bad'; estado.textContent = 'Falló, reintenta'; }
    $('resumen').textContent = ok + ' de ' + cola.length + ' subidas';
  }
  btn.disabled = false; btn.textContent = 'Subir fotos';
  if (detener) err.textContent = detener;
  else if (fallos) err.textContent = fallos + ' foto(s) no se subieron. Vuelve a elegirlas y toca "Subir fotos".';
  else $('resumen').textContent = 'Listo: ' + ok + ' foto(s) subidas. Ya las puedo ver.';
});
