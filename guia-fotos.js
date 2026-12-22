// Tutorial de fotos del físico: el mismo al terminar el cuestionario y en la página donde se suben.
document.querySelectorAll('[data-guia-fotos]').forEach(caja => {
  const fotos = [
    ['frente', 'De frente', 'Brazos relajados a los lados'],
    ['perfil', 'Lado derecho', 'Brazos levantados al frente'],
    ['perfil_izq', 'Lado izquierdo', 'Brazos abajo, relajados'],
    ['espalda', 'De espalda', 'Brazos relajados a los lados']
  ];
  caja.innerHTML = `
    <svg class="guia-plano" viewBox="0 0 340 196" role="img" aria-label="El teléfono va a un metro y medio de ti y a un metro del suelo">
      <path d="M12 176H328" class="suelo"/><path d="M66 176V104M66 150l-16 26M66 150l16 26" class="linea"/>
      <rect x="55" y="62" width="22" height="40" rx="5" class="linea"/><circle cx="66" cy="69" r="1.6" class="punto"/>
      <path d="M86 82H226" class="medida"/><text x="156" y="73">1,5 m</text>
      <path d="M28 82V174" class="medida"/><text x="28" y="73">1 m</text>
      <image href="guia/frente.svg" x="215" y="22" width="117" height="155"/>
    </svg>
    <ul class="guia-puntos">
      <li><strong>Teléfono:</strong> a 1,5 m de ti y a 1 m del suelo. Pide ayuda o usa un trípode con temporizador.</li>
      <li><strong>Encuadre:</strong> de la cabeza a los pies, sin cortar los brazos.</li>
      <li><strong>Ropa:</strong> mujer, ropa de baño o top y short pequeño. Hombre, short pequeño y ligero o bóxer. Evita jean y buzo.</li>
      <li><strong>Luz:</strong> usa siempre el mismo lugar y la misma luz, de preferencia natural.</li>
    </ul>
    <ol class="guia-poses">${fotos.map(([img, t, d], i) => `<li><img src="guia/${img}.svg" alt="" width="160" height="212"><b>${i + 1}</b><strong>${t}</strong><small>${d}</small></li>`).join('')}</ol>`;
});
