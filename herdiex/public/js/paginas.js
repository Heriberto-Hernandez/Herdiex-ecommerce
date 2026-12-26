// Código de las páginas de cuenta, cupones, reseñas y compra
const $ = id => document.getElementById(id);
const pedir = async (api, opciones) => (await fetch("../api/" + api, opciones)).json();
// Evita que lo que escribe un usuario se interprete como HTML
const limpiar = texto => String(texto).replace(/[&<>"']/g, caracter => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[caracter]);

// Todos los formularios se envían igual: a la API que dice data-api
document.querySelectorAll("form[data-api]").forEach(form => {
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const r = await pedir(form.dataset.api + ".php", { method: "POST", body: new FormData(form) });
    if (r.ir) {
      location.href = r.ir;
      if (r.ir.startsWith("producto")) location.reload();
      if (r.ir === "cuenta.html") location.reload();
      return;
    }
    const mensaje = $("mensaje");
    if (mensaje) mensaje.textContent = r.error || r.mensaje || r.aviso || "";
    if (r.actualizado && r.usuario) {
      $("nombrePerfil").textContent = r.usuario.nombre;
      $("resumenCorreo").textContent = r.usuario.correo;
      $("resumenTelefono").textContent = r.usuario.telefono;
      $("formularioPerfil").hidden = true;
      $("botonEditarPerfil").setAttribute("aria-expanded", "false");
    }
    if (r.comprado) {
      if (r.aviso && mensaje) mensaje.textContent += " " + r.aviso;
      localStorage.removeItem("herdiex_carrito2");
      form.remove();
      $("resumenCompra").innerHTML = "";
    }
  });
});

async function borrarTarjeta(id) {
  const datos = new FormData();
  datos.append("borrar", id);
  await pedir("tarjetas.php", { method: "POST", body: datos });
  location.reload();
}

async function cargar() {
  if ($("nombrePerfil")) {
    const respuesta = await pedir("perfil.php");
    if (respuesta.error) return location.href = "login.html";

    const usuario = respuesta.usuario;
    $("nombrePerfil").textContent = usuario.nombre;
    $("resumenCorreo").textContent = usuario.correo;
    $("resumenTelefono").textContent = usuario.telefono;
    $("campoNombre").value = usuario.nombre;
    $("campoCorreo").value = usuario.correo;
    $("campoTelefono").value = usuario.telefono;
    if (usuario.foto) {
      const foto = document.createElement("img");
      foto.src = "../public/uploads/" + encodeURIComponent(usuario.foto);
      foto.alt = "";
      $("avatarPerfil").appendChild(foto);
    } else {
      $("avatarPerfil").textContent = usuario.nombre.trim().charAt(0).toUpperCase();
    }
    $("botonEditarPerfil").addEventListener("click", () => {
      const formulario = $("formularioPerfil");
      formulario.hidden = !formulario.hidden;
      $("botonEditarPerfil").setAttribute("aria-expanded", String(!formulario.hidden));
      if (!formulario.hidden) $("campoNombre").focus();
    });
  }

  if ($("listaCupones")) {
    const cupones = await pedir("cupones.php");
    $("listaCupones").innerHTML = cupones.map(c =>
      `<article class="tarjeta-resena"><div class="codigo-descuento">${limpiar(c.codigo)}</div><p>${limpiar(c.descripcion)}</p></article>`).join("");
  }

  if ($("listaResenas")) {
    const id = new URLSearchParams(location.search).get("id");
    $("productoId").value = id;
    let productos;
    let resenas;
    try {
      [productos, resenas] = await Promise.all([
        pedir("productos.php"),
        pedir("resenas.php?id=" + encodeURIComponent(id))
      ]);
    } catch (error) {
      console.error("No se pudo cargar la ficha del producto.", error);
      $("detalleProducto").textContent = "No se pudo cargar el producto. Recarga la página e inténtalo de nuevo.";
      $("tituloResenas").textContent = "Reseñas no disponibles";
      $("listaResenas").textContent = "No se pudieron cargar las reseñas.";
      $("formularioResena").hidden = true;
      return;
    }

    const producto = productos.find(p => String(p.id) === id);
    if (!producto) {
      $("detalleProducto").innerHTML = "<p>No se encontró este producto.</p>";
      $("tituloResenas").textContent = "Producto no encontrado";
      $("listaResenas").innerHTML = "<p>No se encontró este producto.</p>";
      $("formularioResena").hidden = true;
      return;
    }

    const agotado = producto.variantes.length === 0;
    const imagen = (producto.imagen_principal || "").includes(".")
      ? `<img src="../public/img/${encodeURIComponent(producto.imagen_principal)}" alt="${limpiar(producto.nombre)}">`
      : `<span class="imagen-producto-placeholder">${limpiar(producto.imagen_principal || "👕")}</span>`;
    $("detalleProducto").innerHTML = `
      <div class="detalle-imagen-producto">${imagen}</div>
      <div class="detalle-info-producto">
        <p class="categoria-tag">${limpiar(producto.categoria)} • ${limpiar(producto.material)}</p>
        <h1>${limpiar(producto.nombre)}</h1>
        <p class="precio-producto">$${Number(producto.precio).toFixed(2)} MXN</p>
        <p class="descripcion-producto">${limpiar(producto.descripcion)}</p>
        <label for="varianteProducto">Talla y color</label>
        <select class="campo" id="varianteProducto" ${agotado ? "disabled" : ""}>
          ${agotado
            ? '<option value="">Agotado</option>'
            : producto.variantes.map(v => `<option value="${Number(v.id)}">${limpiar(v.talla)} - ${limpiar(v.color)} (quedan ${Number(v.stock)})</option>`).join("")}
        </select>
        <button class="boton-primario boton-agregar-producto" id="botonAgregarProducto" type="button" ${agotado ? "disabled" : ""}>
          ${agotado ? "Agotado" : "Agregar al carrito"}
        </button>
        <p id="mensajeProducto" class="mensaje-producto" role="status" aria-live="polite"></p>
      </div>
    `;
    document.title = `${producto.nombre} | HerDiex`;
    $("botonAgregarProducto").addEventListener("click", () => {
      const variante = producto.variantes.find(v => Number(v.id) === Number($("varianteProducto").value));
      if (!variante) {
        $("mensajeProducto").textContent = "Selecciona una variante disponible.";
        return;
      }

      const carrito = JSON.parse(localStorage.getItem("herdiex_carrito2")) || [];
      const existente = carrito.find(item => Number(item.id) === Number(variante.id));
      if (existente && Number(existente.cantidad) >= Number(variante.stock)) {
        $("mensajeProducto").textContent = "Ya agregaste todas las piezas disponibles de esta variante.";
        return;
      }

      if (existente) {
        existente.cantidad += 1;
      } else {
        carrito.push({
          id: Number(variante.id),
          productoId: Number(producto.id),
          nombre: `${producto.nombre} (${variante.talla}, ${variante.color})`,
          precio: Number(producto.precio),
          stock: Number(variante.stock),
          cantidad: 1
        });
      }

      localStorage.setItem("herdiex_carrito2", JSON.stringify(carrito));
      $("mensajeProducto").textContent = "Producto agregado al carrito.";
    });

    $("tituloResenas").textContent = `Reseñas de ${producto.nombre}`;
    $("listaResenas").innerHTML = resenas.map(r =>
      `<article class="tarjeta-resena"><div class="estrellas">${"★".repeat(Math.max(0, Math.min(5, Number(r.calificacion))))}</div><p>${limpiar(r.comentario)}</p><strong>— ${limpiar(r.nombre)}</strong></article>`
    ).join("") || "<p>Todavía no hay reseñas para este producto.</p>";
  }

  if ($("listaTarjetas") || $("selectTarjeta")) {
    const tarjetas = await pedir("tarjetas.php");
    if (tarjetas.error) return location.href = "login.html";

    if ($("listaTarjetas")) {
      $("listaTarjetas").innerHTML = tarjetas.map(t =>
        `<article class="tarjeta-cuenta fila-tarjeta"><div><strong>${limpiar(t.titular)}</strong><p>Terminación ${limpiar(t.ultimos_cuatro)}</p></div><button class="boton-secundario" onclick="borrarTarjeta(${Number(t.id)})">Borrar</button></article>`).join("") || "<p>Aún no tienes tarjetas guardadas.</p>";
      const compras = await pedir("compras.php");
      $("listaCompras").innerHTML = compras.map(o =>
        `<article class="tarjeta-cuenta fila-compra"><strong>${limpiar(o.folio)}</strong><span>$${Number(o.total).toFixed(2)}</span><span>${limpiar(o.estado_pago)}</span></article>`
      ).join("") || "<p>Aún no tienes compras.</p>";
      $("botonSalir").addEventListener("click", async () => {
        await pedir("salir.php");
        location.href = "index.html";
      });
    } else {
      $("selectTarjeta").innerHTML = tarjetas.map(t => `<option value="${t.id}">Terminación ${t.ultimos_cuatro}</option>`).join("");
      const cupones = await pedir("cupones.php");
      $("selectCupon").innerHTML = '<option value="">Sin cupón</option>' + cupones.map(c =>
        `<option value="${limpiar(c.codigo)}">${limpiar(c.codigo)} — ${limpiar(c.descripcion)}</option>`
      ).join("");
      const carrito = JSON.parse(localStorage.getItem("herdiex_carrito2")) || [];
      $("campoCarrito").value = JSON.stringify(carrito);
      $("resumenCompra").innerHTML = carrito.map(i => `<p>${i.cantidad} x ${i.nombre} ($${i.precio.toFixed(2)})</p>`).join("");
    }
  }
}
cargar();
