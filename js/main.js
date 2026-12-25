/* ==========================================================
   Enlaces — Puai
   Sitio titular
   ========================================================== */

const CONFIG = {
  tituloInicial: 'Enlaces',
  zonaHoraria: 'America/Santiago',
  ciudad: 'SANTIAGO',
};

const movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');
const conMouse = window.matchMedia('(hover: hover) and (pointer: fine)');
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/* ==========================================================
   1. Titular
   ========================================================== */

const titulo = document.querySelector('.titulo');
const tituloTexto = document.querySelector('.titulo__texto');
const tarjeta = document.querySelector('.tarjeta');

// Esto ajusta el tamaño para que la palabra llene el ancho sin salirse 
function ajustarTitulo() {
  const base = tarjeta.clientWidth * 0.20;   // tamaño de "Enlaces" mish
  titulo.style.fontSize = base + 'px';
  const disponible = titulo.clientWidth;
  const ocupado = tituloTexto.scrollWidth;
  if (ocupado > disponible) {
    titulo.style.fontSize = (base * disponible / ocupado) + 'px';
  }
}

let palabraActual = CONFIG.tituloInicial;
let turno = 0;

async function cambiarTitulo(palabra) {
  if (palabra === palabraActual) return;
  palabraActual = palabra;
  const miTurno = ++turno;

  if (movimientoReducido.matches || !tituloTexto.animate) {
    tituloTexto.textContent = palabra;
    ajustarTitulo();
    return;
  }

  // Sale hacia la izquierda, como un tranvía que pasa
  await tituloTexto.animate(
    [
      { transform: 'translateX(0)', opacity: 1 },
      { transform: 'translateX(-5%)', opacity: 0 },
    ],
    { duration: 130, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' }
  ).finished.catch(() => {});

  if (miTurno !== turno) return;            // llegó otro hover mientras tanto
  tituloTexto.textContent = palabra;
  ajustarTitulo();

  // y la nueva entra desde la derecha y frena de golpe
  tituloTexto.animate(
    [
      { transform: 'translateX(7%)', opacity: 0 },
      { transform: 'translateX(0)', opacity: 1 },
    ],
    { duration: 260, easing: 'cubic-bezier(.15,.85,.25,1)', fill: 'forwards' }
  );
}

let temporizadorVuelta;

document.querySelectorAll('.menu__link').forEach((link) => {
  const palabra = link.dataset.titulo || link.textContent.trim();
  const activar = () => {
    clearTimeout(temporizadorVuelta);
    cambiarTitulo(palabra);
  };
  link.addEventListener('mouseenter', activar);
  link.addEventListener('focus', activar);
});

// Vuelve a "Enlaces" al salir del menú
const menu = document.querySelector('.menu');
const volver = () => {
  clearTimeout(temporizadorVuelta);
  temporizadorVuelta = setTimeout(() => cambiarTitulo(CONFIG.tituloInicial), 180);
};
menu.addEventListener('mouseleave', volver);
menu.addEventListener('focusout', (e) => {
  if (!menu.contains(e.relatedTarget)) volver();
});

/* ---------- En celular: el titular rota solo, como un letrero ----------
   En pantallas táctiles no hay "pasar el mouse", así que el titular va
   mostrando cada link (y lo subraya) cada pocos segundos. */

const tactil = window.matchMedia('(hover: none)');
const links = [...document.querySelectorAll('.menu__link')];
const secuencia = [
  { palabra: CONFIG.tituloInicial, link: null },
  ...links.map((link) => ({ palabra: link.dataset.titulo || link.textContent.trim(), link })),
];
let indiceRotacion = 0;
let temporizadorRotacion = null;

function siguienteRotacion() {
  links.forEach((l) => l.classList.remove('menu__link--activo'));
  indiceRotacion = (indiceRotacion + 1) % secuencia.length;
  const { palabra, link } = secuencia[indiceRotacion];
  if (link) link.classList.add('menu__link--activo');
  cambiarTitulo(palabra);
  // "Enlaces" se queda un poco más que el resto
  temporizadorRotacion = setTimeout(siguienteRotacion, indiceRotacion === 0 ? 3600 : 2200);
}

function detenerRotacion() {
  clearTimeout(temporizadorRotacion);
  temporizadorRotacion = null;
}

function configurarRotacion() {
  detenerRotacion();
  const activa = tactil.matches && !movimientoReducido.matches && !document.hidden;
  if (activa) {
    temporizadorRotacion = setTimeout(siguienteRotacion, 2500);
  } else {
    links.forEach((l) => l.classList.remove('menu__link--activo'));
    indiceRotacion = 0;
    cambiarTitulo(CONFIG.tituloInicial);
  }
}

configurarRotacion();
tactil.addEventListener('change', configurarRotacion);
movimientoReducido.addEventListener('change', configurarRotacion);
document.addEventListener('visibilitychange', configurarRotacion);  // pausa si la pestaña no se ve

let ajustePendiente = false;
window.addEventListener('resize', () => {
  if (ajustePendiente) return;
  ajustePendiente = true;
  requestAnimationFrame(() => {
    ajustePendiente = false;
    ajustarTitulo();
  });
});
if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarTitulo);
ajustarTitulo();

/* ==========================================================
   2. El reloj de estacion de metro o tren pq nunca lo he visto en el metro la verdad
   ========================================================== */

const ALFABETO = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:';
const fila = document.querySelector('.reloj__fila');
const reloj = document.querySelector('.reloj');

function horaSantiago() {
  return new Intl.DateTimeFormat('es-CL', {
    timeZone: CONFIG.zonaHoraria,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
}

const textoReloj = (hora) => `${CONFIG.ciudad} ${hora}`;

// Una celda por letra; el espacio queda como celda vacía
const celdas = [...textoReloj('00:00')].map((c) => {
  const celda = document.createElement('span');
  celda.className = c === ' ' ? 'celda celda--vacia' : 'celda';
  celda.textContent = ' ';
  fila.appendChild(celda);
  return celda;
});
fila.setAttribute('aria-hidden', 'true');

function mostrar(celda, letra) {
  celda.textContent = letra;
  if (movimientoReducido.matches) return;
  celda.classList.remove('celda--gira');
  void celda.offsetWidth;                   // reinicia la animación
  celda.classList.add('celda--gira');
}

async function girarCelda(celda, destino, retraso) {
  if (celda.textContent === destino) return;
  if (movimientoReducido.matches) {
    celda.textContent = destino;
    return;
  }
  await esperar(retraso);
  let i = Math.max(0, ALFABETO.indexOf(celda.textContent));
  const vueltas = 4 + Math.floor(Math.random() * 6);
  for (let paso = 0; paso < vueltas; paso++) {
    i = (i + 1 + Math.floor(Math.random() * 3)) % ALFABETO.length;
    mostrar(celda, ALFABETO[i]);
    await esperar(55);
  }
  mostrar(celda, destino);
}

let horaActual = '';

function actualizarReloj() {
  const hora = horaSantiago();
  if (hora === horaActual) return;
  horaActual = hora;
  [...textoReloj(hora)].forEach((letra, i) => girarCelda(celdas[i], letra, i * 40));
  reloj.setAttribute('aria-label', `Hora en Santiago: ${hora}`);
}

actualizarReloj();
// Espera al próximo minuto exacto y después revisa una vez por minuto
setTimeout(() => {
  actualizarReloj();
  setInterval(actualizarReloj, 60000);
}, 60000 - (Date.now() % 60000) + 50);

/* ==========================================================
   3. Parallax con el mouse
   Mueve solo dos capas con transform (sin variables CSS globales,
   para no recalcular los estilos de toda la página en cada cuadro).
   ========================================================== */

const capaFondo = document.querySelector('.fondo-parallax');
let objetivoX = 0, objetivoY = 0, actualX = 0, actualY = 0;
let animando = false;

function pintar() {
  capaFondo.style.transform = `translate3d(${(actualX * -14).toFixed(2)}px, ${(actualY * -10).toFixed(2)}px, 0)`;
  tarjeta.style.transform = `translate3d(${(actualX * 8).toFixed(2)}px, ${(actualY * 6).toFixed(2)}px, 0)`;
}

function paso() {
  actualX += (objetivoX - actualX) * 0.08;
  actualY += (objetivoY - actualY) * 0.08;
  pintar();
  if (Math.abs(objetivoX - actualX) > 0.002 || Math.abs(objetivoY - actualY) > 0.002) {
    requestAnimationFrame(paso);
  } else {
    animando = false;
  }
}

function moverHacia(x, y) {
  objetivoX = x;
  objetivoY = y;
  if (!animando) {
    animando = true;
    requestAnimationFrame(paso);
  }
}

const alMover = (e) => moverHacia(
  (e.clientX / window.innerWidth) * 2 - 1,
  (e.clientY / window.innerHeight) * 2 - 1
);
const alSalir = () => moverHacia(0, 0);

function configurarParallax() {
  const activo = conMouse.matches && !movimientoReducido.matches;
  window.removeEventListener('pointermove', alMover);
  document.removeEventListener('mouseleave', alSalir);
  if (activo) {
    window.addEventListener('pointermove', alMover, { passive: true });
    document.addEventListener('mouseleave', alSalir);
  } else {
    objetivoX = objetivoY = actualX = actualY = 0;
    capaFondo.style.transform = '';
    tarjeta.style.transform = '';
  }
}

configurarParallax();
movimientoReducido.addEventListener('change', configurarParallax);
conMouse.addEventListener('change', configurarParallax);
