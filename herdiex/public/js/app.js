/**
 * HerDiex E-commerce Engine
 * Arquitectura modular con funciones en español y almacenamiento persistente.
 */

// --- MODELO: Manejo del Estado Local (Persistencia) ---
const ModeloPersistencia = {
  obtenerCarrito() {
    return JSON.parse(localStorage.getItem("herdiex_carrito2")) || [];
  },
  guardarCarrito(items) {
    localStorage.setItem("herdiex_carrito2", JSON.stringify(items));
  },
  obtenerDeseos() {
    return JSON.parse(localStorage.getItem("herdiex_deseos2")) || [];
  },
  guardarDeseos(items) {
    localStorage.setItem("herdiex_deseos2", JSON.stringify(items));
  },
};

// --- CONTROLADOR: Lógica de Interfaz y Eventos ---
let listaProductosGlobal = [];
const filtrosCatalogo = { texto: "", sexo: "", talla: "", color: "" };

document.addEventListener("DOMContentLoaded", () => {
  inicializarTienda();
  configurarEventosUI();
  gestionarModalOferta();
});

async function inicializarTienda() {
  listaProductosGlobal = await (await fetch("../api/productos.php")).json();
  configurarFiltrosCatalogo();
  aplicarFiltrosCatalogo();
  actualizarVistaCarrito();
  actualizarVistaDeseos();
  cargarResenasRecientes();

  const { usuario } = await (await fetch("../api/sesion.php")).json();
  if (usuario) {
    const enlace = document.getElementById("enlaceUsuario");
    enlace.href = "cuenta.html";
    enlace.textContent = usuario.nombre;
    if (usuario.foto) enlace.insertAdjacentHTML("afterbegin", `<img class="avatar" src="../public/uploads/${usuario.foto}" alt=""> `);
  }
}

function escaparHTML(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, caracter => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[caracter]);
}

function configurarFiltrosCatalogo() {
  const opciones = [
    ["filtroSexo", [...new Set(listaProductosGlobal.map(p => p.categoria).filter(Boolean))]],
    ["filtroTalla", [...new Set(listaProductosGlobal.flatMap(p => p.variantes.map(v => v.talla)).filter(Boolean))]],
    ["filtroColor", [...new Set(listaProductosGlobal.flatMap(p => p.variantes.map(v => v.color)).filter(Boolean))]]
  ];

  opciones.forEach(([id, valores]) => {
    const select = document.getElementById(id);
    if (!select) return;
    select.insertAdjacentHTML("beforeend", valores.map(valor =>
      `<option value="${escaparHTML(valor)}">${escaparHTML(valor)}</option>`
    ).join(""));
    select.addEventListener("change", () => {
      filtrosCatalogo[id === "filtroSexo" ? "sexo" : id === "filtroTalla" ? "talla" : "color"] = select.value;
      aplicarFiltrosCatalogo();
    });
  });
}

function aplicarFiltrosCatalogo() {
  const texto = filtrosCatalogo.texto;
  const filtrados = listaProductosGlobal.filter(producto => {
    const coincideTexto = [producto.nombre, producto.categoria, producto.material]
      .some(valor => String(valor || "").toLowerCase().includes(texto));
    const coincideSexo = !filtrosCatalogo.sexo || producto.categoria === filtrosCatalogo.sexo;
    const coincideVariante = (!filtrosCatalogo.talla && !filtrosCatalogo.color) ||
      producto.variantes.some(variante =>
        (!filtrosCatalogo.talla || variante.talla === filtrosCatalogo.talla) &&
        (!filtrosCatalogo.color || variante.color === filtrosCatalogo.color)
      );
    return coincideTexto && coincideSexo && coincideVariante;
  });
  renderizarCatalogo(filtrados);
}

async function cargarResenasRecientes() {
  const contenedor = document.getElementById("resenasRecientes");
  if (!contenedor) return;
  const resenas = await (await fetch("../api/resenas.php")).json();
  contenedor.innerHTML = resenas.map(resena => `
    <article class="tarjeta-resena">
      <div class="estrellas">${"★".repeat(Math.max(0, Math.min(5, Number(resena.calificacion))))}</div>
      <p>${escaparHTML(resena.comentario)}</p>
      <strong>— ${escaparHTML(resena.nombre)}</strong>
      <a class="enlace-resena-producto" href="producto.html?id=${Number(resena.producto_id)}">${escaparHTML(resena.producto)}</a>
    </article>
  `).join("") || "<p>Aún no hay reseñas de productos.</p>";
}

// 1. Renderizado del Catálogo
function renderizarCatalogo(productos) {
  const contenedor = document.getElementById("contenedorProductos");
  contenedor.innerHTML = "";

  if (productos.length === 0) {
    contenedor.innerHTML = `<p style="grid-column: 1/-1; text-align: center;">No se encontraron prendas con ese término.</p>`;
    return;
  }

  const listaDeseos = ModeloPersistencia.obtenerDeseos();

  productos.forEach(producto => {
    const variantes = producto.variantes.filter(variante =>
      (!filtrosCatalogo.talla || variante.talla === filtrosCatalogo.talla) &&
      (!filtrosCatalogo.color || variante.color === filtrosCatalogo.color)
    );
    const esDeseo = listaDeseos.some(d => d.productoId === producto.id);
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta-producto";
    tarjeta.innerHTML = `
      <div class="tarjeta-imagen-contenedor">
        ${(producto.imagen_principal || '').includes('.')
          ? `<img src="../public/img/${encodeURIComponent(producto.imagen_principal)}" alt="${escaparHTML(producto.nombre)}">`
          : `<span style="font-size: 5rem;">${escaparHTML(producto.imagen_principal || '👕')}</span>`}
        <button class="boton-deseo-flotante" onclick="conmutarDeseo(${producto.id})" title="Favorito">
          ${esDeseo ? '❤️' : '🤍'}
        </button>
      </div>
      <div class="tarjeta-cuerpo">
        <span class="categoria-tag">${escaparHTML(producto.categoria)} • ${escaparHTML(producto.material)}</span>
        <h3>${escaparHTML(producto.nombre)}</h3>
        <p class="descripcion-prenda">${escaparHTML(producto.descripcion)}</p>
        <select class="campo" id="variante${producto.id}">
          ${variantes.map(v => `<option value="${v.id}">${escaparHTML(v.talla)} - ${escaparHTML(v.color)} (quedan ${v.stock})</option>`).join('')}
        </select>
        <a href="producto.html?id=${producto.id}">Ver reseñas</a>
        <div class="tarjeta-pie">
          <span class="precio-texto">$${Number(producto.precio).toFixed(2)}</span>
          <button class="boton-primario" onclick="agregarAlCarrito(elegido(${producto.id}))" ${variantes.length ? '' : 'disabled'}>${variantes.length ? 'Agregar' : 'Agotado'}</button>
        </div>
      </div>
    `;
    contenedor.appendChild(tarjeta);
  });
}

// 2. Gestión del Carrito
// Toma el producto con la talla y color elegidos
function elegido(idProducto) {
  const producto = listaProductosGlobal.find(p => p.id === idProducto);
  const idVariante = Number(document.getElementById("variante" + idProducto).value);
  const v = producto.variantes.find(x => x.id === idVariante);
  if (!v) return null;
  return { id: v.id, productoId: producto.id, nombre: `${producto.nombre} (${v.talla}, ${v.color})`, precio: Number(producto.precio), stock: v.stock };
}

function agregarAlCarrito(item) {
  if (!item) return;
  const carrito = ModeloPersistencia.obtenerCarrito();
  const existente = carrito.find(i => i.id === item.id);
  if (existente && existente.cantidad >= item.stock) return alert("Ya no hay más piezas disponibles.");

  if (existente) existente.cantidad += 1;
  else carrito.push({ ...item, cantidad: 1 });

  ModeloPersistencia.guardarCarrito(carrito);
  actualizarVistaCarrito();
}

function eliminarDelCarrito(idProducto) {
  let carrito = ModeloPersistencia.obtenerCarrito();
  carrito = carrito.filter(item => item.id !== idProducto);
  ModeloPersistencia.guardarCarrito(carrito);
  actualizarVistaCarrito();
}

function actualizarVistaCarrito() {
  const carrito = ModeloPersistencia.obtenerCarrito();
  const contador = document.getElementById("contadorCarrito");
  const contenedorItems = document.getElementById("elementosCarrito");
  const totalTexto = document.getElementById("montoTotalCarrito");

  contador.textContent = carrito.reduce((acc, el) => acc + el.cantidad, 0);
  contenedorItems.innerHTML = "";

  let total = 0;

  if (carrito.length === 0) {
    contenedorItems.innerHTML = `<p style="color: var(--color-texto-mutado); text-align: center; margin-top: 2rem;">Tu carrito está vacío.</p>`;
  } else {
    carrito.forEach(item => {
      total += item.precio * item.cantidad;
      const fila = document.createElement("div");
      fila.className = "item-panel";
      fila.innerHTML = `
        <div>
          <strong>${item.nombre}</strong>
          <div style="font-size: 0.85rem; color: var(--color-texto-mutado);">$${item.precio.toFixed(2)} x ${item.cantidad}</div>
        </div>
        <button onclick="eliminarDelCarrito(${item.id})" style="background: none; border: none; cursor: pointer; color: red;">✕</button>
      `;
      contenedorItems.appendChild(fila);
    });
  }

  totalTexto.textContent = `$${total.toFixed(2)} MXN`;
}

// 3. Gestión de Lista de Deseos
function conmutarDeseo(idProducto) {
  const producto = listaProductosGlobal.find(p => p.id === idProducto);
  if (!producto) return;

  let deseos = ModeloPersistencia.obtenerDeseos();
  const existe = deseos.some(d => d.productoId === idProducto);

  if (existe) {
    deseos = deseos.filter(d => d.productoId !== idProducto);
  } else {
    const item = elegido(idProducto);
    if (!item) return alert("Producto agotado.");
    deseos.push(item);
  }

  ModeloPersistencia.guardarDeseos(deseos);
  actualizarVistaDeseos();
  renderizarCatalogo(listaProductosGlobal);
}

function actualizarVistaDeseos() {
  const deseos = ModeloPersistencia.obtenerDeseos();
  const contador = document.getElementById("contadorDeseos");
  const contenedorItems = document.getElementById("elementosDeseos");

  contador.textContent = deseos.length;
  contenedorItems.innerHTML = "";

  if (deseos.length === 0) {
    contenedorItems.innerHTML = `<p style="color: var(--color-texto-mutado); text-align: center; margin-top: 2rem;">No tienes favoritos guardados.</p>`;
  } else {
    deseos.forEach(item => {
      const fila = document.createElement("div");
      fila.className = "item-panel";
      fila.innerHTML = `
        <div>
          <strong>${item.nombre}</strong>
          <div style="font-size: 0.85rem;">$${Number(item.precio).toFixed(2)}</div>
        </div>
        <button class="boton-primario" onclick="deseoAlCarrito(${item.id})">Al carrito</button>
        <button onclick="conmutarDeseo(${item.productoId})" style="background: none; border: none; cursor: pointer;">✕</button>
      `;
      contenedorItems.appendChild(fila);
    });
  }
}

function deseoAlCarrito(idVariante) {
  agregarAlCarrito(ModeloPersistencia.obtenerDeseos().find(d => d.id === idVariante));
}

// 5. Configuración de Eventos UI y Modales
function configurarEventosUI() {
  const panelCarrito = document.getElementById("panelCarrito");
  const panelDeseos = document.getElementById("panelDeseos");

  document.getElementById("botonVerCarrito").addEventListener("click", () => panelCarrito.classList.add("activo"));
  document.getElementById("botonCerrarCarrito").addEventListener("click", () => panelCarrito.classList.remove("activo"));

  document.getElementById("botonVerDeseos").addEventListener("click", () => panelDeseos.classList.add("activo"));
  document.getElementById("botonCerrarDeseos").addEventListener("click", () => panelDeseos.classList.remove("activo"));

  document.getElementById("botonVaciarCarrito").addEventListener("click", () => {
    ModeloPersistencia.guardarCarrito([]);
    actualizarVistaCarrito();
  });

  document.getElementById("botonFinalizarCompra").addEventListener("click", () => location.href = "comprar.html");

  // Buscador interactivo en tiempo real
  document.getElementById("campoBusqueda").addEventListener("input", (e) => {
    filtrosCatalogo.texto = e.target.value.toLowerCase().trim();
    aplicarFiltrosCatalogo();
  });
}

async function gestionarModalOferta() {
  const modal = document.getElementById("modalOferta");
  const [cupon] = await (await fetch("../api/cupones.php")).json();
  if (!cupon) return;
  document.getElementById("textoOferta").textContent = cupon.descripcion;
  document.getElementById("codigoOferta").textContent = cupon.codigo;

  // Sale al entrar a la tienda y cada vez que inicias sesión
  if (location.search.includes("bienvenida") || !sessionStorage.getItem("herdiex_oferta_vista")) {
    modal.style.display = "flex";
  }

  const cerrar = () => {
    modal.style.display = "none";
    sessionStorage.setItem("herdiex_oferta_vista", "true");
  };
  document.getElementById("botonCerrarModal").addEventListener("click", cerrar);
  document.getElementById("botonAceptarOferta").addEventListener("click", cerrar);
}
