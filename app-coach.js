// Deja una copia de las respuestas en la app del coach (bandeja "Nuevos ingresos").
// Si no se puede, no frena al atleta: la respuesta igual llega por Google.
async function enviarALaApp(payload) {
  for (let intento = 0; intento < 2; intento++) {
    try {
      const r = await fetch('https://app.pqcoachonline.com/api/cuestionario', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      if (r.ok || r.status < 500) return r.ok;
    } catch (e) { /* sin conexión o muy lento: un intento más */ }
  }
  return false;
}
