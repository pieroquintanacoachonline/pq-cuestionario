// Medidas del atleta · PQ Coach Online. Van a la app, junto a su cuestionario (worker/cuestionario.js de la app).
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const mujer = params.get('s') === 'm';
// [clave, nombre, mínimo, máximo] en cm: los mismos rangos que RANGO_MEDIDAS en la app
const MEDIDAS = [
  ['cintura', 'Cintura', 40, 200], ['cuello', 'Cuello', 20, 70], ['cadera', 'Cadera', 50, 200], ['pecho', 'Pecho', 50, 200],
  ['hombros', 'Hombros', 60, 220], ['brazo', 'Brazo', 15, 70], ['muslo', 'Muslo', 25, 110], ['pantorrilla', 'Pantorrilla', 15, 70]
];
const obligatorias = mujer ? ['cintura', 'cuello', 'cadera'] : ['cintura', 'cuello'];

if (params.get('e')) $('email').value = params.get('e');
$('grupoCorreo').hidden = !!params.get('e') && $('email').checkValidity(); // solo se pide si el enlace vino sin él
$('campos').innerHTML = MEDIDAS.map(([k, t]) => `<div><label for="${k}">${t}${obligatorias.includes(k) ? ' <span class="req">*</span>' : ''}</label><div class="input-with-unit"><input type="text" id="${k}" inputmode="decimal" autocomplete="off" maxlength="6"><span class="unit">cm</span></div></div>`).join('');

const valor = (k) => $(k).value.trim().replace(',', '.');
function revisar() {
  for (const [k, t, min, max] of MEDIDAS) {
    const v = valor(k);
    if (!v && obligatorias.includes(k)) return [k, `Falta tu medida de ${t.toLowerCase()}.`];
    if (v && !(Number(v) >= min && Number(v) <= max)) return [k, `Revisa tu medida de ${t.toLowerCase()}: va en centímetros, entre ${min} y ${max}.`];
  }
  if (Number(valor('cintura')) <= Number(valor('cuello'))) return ['cintura', 'Revisa tus medidas: la cintura tiene que ser mayor que el cuello.'];
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($('email').value.trim())) return ['email', 'Escribe un correo válido.'];
}

$('form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('err').textContent = ''; $('porWhatsApp').hidden = true;
  MEDIDAS.forEach(([k]) => { $(k).style.borderColor = ''; });
  const mal = revisar();
  if (mal) {
    $('err').textContent = mal[1];
    $(mal[0]).style.borderColor = '#EF5350';
    return $(mal[0]).focus();
  }
  const btn = $('btnEnviar'); btn.disabled = true; btn.textContent = 'Enviando…';
  const datos = Object.fromEntries(MEDIDAS.map(([k]) => [k, valor(k)]).filter(([, v]) => v));
  let error = 'No se pudieron enviar. Revisa tu internet e inténtalo otra vez, o mándamelas por WhatsApp.';
  try {
    const r = await fetch('https://app.pqcoachonline.com/api/cuestionario', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ tipo: 'medidas', email: $('email').value.trim(), ...datos }),
      signal: AbortSignal.timeout(15000)
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok) error = '';
    else if (r.status < 500 && d.error) error = d.error;
  } catch (e) { /* sin conexión: queda el mensaje de arriba */ }
  btn.disabled = false; btn.textContent = 'Enviar mis medidas';
  if (!error) {
    $('form').hidden = true; $('listo').hidden = false; $('listo').focus();
    return;
  }
  $('err').textContent = error;
  if (error.includes('correo')) $('grupoCorreo').hidden = false;
  $('porWhatsApp').href = 'https://wa.me/51990601120?text=' + encodeURIComponent('Hola, Piero. Mis medidas en cm:\n' + MEDIDAS.filter(([k]) => datos[k]).map(([k, t]) => `${t}: ${datos[k]}`).join('\n'));
  $('porWhatsApp').hidden = false;
});
