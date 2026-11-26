/**
 * HerDiex E-commerce Engine
 * Arquitectura modular con funciones en español y almacenamiento persistente.
 */

// Catálogo base fallback (si la base de datos local aún no contiene datos)
const catalogoInicialPrendas = [
  { id: 1, nombre: "Playera Hombre Cuello Redondo", categoria: "Hombre", precio: 380, material: "100% Algodón Recuperado", descripcion: "Corte clásico regular fit con tintes de base vegetal.", imagen: "👕" },
  { id: 2, nombre: "Sudadera Sin Gorro Hombre", categoria: "Hombre", precio: 620, material: "Algodón y Poliéster Reciclado", descripcion: "Tejido térmico ultra suave sin plásticos vírgenes.", imagen: "🧥" },
  { id: 3, nombre: "Sudadera Hoodie Hombre", categoria: "Hombre", precio: 690, material: "Fibras de Botellas PET y Algodón", descripcion: "Bolsillo canguro y capucha reforzada.", imagen: "🎽" },
  { id: 4, nombre: "Blusa Manga Corta Mujer", categoria: "Mujer", precio: 360, material: "Tencel Lyocell Orgánico", descripcion: "Caída ligera, suave y altamente transpirable.", imagen: "👚" },
  { id: 5, nombre: "Blusa Casual Textil Ecológico", categoria: "Mujer", precio: 410, material: "Lino y Algodón Orgánico", descripcion: "Diseño fresco para cualquier ocasión.", imagen: "👗" }
];

// --- MODELO: Manejo del Estado Local (Persistencia) ---
const ModeloPersistencia = {
  obtenerCarrito() {
    return JSON.parse(localStorage.getItem("herdiex_carrito")) || [];
  },
  guardarCarrito(items) {
    localStorage.setItem("herdiex_carrito", JSON.stringify(items));
  },
  obtenerDeseos() {
    return JSON.parse(localStorage.getItem("herdiex_deseos")) || [];
  },
  guardarDeseos(items) {
    localStorage.setItem("herdiex_deseos", JSON.stringify(items));
  },
  registrarTransaccion(datosTransaccion) {
    const historial = JSON.parse(localStorage.getItem("herdiex_transacciones")) || [];
    historial.push(datosTransaccion);
    localStorage.setItem("herdiex_transacciones", JSON.stringify(historial));
  }
};

// --- SERVICIO: Transacciones Simuladas (Inter-App) ---
class CreadorTransaccion {
  constructor(carrito, comprador, metodo) {
    this.folioTransaccion = "HDX-" + Date.now();
    this.fechaCreacion = new Date().toISOString();
    this.comprador = comprador;
    this.productos = carrito;
    this.metodoPago = metodo;
    this.total = carrito.reduce((acumulado, item) => acumulado + item.precio * item.cantidad, 0);
    this.estado = "PENDIENTE";
  }
}

const ServicioTransacciones = {
  async procesarCobro(datos) {
    // Simula comunicación HTTP/REST con otra app receptora
    return new Promise((resolver, rechazar) => {
      setTimeout(() => {
        if (datos.total > 0) {
          datos.estado = "COMPLETADA";
          datos.codigoAutorizacion = "AUTH-" + Math.floor(100000 + Math.random() * 900000);
          ModeloPersistencia.registrarTransaccion(datos);
          resolver(datos);
        } else {
          datos.estado = "RECHAZADA";
          rechazar(new Error("El monto total debe ser mayor a cero."));
        }
      }, 1000);
    });
  }
};

// --- CONTROLADOR: Lógica de Interfaz y Eventos ---
let listaProductosGlobal = [];

document.addEventListener("DOMContentLoaded", () => {
  inicializarTienda();
  configurarEventosUI();
  gestionarModalOferta();
});

async function inicializarTienda() {
  try {
    // Intenta consumir los productos del controlador PHP
    const respuesta = await fetch("../controllers/ProductoController.php?accion=listar");
    if (!respuesta.ok) throw new Error("Endpoint PHP no disponible");
    listaProductosGlobal = await respuesta.json();
  } catch (error) {
    console.warn("Usando catálogo local de contingencia:", error.message);
    listaProductosGlobal = catalogoInicialPrendas;
  }

  renderizarCatalogo(listaProductosGlobal);
  actualizarVistaCarrito();
  actualizarVistaDeseos();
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
    const esDeseo = listaDeseos.some(d => d.id === producto.id);
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta-producto";
    tarjeta.innerHTML = `
      <div class="tarjeta-imagen-contenedor">
        <span style="font-size: 5rem;">${producto.imagen || '👕'}</span>
        <button class="boton-deseo-flotante" onclick="conmutarDeseo(${producto.id})" title="Favorito">
          ${esDeseo ? '❤️' : '🤍'}
        </button>
      </div>
      <div class="tarjeta-cuerpo">
        <span class="categoria-tag">${producto.categoria} • ${producto.material}</span>
        <h3>${producto.nombre}</h3>
        <p class="descripcion-prenda">${producto.descripcion}</p>
        <div class="tarjeta-pie">
          <span class="precio-texto">$${Number(producto.precio).toFixed(2)}</span>
          <button class="boton-primario" onclick="agregarAlCarrito(${producto.id})">Agregar</button>
        </div>
      </div>
    `;
    contenedor.appendChild(tarjeta);
  });
}

// 2. Gestión del Carrito
function agregarAlCarrito(idProducto) {
  const producto = listaProductosGlobal.find(p => p.id === idProducto);
  if (!producto) return;

  const carrito = ModeloPersistencia.obtenerCarrito();
  const elementoExistente = carrito.find(item => item.id === idProducto);

  if (elementoExistente) {
    elementoExistente.cantidad += 1;
  } else {
    carrito.push({
      id: producto.id,
      nombre: producto.nombre,
      precio: Number(producto.precio),
      cantidad: 1
    });
  }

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
  const existe = deseos.some(d => d.id === idProducto);

  if (existe) {
    deseos = deseos.filter(d => d.id !== idProducto);
  } else {
    deseos.push({ id: producto.id, nombre: producto.nombre, precio: producto.precio });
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
        <button onclick="conmutarDeseo(${item.id})" style="background: none; border: none; cursor: pointer;">✕</button>
      `;
      contenedorItems.appendChild(fila);
    });
  }
}

// 4. Finalización de Transacción
async function ejecutarConfirmacionDeCompra() {
  const carrito = ModeloPersistencia.obtenerCarrito();
  if (carrito.length === 0) {
    alert("El carrito está vacío.");
    return;
  }

  const comprador = {
    nombre: "Cliente Registrado",
    correo: "contacto@herdiex.com"
  };

  const nuevaTransaccion = new CreadorTransaccion(carrito, comprador, "TARJETA_OXXO");

  try {
    const confirmacion = await ServicioTransacciones.procesarCobro(nuevaTransaccion);
    alert(`¡Compra Exitosa!\nFolio: ${confirmacion.codigoAutorizacion}\nEnviaremos los detalles a tu correo.`);
    
    // Limpiar carrito tras concretar la transacción
    ModeloPersistencia.guardarCarrito([]);
    actualizarVistaCarrito();
    document.getElementById("panelCarrito").classList.remove("activo");
  } catch (error) {
    alert("No se pudo procesar la transacción: " + error.message);
  }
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

  document.getElementById("botonFinalizarCompra").addEventListener("click", ejecutarConfirmacionDeCompra);

  // Buscador interactivo en tiempo real
  document.getElementById("campoBusqueda").addEventListener("input", (e) => {
    const texto = e.target.value.toLowerCase().trim();
    const filtrados = listaProductosGlobal.filter(p => 
      p.nombre.toLowerCase().includes(texto) || 
      p.categoria.toLowerCase().includes(texto)
    );
    renderizarCatalogo(filtrados);
  });
}

function gestionarModalOferta() {
  const modal = document.getElementById("modalOferta");
  const cerradoPreviamente = sessionStorage.getItem("herdiex_oferta_vista");

  if (!cerradoPreviamente) {
    setTimeout(() => {
      modal.style.display = "flex";
    }, 1500);
  }

  const cerrar = () => {
    modal.style.display = "none";
    sessionStorage.setItem("herdiex_oferta_vista", "true");
  };

  document.getElementById("botonCerrarModal").addEventListener("click", cerrar);
  document.getElementById("botonAceptarOferta").addEventListener("click", cerrar);
}