// Opcional: pega aquí rutas manuales de tus mejores capturas (ej. 'assets/img/682/scp-682-1.jpg')
const HERO_IMAGENES = [];

const estado = {
  expedientes: [],
  busqueda: '',
  claseActiva: 'Todos',
  filtroExtra: 'TODOS',
  anexosActivos: [],
  indiceLightbox: 0
};

const dom = {
  contador: document.getElementById('contador-expedientes'),
  logoInicio: document.getElementById('logo-inicio'),
  heroPortada: document.getElementById('hero-portada'),
  heroCollage: document.getElementById('hero-collage'),
  vistaCatalogo: document.getElementById('vista-catalogo'),
  vistaExpediente: document.getElementById('vista-expediente'),
  buscador: document.getElementById('buscador'),
  filtrosClase: document.querySelectorAll('.filtro-btn'),
  filtrosExtra: document.querySelectorAll('.filtro-extra-btn'),
  botonesAleatorio: document.querySelectorAll('[data-accion="aleatorio"]'),
  gridCatalogo: document.getElementById('grid-catalogo'),
  estadoVacio: document.getElementById('estado-vacio'),
  btnVolver: document.getElementById('btn-volver'),
  expedienteRuta: document.getElementById('expediente-ruta'),
  videoIframe: document.getElementById('expediente-video'),
  fichaCodigo: document.getElementById('ficha-codigo'),
  fichaClase: document.getElementById('ficha-clase'),
  fichaNombre: document.getElementById('ficha-nombre'),
  fichaSitio: document.getElementById('ficha-sitio'),
  fichaResumen: document.getElementById('ficha-resumen'),
  fichaYoutube: document.getElementById('ficha-youtube'),
  expedienteInferior: document.getElementById('expediente-inferior'),
  bloqueNotaExtra: document.getElementById('bloque-nota-extra'),
  contenidoNotaExtra: document.getElementById('contenido-nota-extra'),
  bloqueAnexos: document.getElementById('bloque-anexos'),
  gridAnexos: document.getElementById('grid-anexos'),
  lightbox: document.getElementById('lightbox'),
  lightboxCerrar: document.getElementById('lightbox-cerrar'),
  lightboxPrev: document.getElementById('lightbox-prev'),
  lightboxNext: document.getElementById('lightbox-next'),
  lightboxImg: document.getElementById('lightbox-img'),
  lightboxPie: document.getElementById('lightbox-pie')
};

async function cargarExpedientes() {
  try {
    const respuesta = await fetch('data/scps.json');
    if (!respuesta.ok) throw new Error('Error al cargar la base de datos.');
    estado.expedientes = await respuesta.json();
    dom.contador.textContent = String(estado.expedientes.length).padStart(2, '0');
    pintarCollageHero(estado.expedientes);
    pintarCatalogo();
    sincronizarRuta();
  } catch (error) {
    dom.gridCatalogo.innerHTML = '';
    dom.estadoVacio.classList.remove('oculto');
    dom.estadoVacio.querySelector('.estado-vacio-codigo').textContent = 'ERROR DE CONEXIÓN CON EL ARCHIVO';
    dom.estadoVacio.querySelector('.estado-vacio-texto').textContent = 'Abre la aplicación desde un servidor local para leer data/scps.json.';
  }
}

function pintarCollageHero(expedientes) {
  dom.heroCollage.innerHTML = '';

  const intercalar = (grupo) => {
    const listas = grupo
      .map((scp) => (Array.isArray(scp.anexos) ? scp.anexos.filter(Boolean) : []))
      .filter((lista) => lista.length > 0);
    if (listas.length === 0) return [];
    const salida = [];
    const maxRondas = Math.max(...listas.map((l) => l.length));
    for (let r = 0; r < maxRondas; r++) {
      listas.forEach((l) => { if (l[r]) salida.push(l[r]); });
    }
    return salida;
  };

  let rutas = HERO_IMAGENES.filter(Boolean);
  if (rutas.length === 0) {
    rutas = intercalar(expedientes.filter((scp) => scp.mejorValorado === true));
    if (rutas.length < 8) {
      rutas = rutas.concat(intercalar(expedientes.filter((scp) => scp.mejorValorado !== true)));
    }
  }

  if (rutas.length === 0) return;

  const filas = [
    rutas.filter((_, i) => i % 2 === 0),
    rutas.filter((_, i) => i % 2 === 1)
  ];
  if (filas[1].length === 0) filas[1] = [...filas[0]];

  const fragmento = document.createDocumentFragment();
  filas.forEach((base) => {
    const fila = document.createElement('div');
    fila.className = 'hero-row';
    const pista = document.createElement('div');
    pista.className = 'hero-track';

    const cantidadBase = Math.max(8, base.length);
    const secuencia = Array.from({ length: cantidadBase }, (_, i) => base[i % base.length]);
    [...secuencia, ...secuencia].forEach((src) => {
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.loading = 'eager';
      img.decoding = 'async';
      pista.appendChild(img);
    });

    fila.appendChild(pista);
    fragmento.appendChild(fila);
  });

  dom.heroCollage.appendChild(fragmento);
}

function iniciarEventos() {
  dom.buscador.addEventListener('input', (e) => {
    estado.busqueda = e.target.value.trim().toLowerCase();
    pintarCatalogo();
  });

  dom.filtrosClase.forEach((boton) => {
    boton.addEventListener('click', () => {
      dom.filtrosClase.forEach((b) => b.classList.remove('activo'));
      boton.classList.add('activo');
      estado.claseActiva = boton.dataset.clase;
      pintarCatalogo();
    });
  });

  dom.filtrosExtra.forEach((boton) => {
    boton.addEventListener('click', () => {
      dom.filtrosExtra.forEach((b) => b.classList.remove('activo'));
      boton.classList.add('activo');
      estado.filtroExtra = boton.dataset.extra;
      pintarCatalogo();
    });
  });

  dom.botonesAleatorio.forEach((boton) => {
    boton.addEventListener('click', abrirAleatorio);
  });

  dom.btnVolver.addEventListener('click', () => volverAlCatalogo());
  dom.logoInicio.addEventListener('click', (e) => {
    e.preventDefault();
    volverAlCatalogo();
  });

  dom.lightboxCerrar.addEventListener('click', cerrarLightbox);
  dom.lightboxPrev.addEventListener('click', () => abrirLightbox(estado.indiceLightbox - 1));
  dom.lightboxNext.addEventListener('click', () => abrirLightbox(estado.indiceLightbox + 1));
  dom.lightbox.addEventListener('click', (e) => {
    if (e.target === dom.lightbox) cerrarLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (dom.lightbox.classList.contains('oculto')) return;
    if (e.key === 'Escape') cerrarLightbox();
    if (e.key === 'ArrowLeft' && estado.anexosActivos.length > 1) abrirLightbox(estado.indiceLightbox - 1);
    if (e.key === 'ArrowRight' && estado.anexosActivos.length > 1) abrirLightbox(estado.indiceLightbox + 1);
  });

  window.addEventListener('hashchange', sincronizarRuta);
}

function sincronizarRuta() {
  const id = decodeURIComponent(window.location.hash.replace('#', '')).trim();
  const existe = estado.expedientes.some((scp) => scp.id.toLowerCase() === id.toLowerCase());

  if (id && existe) {
    abrirExpediente(id, false);
  } else {
    volverAlCatalogo(false);
  }
}

function filtrarExpedientes() {
  return estado.expedientes.filter((scp) => {
    const coincideClase = estado.claseActiva === 'Todos' || scp.clase === estado.claseActiva;
    const texto = `${scp.id} ${scp.nombre}`.toLowerCase();
    const coincideTexto = texto.includes(estado.busqueda);

    let coincideExtra = true;
    if (estado.filtroExtra === '1-100') {
      const numero = parseInt(scp.id.replace(/\D/g, ''), 10);
      coincideExtra = !Number.isNaN(numero) && numero >= 1 && numero <= 100;
    } else if (estado.filtroExtra === 'MEJOR VALORADOS') {
      coincideExtra = scp.mejorValorado === true;
    }

    return coincideClase && coincideTexto && coincideExtra;
  });
}

function pintarCatalogo() {
  const filtrados = filtrarExpedientes();
  dom.gridCatalogo.innerHTML = '';

  if (filtrados.length === 0) {
    dom.estadoVacio.classList.remove('oculto');
    return;
  }

  dom.estadoVacio.classList.add('oculto');

  const fragmento = document.createDocumentFragment();
  filtrados.forEach((scp) => {
    const usaYoutube = !scp.portada;
    const portada = usaYoutube
      ? `https://img.youtube.com/vi/${scp.youtubeId}/maxresdefault.jpg`
      : scp.portada;
    const claseSlug = scp.clase.toLowerCase();

    const tarjeta = document.createElement('a');
    tarjeta.className = 'scp-card';
    tarjeta.href = `#${scp.id}`;
    tarjeta.innerHTML = `
      <div class="scp-thumb-wrap">
        <img class="scp-thumb" alt="Portada de ${scp.id} - ${scp.nombre}" loading="lazy">
      </div>
      <div class="scp-card-body">
        <div class="scp-card-meta">
          <span class="scp-codigo">${scp.id}</span>
          <span class="badge badge-${claseSlug}">${scp.clase}</span>
        </div>
        <h2 class="scp-nombre">${scp.nombre}</h2>
      </div>
    `;

    const img = tarjeta.querySelector('.scp-thumb');
    if (usaYoutube) {
      const usarFallback = () => {
        if (img.dataset.fallbackAplicado) return;
        img.dataset.fallbackAplicado = '1';
        img.onerror = null;
        img.onload = null;
        img.src = `https://img.youtube.com/vi/${scp.youtubeId}/hqdefault.jpg`;
      };
      img.onerror = usarFallback;
      img.onload = () => {
        if (img.naturalWidth <= 120) usarFallback();
      };
    }
    img.src = portada;

    fragmento.appendChild(tarjeta);
  });

  dom.gridCatalogo.appendChild(fragmento);
}

function abrirExpediente(id, actualizarHash = true) {
  const scp = estado.expedientes.find((item) => item.id.toLowerCase() === id.toLowerCase());
  if (!scp) return;

  if (actualizarHash && window.location.hash !== `#${scp.id}`) {
    window.location.hash = scp.id;
    return;
  }

  const claseSlug = scp.clase.toLowerCase();
  dom.expedienteRuta.textContent = `ARCHIVO ${scp.id}`;

  dom.fichaCodigo.textContent = scp.id;
  dom.fichaClase.textContent = scp.clase;
  dom.fichaClase.className = `badge badge-${claseSlug}`;
  dom.fichaNombre.textContent = scp.nombre;
  dom.fichaSitio.textContent = scp.sitio;
  dom.fichaResumen.textContent = scp.resumen;
  dom.fichaYoutube.href = `https://www.youtube.com/watch?v=${scp.youtubeId}`;

  const hayAnexos = pintarAnexos(scp.anexos || []);
  const hayNota = pintarNotaExtra(scp.notaExtra);
  dom.expedienteInferior.classList.toggle('oculto', !hayAnexos && !hayNota);

  dom.heroPortada.classList.add('oculto');
  dom.vistaCatalogo.classList.add('oculto');
  dom.vistaExpediente.classList.remove('oculto');

  dom.videoIframe.title = `Expediente ${scp.id}: ${scp.nombre}`;
  dom.videoIframe.src = `https://www.youtube.com/embed/${scp.youtubeId}?rel=0`;
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function volverAlCatalogo(actualizarHash = true) {
  if (actualizarHash && window.location.hash) {
    history.pushState(null, '', window.location.pathname + window.location.search);
  }
  dom.videoIframe.src = '';
  dom.vistaExpediente.classList.add('oculto');
  dom.heroPortada.classList.remove('oculto');
  dom.vistaCatalogo.classList.remove('oculto');
  cerrarLightbox();
}

function abrirAleatorio() {
  if (estado.expedientes.length === 0) return;
  const indice = Math.floor(Math.random() * estado.expedientes.length);
  abrirExpediente(estado.expedientes[indice].id);
}

function pintarNotaExtra(texto) {
  const limpio = typeof texto === 'string' ? texto.trim() : '';
  if (!limpio) {
    dom.bloqueNotaExtra.classList.add('oculto');
    dom.contenidoNotaExtra.textContent = '';
    return false;
  }

  dom.contenidoNotaExtra.textContent = limpio;
  dom.bloqueNotaExtra.classList.remove('oculto');
  return true;
}

function pintarAnexos(anexos) {
  dom.gridAnexos.innerHTML = '';
  estado.anexosActivos = Array.isArray(anexos) ? anexos.filter(Boolean) : [];

  if (estado.anexosActivos.length === 0) {
    dom.bloqueAnexos.classList.add('oculto');
    return false;
  }

  dom.bloqueAnexos.classList.remove('oculto');

  const fragmento = document.createDocumentFragment();
  estado.anexosActivos.forEach((ruta, indice) => {
    const etiqueta = `REGISTRO ${String(indice + 1).padStart(2, '0')}`;
    const figura = document.createElement('figure');
    figura.className = 'anexo-card';
    figura.setAttribute('tabindex', '0');
    figura.innerHTML = `
      <div class="anexo-thumb-wrap">
        <img src="${ruta}" alt="${etiqueta}" loading="lazy">
      </div>
      <figcaption class="anexo-pie">${etiqueta}</figcaption>
    `;

    figura.addEventListener('click', () => abrirLightbox(indice));
    figura.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        abrirLightbox(indice);
      }
    });
    fragmento.appendChild(figura);
  });

  dom.gridAnexos.appendChild(fragmento);
  return true;
}

function abrirLightbox(indice) {
  const total = estado.anexosActivos.length;
  if (total === 0) return;

  estado.indiceLightbox = (indice + total) % total;
  const ruta = estado.anexosActivos[estado.indiceLightbox];
  const etiqueta = `REGISTRO ${String(estado.indiceLightbox + 1).padStart(2, '0')}`;

  dom.lightboxImg.src = ruta;
  dom.lightboxImg.alt = etiqueta;
  dom.lightboxPie.textContent = etiqueta;
  dom.lightboxPrev.classList.toggle('oculto', total <= 1);
  dom.lightboxNext.classList.toggle('oculto', total <= 1);
  dom.lightbox.classList.remove('oculto');
  document.body.classList.add('modal-abierto');
  dom.lightboxCerrar.focus();
}

function cerrarLightbox() {
  dom.lightbox.classList.add('oculto');
  dom.lightboxImg.src = '';
  document.body.classList.remove('modal-abierto');
}

iniciarEventos();
cargarExpedientes();
