const STORAGE_KEY = 'solfeando_planner_v2';

// Los 4 estados musicales que aparecen solo dentro de cada pizarra
const ESTADOS_PIZARRA = ['LEER', 'ESTUDIAR', 'AFINAR', 'LISTO'];
const ESTADO_A_SUFIJO = {
    LEER: 'leer',
    ESTUDIAR: 'estudiar',
    AFINAR: 'afinar',
    LISTO: 'listo'
};

// Notas de 2 octavas (C4 a B5) para que el piano suene con Web Audio API
const NOTAS_PIANO = [
    { nota: 'C4', freq: 261.63, negra: false, teclaFisica: 'a' },
    { nota: 'C#4', freq: 277.18, negra: true, teclaFisica: 'w' },
    { nota: 'D4', freq: 293.66, negra: false, teclaFisica: 's' },
    { nota: 'D#4', freq: 311.13, negra: true, teclaFisica: 'e' },
    { nota: 'E4', freq: 329.63, negra: false, teclaFisica: 'd' },
    { nota: 'F4', freq: 349.23, negra: false, teclaFisica: 'f' },
    { nota: 'F#4', freq: 369.99, negra: true, teclaFisica: 't' },
    { nota: 'G4', freq: 392.00, negra: false, teclaFisica: 'g' },
    { nota: 'G#4', freq: 415.30, negra: true, teclaFisica: 'y' },
    { nota: 'A4', freq: 440.00, negra: false, teclaFisica: 'h' },
    { nota: 'A#4', freq: 466.16, negra: true, teclaFisica: 'u' },
    { nota: 'B4', freq: 493.88, negra: false, teclaFisica: 'j' },
    { nota: 'C5', freq: 523.25, negra: false, teclaFisica: 'k' },
    { nota: 'C#5', freq: 554.37, negra: true, teclaFisica: 'o' },
    { nota: 'D5', freq: 587.33, negra: false, teclaFisica: 'l' }
];

const estadoInicial = {
    usuarios: [],
    sesion: {
        activa: false,
        nombre: '',
        correo: ''
    },
    // Datos aislados por correo de usuario
    datosPorUsuario: {}
};

function datosPorDefectoUsuario() {
    return {
        paleta: 'estudio', // 'estudio' o 'favicon'
        pizarraActivaId: null,
        pizarras: [
            {
                id: 'pizarra-1',
                nombre: 'Chopin - Nocturno Op. 9 No. 2',
                descripcion: 'Fraseo y pedal suave',
                creadaEn: 'Hoy',
                tareas: [
                    { id: 't-1', titulo: 'Lectura manos separadas compases 1-12', estado: 'LEER' },
                    { id: 't-2', titulo: 'Practicar arpegio mano izquierda a 60 bpm', estado: 'ESTUDIAR' }
                ]
            },
            {
                id: 'pizarra-2',
                nombre: 'Bach - Invención No. 4 en Re menor',
                descripcion: 'Claridad en las dos voces',
                creadaEn: 'Ayer',
                tareas: [
                    { id: 't-3', titulo: 'Revisar articulación en pasaje central', estado: 'AFINAR' }
                ]
            }
        ],
        repertorio: {
            indiceActual: 0,
            canciones: [
                {
                    id: 'cancion-1',
                    titulo: 'Preludio en Do - Estudio Instrumental',
                    url: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3'
                }
            ]
        }
    };
}

// ==========================================
// 1. PERSISTENCIA EN LOCALSTORAGE
// ==========================================
function obtenerEstado() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            const copia = structuredClone(estadoInicial);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(copia));
            return copia;
        }
        return JSON.parse(raw);
    } catch (err) {
        console.error('Error al leer LocalStorage:', err);
        return structuredClone(estadoInicial);
    }
}

function guardarEstado(estado) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
    renderizarApp();
}

function obtenerDatosUsuarioActual(estado) {
    const correo = estado.sesion?.correo;
    if (!correo) return null;
    if (!estado.datosPorUsuario[correo]) {
        estado.datosPorUsuario[correo] = datosPorDefectoUsuario();
    }
    return estado.datosPorUsuario[correo];
}

function escaparHTML(texto = '') {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ==========================================
// 2. RELOJ Y FECHA
// ==========================================
function actualizarReloj() {
    const ahora = new Date();
    const elFecha = document.getElementById('texto-fecha');
    const elHora = document.getElementById('texto-hora');
    if (elFecha) {
        elFecha.textContent = ahora.toLocaleDateString('es-ES', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    }
    if (elHora) {
        elHora.textContent = ahora.toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }
}

// ==========================================
// 3. ACCESO INICIAL: LOGIN / REGISTRO
// ==========================================
function mostrarAlertaAcceso(mensaje) {
    const alerta = document.getElementById('alerta-acceso');
    if (!alerta) return;
    alerta.textContent = mensaje;
    alerta.classList.remove('d-none');
}

function ocultarAlertaAcceso() {
    const alerta = document.getElementById('alerta-acceso');
    if (alerta) alerta.classList.add('d-none');
}

function configurarAcceso() {
    const tabLogin = document.getElementById('gate-tab-login');
    const tabRegistro = document.getElementById('gate-tab-registro');
    const formLogin = document.getElementById('gate-form-login');
    const formRegistro = document.getElementById('gate-form-registro');

    tabLogin?.addEventListener('click', () => {
        ocultarAlertaAcceso();
        formLogin.classList.remove('d-none');
        formRegistro.classList.add('d-none');
        tabLogin.className = 'btn-piano flex-fill';
        tabRegistro.className = 'btn-piano-outline flex-fill';
    });

    tabRegistro?.addEventListener('click', () => {
        ocultarAlertaAcceso();
        formRegistro.classList.remove('d-none');
        formLogin.classList.add('d-none');
        tabRegistro.className = 'btn-piano flex-fill';
        tabLogin.className = 'btn-piano-outline flex-fill';
    });

    formRegistro?.addEventListener('submit', (e) => {
        e.preventDefault();
        ocultarAlertaAcceso();
        const nombre = document.getElementById('gate-reg-nombre').value.trim();
        const correo = document.getElementById('gate-reg-correo').value.trim().toLowerCase();
        const clave = document.getElementById('gate-reg-clave').value;

        if (!nombre || !correo || clave.length < 4) {
            mostrarAlertaAcceso('Completa tu nombre, correo y una contraseña de al menos 4 caracteres.');
            return;
        }

        const estado = obtenerEstado();
        const existe = estado.usuarios.some(u => u.correo === correo);
        if (existe) {
            mostrarAlertaAcceso('Ese correo ya está registrado. Inicia sesión.');
            return;
        }

        estado.usuarios.push({ nombre, correo, clave });
        estado.sesion = { activa: true, nombre, correo };
        obtenerDatosUsuarioActual(estado);
        formRegistro.reset();
        guardarEstado(estado);
    });

    formLogin?.addEventListener('submit', (e) => {
        e.preventDefault();
        ocultarAlertaAcceso();
        const usuarioInput = document.getElementById('gate-login-usuario').value.trim().toLowerCase();
        const clave = document.getElementById('gate-login-clave').value;

        const estado = obtenerEstado();
        const encontrado = estado.usuarios.find(
            u => (u.correo === usuarioInput || u.nombre.toLowerCase() === usuarioInput) && u.clave === clave
        );

        if (!encontrado) {
            mostrarAlertaAcceso('Usuario/correo o contraseña incorrectos. Si es tu primera vez, regístrate.');
            return;
        }

        estado.sesion = { activa: true, nombre: encontrado.nombre, correo: encontrado.correo };
        obtenerDatosUsuarioActual(estado);
        formLogin.reset();
        guardarEstado(estado);
    });
}

// ==========================================
// 4. PIZARRASS (INICIO "PARTITURA DEL DÍA") Y TABLERO DE 4 ESTADOS
// ==========================================
function abrirPizarra(idPizarra) {
    const estado = obtenerEstado();
    const datos = obtenerDatosUsuarioActual(estado);
    if (!datos) return;
    datos.pizarraActivaId = idPizarra;
    guardarEstado(estado);
}

function volverAInicioPizarras() {
    const estado = obtenerEstado();
    const datos = obtenerDatosUsuarioActual(estado);
    if (!datos) return;
    datos.pizarraActivaId = null;
    guardarEstado(estado);
}

function eliminarPizarra(idPizarra) {
    const estado = obtenerEstado();
    const datos = obtenerDatosUsuarioActual(estado);
    if (!datos) return;

    const pizarra = datos.pizarras.find(p => p.id === idPizarra);
    if (!pizarra) return;

    if (!window.confirm(`¿Eliminar la pizarra "${pizarra.nombre}"?`)) return;

    datos.pizarras = datos.pizarras.filter(p => p.id !== idPizarra);
    if (datos.pizarraActivaId === idPizarra) {
        datos.pizarraActivaId = null;
    }
    guardarEstado(estado);
}

function agregarTarea(estadoColumna) {
    const titulo = window.prompt('Escribe la tarea, partitura o pasaje a practicar:');
    if (!titulo || !titulo.trim()) return;

    const estado = obtenerEstado();
    const datos = obtenerDatosUsuarioActual(estado);
    const pizarra = datos?.pizarras.find(p => p.id === datos.pizarraActivaId);
    if (!pizarra) return;

    pizarra.tareas.push({
        id: `tarea-${Date.now()}`,
        titulo: titulo.trim(),
        estado: estadoColumna
    });
    guardarEstado(estado);
}

function moverTarea(idTarea, nuevoEstado) {
    if (!ESTADOS_PIZARRA.includes(nuevoEstado)) return;
    const estado = obtenerEstado();
    const datos = obtenerDatosUsuarioActual(estado);
    const pizarra = datos?.pizarras.find(p => p.id === datos.pizarraActivaId);
    const tarea = pizarra?.tareas.find(t => t.id === idTarea);
    if (!tarea) return;

    tarea.estado = nuevoEstado;
    guardarEstado(estado);
}

function editarTarea(idTarea) {
    const estado = obtenerEstado();
    const datos = obtenerDatosUsuarioActual(estado);
    const pizarra = datos?.pizarras.find(p => p.id === datos.pizarraActivaId);
    const tarea = pizarra?.tareas.find(t => t.id === idTarea);
    if (!tarea) return;

    const nuevoTexto = window.prompt('Editar tarea:', tarea.titulo);
    if (nuevoTexto === null || !nuevoTexto.trim()) return;

    tarea.titulo = nuevoTexto.trim();
    guardarEstado(estado);
}

function eliminarTarea(idTarea) {
    const estado = obtenerEstado();
    const datos = obtenerDatosUsuarioActual(estado);
    const pizarra = datos?.pizarras.find(p => p.id === datos.pizarraActivaId);
    if (!pizarra) return;

    pizarra.tareas = pizarra.tareas.filter(t => t.id !== idTarea);
    guardarEstado(estado);
}

function renderizarInicioPizarras(datos) {
    const listaEl = document.getElementById('lista-pizarras-inicio');
    const resumenEl = document.getElementById('resumen-cantidad-pizarras');
    if (!listaEl || !resumenEl) return;

    resumenEl.textContent = `${datos.pizarras.length} ${datos.pizarras.length === 1 ? 'pizarra' : 'pizarras'}`;

    if (datos.pizarras.length === 0) {
        listaEl.innerHTML = `
            <div class="col-12">
                <div class="glass-panel p-4 text-center subtexto-ui">
                    Aún no tienes pizarras creadas. Pulsa "+ Crear Pizarra" abajo para empezar.
                </div>
            </div>
        `;
        return;
    }

    // Solo muestro las pizarras creadas (sin estados Kanban ni contadores por estado en el inicio)
    listaEl.innerHTML = datos.pizarras.map(pizarra => `
        <div class="col-12 col-md-6 col-lg-4">
            <div class="pizarra-card-inicio">
                <button type="button" class="pizarra-abrir-btn" data-abrir-pizarra="${escaparHTML(pizarra.id)}">
                    <div class="pizarra-card-titulo text-truncate">${escaparHTML(pizarra.nombre)}</div>
                    <div class="pizarra-card-meta text-truncate">
                        ${escaparHTML(pizarra.descripcion || 'Sin nota')} · ${escaparHTML(pizarra.creadaEn || 'Reciente')}
                    </div>
                </button>
                <button type="button" class="btn-piano-outline" data-eliminar-pizarra="${escaparHTML(pizarra.id)}" title="Eliminar pizarra" aria-label="Eliminar pizarra">
                    <i class="fa-regular fa-trash-can"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function renderizarTableroPizarra(datos) {
    const pizarra = datos.pizarras.find(p => p.id === datos.pizarraActivaId);
    if (!pizarra) return;

    document.getElementById('titulo-pizarra-activa').textContent = pizarra.nombre;
    document.getElementById('descripcion-pizarra-activa').textContent = pizarra.descripcion || '';

    ESTADOS_PIZARRA.forEach(codEstado => {
        const sufijo = ESTADO_A_SUFIJO[codEstado];
        const listaCol = document.getElementById(`lista-${sufijo}`);
        const countCol = document.getElementById(`count-${sufijo}`);
        if (!listaCol || !countCol) return;

        const tareasCol = (pizarra.tareas || []).filter(t => t.estado === codEstado);
        countCol.textContent = tareasCol.length;

        if (tareasCol.length === 0) {
            listaCol.innerHTML = `<div class="subtexto-ui small py-2">Sin elementos en este estado.</div>`;
            return;
        }

        listaCol.innerHTML = tareasCol.map(tarea => {
            const opciones = ESTADOS_PIZARRA.map(est =>
                `<option value="${est}" ${est === tarea.estado ? 'selected' : ''}>Mover a: ${est}</option>`
            ).join('');

            return `
                <div class="tarea-item" draggable="true" data-tarea-id="${escaparHTML(tarea.id)}">
                    <div class="tarea-titulo">${escaparHTML(tarea.titulo)}</div>
                    <div class="d-flex align-items-center justify-content-between gap-1">
                        <select class="form-select form-select-sm input-glass select-mover-tarea" data-tarea-id="${escaparHTML(tarea.id)}">
                            ${opciones}
                        </select>
                        <button type="button" class="btn-piano-outline btn-sm btn-editar-tarea" data-tarea-id="${escaparHTML(tarea.id)}" title="Editar">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button type="button" class="btn-piano-outline btn-sm btn-borrar-tarea" data-tarea-id="${escaparHTML(tarea.id)}" title="Eliminar">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    });
}

// ==========================================
// 5. PIANO INTERACTIVO CON WEB AUDIO API
// ==========================================
let audioCtx = null;

function reproducirNota(freq, elementoTecla) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
        audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    const ahora = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const ganancia = audioCtx.createGain();

    // Mezcla suave de onda triangular para un timbre cálido de piano
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ahora);

    // Envolvente suave para evitar clics al iniciar o cortar la nota
    ganancia.gain.setValueAtTime(0.0001, ahora);
    ganancia.gain.exponentialRampToValueAtTime(0.22, ahora + 0.015);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, ahora + 0.75);

    osc.connect(ganancia);
    ganancia.connect(audioCtx.destination);

    osc.start(ahora);
    osc.stop(ahora + 0.78);

    if (elementoTecla) {
        elementoTecla.classList.add('activa');
        setTimeout(() => elementoTecla.classList.remove('activa'), 160);
    }
}

function construirPiano() {
    const contenedor = document.getElementById('piano-teclado');
    if (!contenedor || contenedor.dataset.construido === 'true') return;

    const blancas = NOTAS_PIANO.filter(n => !n.negra);
    const totalBlancas = blancas.length;
    const anchoBlancaPct = 100 / totalBlancas;

    let indiceBlanca = 0;
    NOTAS_PIANO.forEach(item => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', `Nota ${item.nota}`);
        btn.dataset.nota = item.nota;

        if (!item.negra) {
            btn.className = 'tecla-blanca';
            btn.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                reproducirNota(item.freq, btn);
            });
            contenedor.appendChild(btn);
            indiceBlanca += 1;
        } else {
            btn.className = 'tecla-negra';
            btn.style.left = `${indiceBlanca * anchoBlancaPct}%`;
            btn.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                reproducirNota(item.freq, btn);
            });
            contenedor.appendChild(btn);
        }
    });

    // Soporte opcional con teclas del teclado físico (evitando disparar cuando se escribe en un input)
    document.addEventListener('keydown', (e) => {
        if (e.repeat) return;
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

        const match = NOTAS_PIANO.find(n => n.teclaFisica === e.key.toLowerCase());
        if (match) {
            const el = contenedor.querySelector(`[data-nota="${match.nota}"]`);
            reproducirNota(match.freq, el);
        }
    });

    contenedor.dataset.construido = 'true';
}

// ==========================================
// 6. REPRODUCTOR "MI REPERTORIO" Y MODALES
// ==========================================
function abrirModal(id) {
    document.getElementById(id)?.classList.remove('d-none');
}

function cerrarModal(id) {
    document.getElementById(id)?.classList.add('d-none');
}

function renderizarRepertorio(datos) {
    const ul = document.getElementById('lista-canciones');
    const etiqueta = document.getElementById('pista-actual-texto');
    const audio = document.getElementById('audio-repertorio');
    const icono = document.getElementById('icono-play-footer');
    if (!ul) return;

    const canciones = datos.repertorio?.canciones || [];
    const idx = datos.repertorio?.indiceActual || 0;
    const actual = canciones[idx];

    if (etiqueta) {
        etiqueta.textContent = actual ? actual.titulo : 'Sin pista activa';
    }
    if (audio && actual && audio.src !== actual.url) {
        audio.src = actual.url;
    }
    if (icono && audio) {
        icono.className = audio.paused ? 'fa-solid fa-play' : 'fa-solid fa-pause';
    }

    ul.innerHTML = canciones.map((c, i) => `
        <li class="d-flex align-items-center justify-content-between gap-2 p-2 rounded border border-light border-opacity-25">
            <span class="text-truncate">${escaparHTML(c.titulo)}</span>
            <button type="button" class="btn-piano-outline btn-sm btn-seleccionar-pista" data-indice="${i}">
                <i class="fa-solid fa-play"></i>
            </button>
        </li>
    `).join('');
}

// ==========================================
// 7. RENDERIZADO GENERAL Y EVENTOS
// ==========================================
function renderizarApp() {
    const estado = obtenerEstado();
    const pantallaAcceso = document.getElementById('pantalla-acceso');
    const appPrincipal = document.getElementById('app-principal');

    if (!estado.sesion?.activa) {
        pantallaAcceso?.classList.remove('d-none');
        appPrincipal?.classList.add('d-none');
        return;
    }

    pantallaAcceso?.classList.add('d-none');
    appPrincipal?.classList.remove('d-none');

    const datos = obtenerDatosUsuarioActual(estado);

    // Aplicar paleta guardada ('estudio' o 'favicon')
    document.body.classList.remove('tema-estudio', 'tema-favicon');
    document.body.classList.add(datos.paleta === 'favicon' ? 'tema-favicon' : 'tema-estudio');
    document.getElementById('texto-paleta-actual').textContent = datos.paleta === 'favicon' ? 'Favicon' : 'Estudio';

    // Marca con nombre del usuario
    document.getElementById('marca-usuario').textContent = `Solfeando con ${estado.sesion.nombre}`;

    // Botón de sesión en navbar
    document.getElementById('auth-area').innerHTML = `
        <button type="button" class="btn-piano" id="btn-abrir-cuenta">
            <i class="fa-regular fa-user me-1"></i> ${escaparHTML(estado.sesion.nombre)}
        </button>
    `;
    document.getElementById('btn-abrir-cuenta')?.addEventListener('click', () => {
        document.getElementById('detalle-sesion-activa').textContent =
            `Sesión iniciada como ${estado.sesion.nombre} (${estado.sesion.correo}).`;
        abrirModal('modal-cuenta');
    });

    // Alternar entre vista de inicio ("Partitura del Día") y tablero de pizarra activa
    const vistaInicio = document.getElementById('vista-inicio');
    const vistaTablero = document.getElementById('vista-tablero-pizarra');

    if (datos.pizarraActivaId) {
        vistaInicio?.classList.add('d-none');
        vistaTablero?.classList.remove('d-none');
        renderizarTableroPizarra(datos);
    } else {
        vistaInicio?.classList.remove('d-none');
        vistaTablero?.classList.add('d-none');
        renderizarInicioPizarras(datos);
    }

    renderizarRepertorio(datos);
    construirPiano();
}

document.addEventListener('DOMContentLoaded', () => {
    actualizarReloj();
    setInterval(actualizarReloj, 1000);
    configurarAcceso();

    // Cerrar modales con botones o clic en fondo
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
        btn.addEventListener('click', () => cerrarModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop-custom').forEach(backdrop => {
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) backdrop.classList.add('d-none');
        });
    });

    // Navegación superior
    document.getElementById('btn-mis-pizarras')?.addEventListener('click', volverAInicioPizarras);
    document.getElementById('btn-volver-pizarras')?.addEventListener('click', volverAInicioPizarras);
    document.getElementById('btn-mi-repertorio')?.addEventListener('click', () => abrirModal('modal-mi-repertorio'));

    // Cambiar entre paleta Estudio y paleta Favicon
    document.getElementById('btn-cambiar-paleta')?.addEventListener('click', () => {
        const estado = obtenerEstado();
        const datos = obtenerDatosUsuarioActual(estado);
        if (!datos) return;
        datos.paleta = datos.paleta === 'favicon' ? 'estudio' : 'favicon';
        guardarEstado(estado);
    });

    // Abrir modal "+ Crear Pizarra" desde el footer fijo
    document.getElementById('btn-abrir-crear-pizarra')?.addEventListener('click', () => {
        document.getElementById('alerta-pizarra')?.classList.add('d-none');
        document.getElementById('form-nueva-pizarra')?.reset();
        abrirModal('modal-crear-pizarra');
        document.getElementById('nombre-pizarra')?.focus();
    });

    // Guardar nueva pizarra y abrirla
    document.getElementById('form-nueva-pizarra')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const nombre = document.getElementById('nombre-pizarra').value.trim();
        const descripcion = document.getElementById('descripcion-pizarra').value.trim();
        if (!nombre) {
            document.getElementById('alerta-pizarra')?.classList.remove('d-none');
            return;
        }

        const estado = obtenerEstado();
        const datos = obtenerDatosUsuarioActual(estado);
        const nuevaId = `pizarra-${Date.now()}`;
        datos.pizarras.unshift({
            id: nuevaId,
            nombre,
            descripcion,
            creadaEn: 'Hoy',
            tareas: []
        });
        datos.pizarraActivaId = nuevaId;
        cerrarModal('modal-crear-pizarra');
        guardarEstado(estado);
    });

    // Delegación de eventos en lista de inicio y tablero de pizarra
    document.addEventListener('click', (e) => {
        const btnAbrir = e.target.closest('[data-abrir-pizarra]');
        if (btnAbrir) {
            abrirPizarra(btnAbrir.dataset.abrirPizarra);
            return;
        }

        const btnEliminarPizarra = e.target.closest('[data-eliminar-pizarra]');
        if (btnEliminarPizarra) {
            eliminarPizarra(btnEliminarPizarra.dataset.eliminarPizarra);
            return;
        }

        const btnAddTarea = e.target.closest('.btn-add-tarea');
        if (btnAddTarea) {
            agregarTarea(btnAddTarea.dataset.estado);
            return;
        }

        const btnEditarTarea = e.target.closest('.btn-editar-tarea');
        if (btnEditarTarea) {
            editarTarea(btnEditarTarea.dataset.tareaId);
            return;
        }

        const btnBorrarTarea = e.target.closest('.btn-borrar-tarea');
        if (btnBorrarTarea) {
            eliminarTarea(btnBorrarTarea.dataset.tareaId);
            return;
        }

        const btnPista = e.target.closest('.btn-seleccionar-pista');
        if (btnPista) {
            const estado = obtenerEstado();
            const datos = obtenerDatosUsuarioActual(estado);
            datos.repertorio.indiceActual = Number(btnPista.dataset.indice);
            guardarEstado(estado);
            const audio = document.getElementById('audio-repertorio');
            audio?.play().catch(() => {});
            renderizarRepertorio(datos);
        }
    });

    document.addEventListener('change', (e) => {
        const selectMover = e.target.closest('.select-mover-tarea');
        if (selectMover) {
            moverTarea(selectMover.dataset.tareaId, selectMover.value);
        }
    });

    // Reproductor del footer
    document.getElementById('btn-play-footer')?.addEventListener('click', () => {
        const audio = document.getElementById('audio-repertorio');
        const estado = obtenerEstado();
        const datos = obtenerDatosUsuarioActual(estado);
        const actual = datos?.repertorio?.canciones?.[datos.repertorio.indiceActual || 0];
        if (!audio || !actual) return;

        if (!audio.src) audio.src = actual.url;
        if (audio.paused) {
            audio.play().catch(() => {});
        } else {
            audio.pause();
        }
        renderizarRepertorio(datos);
    });

    // Agregar canción a Mi Repertorio
    document.getElementById('form-nueva-cancion')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const titulo = document.getElementById('titulo-cancion').value.trim();
        const url = document.getElementById('url-cancion').value.trim();
        if (!titulo || !url) return;

        const estado = obtenerEstado();
        const datos = obtenerDatosUsuarioActual(estado);
        datos.repertorio.canciones.push({
            id: `cancion-${Date.now()}`,
            titulo,
            url
        });
        e.target.reset();
        guardarEstado(estado);
    });

    // Cerrar o cambiar sesión desde el modal de cuenta
    document.getElementById('btn-cerrar-sesion')?.addEventListener('click', () => {
        const estado = obtenerEstado();
        estado.sesion = { activa: false, nombre: '', correo: '' };
        cerrarModal('modal-cuenta');
        guardarEstado(estado);
    });

    document.getElementById('btn-cambiar-cuenta')?.addEventListener('click', () => {
        const estado = obtenerEstado();
        estado.sesion = { activa: false, nombre: '', correo: '' };
        cerrarModal('modal-cuenta');
        guardarEstado(estado);
    });

    renderizarApp();
});
