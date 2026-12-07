const STORAGE_KEY = 'solfeando_planner_v1';
const ESTADOS_VALIDOS = ['TRACK EN MASTER', 'TIRANDO', 'AFINANDO', '¡SALIÓ!'];

const ESTADO_A_ID = {
    'TRACK EN MASTER': 'todo',
    'TIRANDO': 'doing',
    'AFINANDO': 'checking',
    '¡SALIÓ!': 'done'
};

const ESTADO_A_COLOR = {
    'TRACK EN MASTER': 'var(--estado-todo)',
    'TIRANDO': 'var(--estado-doing)',
    'AFINANDO': 'var(--estado-checking)',
    '¡SALIÓ!': 'var(--estado-done)'
};

const estadoInicial = {
    creador: 'Tu Nombre',
    sesion: {
        activa: false,
        nombre: ''
    },
    pizarras: [
        {
            id: 'pizarra-1',
            nombre: 'Proyecto Boronvino',
            descripcion: 'Avances de vistas y estilos',
            estado: 'DOING',
            tareas: []
        },
        {
            id: 'pizarra-2',
            nombre: 'Práctica de Solfeo y Armonía',
            descripcion: 'Lectura rítmica y escalas',
            estado: 'TO DO',
            tareas: []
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

// ==========================================
// 1. PERSISTENCIA EN LOCALSTORAGE
// ==========================================
function obtenerEstado() {
    try {
        const guardado = localStorage.getItem(STORAGE_KEY);
        if (!guardado) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(estadoInicial));
            return structuredClone(estadoInicial);
        }
        return JSON.parse(guardado);
    } catch (error) {
        console.error('Error leyendo localStorage:', error);
        return structuredClone(estadoInicial);
    }
}

function guardarEstado(nuevoEstado) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nuevoEstado));
    renderizarTodo();
}

function escapaHTML(texto = '') {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ==========================================
// 2. RELOJ Y FECHA EN EL NAVBAR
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
// 3. MODALES Y SESIÓN ("SOLFEANDO CON...")
// ==========================================
function abrirModal(idModal) {
    const modal = document.getElementById(idModal);
    if (modal) modal.classList.remove('d-none');
}

function cerrarModal(idModal) {
    const modal = document.getElementById(idModal);
    if (modal) modal.classList.add('d-none');
}

function renderizarSesion() {
    const estado = obtenerEstado();
    const authArea = document.getElementById('auth-area');
    if (!authArea) return;

    if (estado.sesion.activa && estado.sesion.nombre) {
        authArea.innerHTML = `
            <div class="d-flex align-items-center gap-2">
                <span class="badge bg-transparent border border-info text-light px-2 py-2" style="border-radius: 4px; font-size: 0.9rem;">
                    Solfeando con ${escapaHTML(estado.sesion.nombre)}
                </span>
                <button type="button" class="btn-piano-outline" id="btn-cerrar-sesion" title="Cerrar sesión">
                    <i class="fa-solid fa-right-from-bracket"></i>
                </button>
            </div>
        `;

        document.getElementById('btn-cerrar-sesion').addEventListener('click', () => {
            const confirmar = window.confirm('¿Deseas cerrar tu sesión actual?');
            if (!confirmar) return;

            const actual = obtenerEstado();
            actual.sesion.activa = false;
            actual.sesion.nombre = '';
            guardarEstado(actual);
        });
    } else {
        authArea.innerHTML = `
            <button type="button" class="btn-piano-accent" id="btn-abrir-login">
                <i class="fa-regular fa-user me-1"></i> Login
            </button>
        `;

        document.getElementById('btn-abrir-login').addEventListener('click', () => {
            abrirModal('modal-login');
        });
    }
}

// ==========================================
// 4. CRUD DE PIZARRAS Y TABLEROS (2x2)
// ==========================================
function abrirPizarraEnPestana(idPizarra) {
    window.open(`board.html?id=${encodeURIComponent(idPizarra)}`, '_blank');
}

function trasladarPizarra(idPizarra, nuevoEstado) {
    if (!ESTADOS_VALIDOS.includes(nuevoEstado)) return;

    const estado = obtenerEstado();
    const pizarra = estado.pizarras.find(p => p.id === idPizarra);
    if (!pizarra || pizarra.estado === nuevoEstado) return;

    const confirmar = window.confirm(`¿Estás seguro de trasladar esta pizarra al estado ${nuevoEstado}?`);
    if (!confirmar) {
        renderizarTodo(); // Restaura el valor del <select> si cancela
        return;
    }

    pizarra.estado = nuevoEstado;
    guardarEstado(estado);
}

function editarPizarra(idPizarra) {
    const estado = obtenerEstado();
    const pizarra = estado.pizarras.find(p => p.id === idPizarra);
    if (!pizarra) return;

    const nuevoNombre = window.prompt('Nuevo nombre de la pizarra:', pizarra.nombre);
    if (nuevoNombre === null) return;

    const nombreLimpio = nuevoNombre.trim();
    if (!nombreLimpio) {
        window.alert('El nombre de la pizarra no puede quedar vacío.');
        return;
    }

    const nuevaDescripcion = window.prompt('Descripción de la pizarra:', pizarra.descripcion || '');
    if (nuevaDescripcion === null) return;

    pizarra.nombre = nombreLimpio;
    pizarra.descripcion = nuevaDescripcion.trim();
    guardarEstado(estado);
}

function eliminarPizarra(idPizarra) {
    const estado = obtenerEstado();
    const pizarra = estado.pizarras.find(p => p.id === idPizarra);
    if (!pizarra) return;

    const confirmar = window.confirm(`¿Estás seguro de eliminar la pizarra "${pizarra.nombre}"? Esta acción no se puede deshacer.`);
    if (!confirmar) return;

    estado.pizarras = estado.pizarras.filter(p => p.id !== idPizarra);
    guardarEstado(estado);
}

function renderizarTableros() {
    const estado = obtenerEstado();

    ESTADOS_VALIDOS.forEach(estadoNombre => {
        const sufijo = ESTADO_A_ID[estadoNombre];
        const contenedor = document.getElementById(`lista-${sufijo}`);
        const contador = document.getElementById(`count-${sufijo}`);
        if (!contenedor || !contador) return;

        const filtradas = estado.pizarras.filter(p => p.estado === estadoNombre);
        contador.textContent = filtradas.length;

        if (filtradas.length === 0) {
            contenedor.innerHTML = `<div class="text-light opacity-75 small py-2">Sin pizarras en ${estadoNombre}</div>`;
            return;
        }

        contenedor.innerHTML = filtradas.map(pizarra => {
            const opcionesEstado = ESTADOS_VALIDOS.map(est =>
                `<option value="${est}" ${est === pizarra.estado ? 'selected' : ''}>${est}</option>`
            ).join('');

            return `
                <div class="pizarra-item" data-estado="${escapaHTML(pizarra.estado)}">
                    <a class="pizarra-nombre-link text-truncate" data-abrir-pizarra="${escapaHTML(pizarra.id)}" title="Abrir espacio de trabajo">
                        ${escapaHTML(pizarra.nombre)}
                    </a>
                    <select class="form-select form-select-sm input-glass select-mover-estado" data-pizarra-id="${escapaHTML(pizarra.id)}" style="width: auto; max-width: 125px;">
                        ${opcionesEstado}
                    </select>
                </div>
            `;
        }).join('');
    });

    // Eventos para abrir pizarra en nueva pestaña
    document.querySelectorAll('[data-abrir-pizarra]').forEach(enlace => {
        enlace.addEventListener('click', (e) => {
            e.preventDefault();
            abrirPizarraEnPestana(enlace.dataset.abrirPizarra);
        });
    });

    // Eventos para traslado entre tableros con alerta
    document.querySelectorAll('.select-mover-estado').forEach(select => {
        select.addEventListener('change', (e) => {
            trasladarPizarra(e.target.dataset.pizarraId, e.target.value);
        });
    });
}

function renderizarModalPizarras() {
    const estado = obtenerEstado();
    const listaModal = document.getElementById('lista-modal-pizarras');
    if (!listaModal) return;

    if (estado.pizarras.length === 0) {
        listaModal.innerHTML = `<p class="text-light opacity-75 mb-0">Aún no tienes pizarras creadas.</p>`;
        return;
    }

    listaModal.innerHTML = estado.pizarras.map(pizarra => {
        const colorEstado = ESTADO_A_COLOR[pizarra.estado] || 'var(--color-light)';
        return `
            <div class="d-flex align-items-center justify-content-between gap-2 p-2 rounded" style="background: rgba(13, 40, 160, 0.52); border: 1px solid rgba(206, 242, 243, 0.22);">
                <div class="d-flex align-items-center gap-2 overflow-hidden">
                    <span title="Estado: ${escapaHTML(pizarra.estado)}" style="width: 12px; height: 28px; border-radius: 2px; flex-shrink: 0; background-color: ${colorEstado};"></span>
                    <div class="overflow-hidden">
                        <a href="#" class="pizarra-nombre-link d-block text-truncate" data-abrir-pizarra="${escapaHTML(pizarra.id)}">
                            ${escapaHTML(pizarra.nombre)}
                        </a>
                        <small class="text-light opacity-75">${escapaHTML(pizarra.estado)}</small>
                    </div>
                </div>

                <div class="d-flex align-items-center gap-1 flex-shrink-0">
                    <button type="button" class="btn-piano-outline btn-sm py-1 px-2" data-editar-pizarra="${escapaHTML(pizarra.id)}" title="Editar">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button type="button" class="btn-piano-outline btn-sm py-1 px-2" data-eliminar-pizarra="${escapaHTML(pizarra.id)}" title="Eliminar">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');

    listaModal.querySelectorAll('[data-abrir-pizarra]').forEach(el => {
        el.addEventListener('click', (e) => {
            e.preventDefault();
            abrirPizarraEnPestana(el.dataset.abrirPizarra);
        });
    });

    listaModal.querySelectorAll('[data-editar-pizarra]').forEach(btn => {
        btn.addEventListener('click', () => editarPizarra(btn.dataset.editarPizarra));
    });

    listaModal.querySelectorAll('[data-eliminar-pizarra]').forEach(btn => {
        btn.addEventListener('click', () => eliminarPizarra(btn.dataset.eliminarPizarra));
    });
}

// ==========================================
// 5. REPERTORIO Y REPRODUCTOR DEL FOOTER
// ==========================================
function cargarPistaActual(reproducirAutomaticamente = false) {
    const estado = obtenerEstado();
    const audio = document.getElementById('audio-repertorio');
    const textoPista = document.getElementById('pista-actual-texto');
    const canciones = estado.repertorio.canciones;

    if (!audio || !textoPista) return;

    if (!canciones.length) {
        audio.removeAttribute('src');
        textoPista.textContent = 'Sin canciones en el repertorio';
        return;
    }

    const idx = Math.min(Math.max(estado.repertorio.indiceActual || 0, 0), canciones.length - 1);
    const cancion = canciones[idx];

    if (audio.src !== cancion.url) {
        audio.src = cancion.url;
    }
    textoPista.textContent = cancion.titulo;

    if (reproducirAutomaticamente) {
        audio.play().catch(() => {});
    }
}

function alternarReproduccion() {
    const estado = obtenerEstado();
    const audio = document.getElementById('audio-repertorio');
    if (!audio || !estado.repertorio.canciones.length) return;

    if (!audio.src) {
        cargarPistaActual(false);
    }

    if (audio.paused) {
        audio.play().catch(() => {
            window.alert('No se pudo reproducir el audio. Revisa la URL de la pista.');
        });
    } else {
        audio.pause();
    }
}

function actualizarIconoPlay() {
    const audio = document.getElementById('audio-repertorio');
    const icono = document.getElementById('icono-play-footer');
    if (!audio || !icono) return;

    icono.className = audio.paused ? 'fa-solid fa-play' : 'fa-solid fa-pause';
}

function renderizarModalRepertorio() {
    const estado = obtenerEstado();
    const lista = document.getElementById('lista-canciones');
    if (!lista) return;

    const { canciones, indiceActual } = estado.repertorio;

    if (!canciones.length) {
        lista.innerHTML = `<li class="text-light opacity-75 small">No hay canciones agregadas todavía.</li>`;
        return;
    }

    lista.innerHTML = canciones.map((cancion, index) => {
        const esActiva = index === indiceActual;
        return `
            <li class="d-flex align-items-center justify-content-between gap-2 p-2 rounded" style="background: rgba(13, 40, 160, 0.48); border: 1px solid ${esActiva ? 'var(--color-light)' : 'rgba(206, 242, 243, 0.2)'};">
                <span class="text-truncate">${escapaHTML(cancion.titulo)}</span>
                <button type="button" class="btn-piano btn-sm py-1 px-2" data-seleccionar-pista="${index}">
                    <i class="fa-solid fa-play"></i>
                </button>
            </li>
        `;
    }).join('');

    lista.querySelectorAll('[data-seleccionar-pista]').forEach(btn => {
        btn.addEventListener('click', () => {
            const actual = obtenerEstado();
            actual.repertorio.indiceActual = Number(btn.dataset.seleccionarPista);
            guardarEstado(actual);
            cargarPistaActual(true);
        });
    });
}

// ==========================================
// 6. RENDER GENERAL E INICIALIZACIÓN
// ==========================================
function renderizarTodo() {
    const estado = obtenerEstado();
    const elCreador = document.getElementById('nombre-creador');
    if (elCreador) {
        elCreador.textContent = `Creado por ${estado.creador || 'Tu Nombre'}`;
    }

    renderizarSesion();
    renderizarTableros();
    renderizarModalPizarras();
    renderizarModalRepertorio();
    cargarPistaActual(false);
}

document.addEventListener('DOMContentLoaded', () => {
    // Reloj inicial + cada segundo
    actualizarReloj();
    setInterval(actualizarReloj, 1000);

    // Botones principales del navbar
    document.getElementById('btn-mis-pizarras')?.addEventListener('click', () => {
        renderizarModalPizarras();
        abrirModal('modal-mis-pizarras');
    });

    document.getElementById('btn-mi-repertorio')?.addEventListener('click', () => {
        renderizarModalRepertorio();
        abrirModal('modal-mi-repertorio');
    });

    document.getElementById('btn-abrir-login')?.addEventListener('click', () => {
        abrirModal('modal-login');
    });

    // Cerrar modales con botón X o clic fuera del cuadro
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
        btn.addEventListener('click', () => cerrarModal(btn.dataset.closeModal));
    });

    document.querySelectorAll('.modal-backdrop-custom').forEach(backdrop => {
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) {
                backdrop.classList.add('d-none');
            }
        });
    });

    // Pestañas Login / Registro dentro del modal
    const tabLogin = document.getElementById('tab-ir-login');
    const tabRegistro = document.getElementById('tab-ir-registro');
    const formLogin = document.getElementById('form-login');
    const formRegistro = document.getElementById('form-registro');
    const tituloLogin = document.getElementById('titulo-modal-login');

    tabLogin?.addEventListener('click', () => {
        formLogin.classList.remove('d-none');
        formRegistro.classList.add('d-none');
        tituloLogin.textContent = 'Iniciar Sesión';
    });

    tabRegistro?.addEventListener('click', () => {
        formRegistro.classList.remove('d-none');
        formLogin.classList.add('d-none');
        tituloLogin.textContent = 'Registrarse';
    });

    formLogin?.addEventListener('submit', (e) => {
        e.preventDefault();
        const usuario = document.getElementById('login-usuario').value.trim();
        if (!usuario) return;

        const estado = obtenerEstado();
        estado.sesion.activa = true;
        estado.sesion.nombre = usuario;
        guardarEstado(estado);
        formLogin.reset();
        cerrarModal('modal-login');
    });

    formRegistro?.addEventListener('submit', (e) => {
        e.preventDefault();
        const nombre = document.getElementById('reg-nombre').value.trim();
        if (!nombre) return;

        const estado = obtenerEstado();
        estado.sesion.activa = true;
        estado.sesion.nombre = nombre;
        guardarEstado(estado);
        formRegistro.reset();
        cerrarModal('modal-login');
    });

    // Botón mediano y formulario para crear pizarra (Sección 5)
    const contenedorForm = document.getElementById('contenedor-form-pizarra');
    const formPizarra = document.getElementById('form-nueva-pizarra');
    const alertaPizarra = document.getElementById('alerta-pizarra');

    document.getElementById('btn-toggle-form-pizarra')?.addEventListener('click', () => {
        contenedorForm.classList.toggle('d-none');
        document.getElementById('nombre-pizarra')?.focus();
    });

    document.getElementById('btn-cancelar-pizarra')?.addEventListener('click', () => {
        contenedorForm.classList.add('d-none');
        alertaPizarra.classList.add('d-none');
        formPizarra.reset();
    });

    document.getElementById('btn-agregar-desde-modal')?.addEventListener('click', () => {
        cerrarModal('modal-mis-pizarras');
        contenedorForm.classList.remove('d-none');
        document.getElementById('nombre-pizarra')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        document.getElementById('nombre-pizarra')?.focus();
    });

    formPizarra?.addEventListener('submit', (e) => {
        e.preventDefault();
        const nombre = document.getElementById('nombre-pizarra').value.trim();
        const estadoInicialPizarra = document.getElementById('estado-pizarra').value;
        const descripcion = document.getElementById('descripcion-pizarra').value.trim();

        if (!nombre || !ESTADOS_VALIDOS.includes(estadoInicialPizarra)) {
            alertaPizarra.classList.remove('d-none');
            return;
        }

        alertaPizarra.classList.add('d-none');
        const estado = obtenerEstado();
        estado.pizarras.push({
            id: `pizarra-${Date.now()}`,
            nombre,
            descripcion,
            estado: estadoInicialPizarra,
            tareas: []
        });

        guardarEstado(estado);
        formPizarra.reset();
        contenedorForm.classList.add('d-none');

        // Abre el modal "Mis Pizarras" para mostrar la pizarra creada
        abrirModal('modal-mis-pizarras');
    });

    // Repertorio: agregar canción y controles de reproducción
    document.getElementById('form-nueva-cancion')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const titulo = document.getElementById('titulo-cancion').value.trim();
        const url = document.getElementById('url-cancion').value.trim();
        if (!titulo || !url) return;

        const estado = obtenerEstado();
        estado.repertorio.canciones.push({
            id: `cancion-${Date.now()}`,
            titulo,
            url
        });
        estado.repertorio.indiceActual = estado.repertorio.canciones.length - 1;
        guardarEstado(estado);
        e.target.reset();
        cargarPistaActual(false);
    });

    document.getElementById('btn-play-footer')?.addEventListener('click', alternarReproduccion);

    const audio = document.getElementById('audio-repertorio');
    audio?.addEventListener('play', actualizarIconoPlay);
    audio?.addEventListener('pause', actualizarIconoPlay);
    audio?.addEventListener('ended', () => {
        const estado = obtenerEstado();
        if (!estado.repertorio.canciones.length) return;
        estado.repertorio.indiceActual = (estado.repertorio.indiceActual + 1) % estado.repertorio.canciones.length;
        guardarEstado(estado);
        cargarPistaActual(true);
    });

    // Sincronización si otra pestaña (como board.html) modifica localStorage
    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY) {
            renderizarTodo();
        }
    });

    renderizarTodo();
});