// Código de las páginas de cuenta, cupones, reseñas y compra
const $ = id => document.getElementById(id);
const pedir = async (api, opciones) => (await fetch("../api/" + api, opciones)).json();
// Evita que lo que escribe un usuario se interprete como HTML
const limpiar = texto => String(texto).replace(/</g, "&lt;");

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
    $("mensaje").textContent = r.error || r.mensaje;
    if (r.comprado) {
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
  if ($("listaCupones")) {
    const cupones = await pedir("cupones.php");
    $("listaCupones").innerHTML = cupones.map(c =>
      `<article class="tarjeta-resena"><div class="codigo-descuento">${c.codigo}</div><p>${c.descripcion}</p></article>`).join("");
  }

  if ($("listaResenas")) {
    const id = new URLSearchParams(location.search).get("id");
    $("productoId").value = id;
    const resenas = await pedir("resenas.php?id=" + id);
    $("listaResenas").innerHTML = resenas.map(r =>
      `<article class="tarjeta-resena"><div class="estrellas">${"★".repeat(r.calificacion)}</div><p>${limpiar(r.comentario)}</p><strong>${limpiar(r.nombre)}</strong></article>`
    ).join("") || "<p>Todavía no hay reseñas.</p>";
  }

  if ($("listaTarjetas") || $("selectTarjeta")) {
    const tarjetas = await pedir("tarjetas.php");
    if (tarjetas.error) return location.href = "login.html";

    if ($("listaTarjetas")) {
      $("listaTarjetas").innerHTML = tarjetas.map(t =>
        `<p>${limpiar(t.titular)}, terminación ${t.ultimos_cuatro} <button class="boton-secundario" onclick="borrarTarjeta(${t.id})">Borrar</button></p>`).join("");
      const compras = await pedir("compras.php");
      $("listaCompras").innerHTML = compras.map(o => `<p>${o.folio}: $${o.total} (${o.estado_pago})</p>`).join("");
      $("botonSalir").addEventListener("click", async () => {
        await pedir("salir.php");
        location.href = "index.html";
      });
    } else {
      $("selectTarjeta").innerHTML = tarjetas.map(t => `<option value="${t.id}">Terminación ${t.ultimos_cuatro}</option>`).join("");
      const carrito = JSON.parse(localStorage.getItem("herdiex_carrito2")) || [];
      $("campoCarrito").value = JSON.stringify(carrito);
      $("resumenCompra").innerHTML = carrito.map(i => `<p>${i.cantidad} x ${i.nombre} ($${i.precio.toFixed(2)})</p>`).join("");
    }
  }
}
cargar();
