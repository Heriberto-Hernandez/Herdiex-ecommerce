const temaGuardado = localStorage.getItem("herdiex_tema") || "claro";
document.documentElement.dataset.tema = temaGuardado;

document.addEventListener("DOMContentLoaded", () => {
  const destino = document.querySelector(".acciones-usuario") || document.querySelector(".enlaces-navegacion");
  if (!destino) return;

  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "boton-tema";
  boton.setAttribute("aria-pressed", String(document.documentElement.dataset.tema === "oscuro"));

  const actualizarBoton = () => {
    const oscuro = document.documentElement.dataset.tema === "oscuro";
    boton.textContent = oscuro ? "☀️" : "🌙";
    boton.title = oscuro ? "Activar modo claro" : "Activar modo nocturno";
    boton.setAttribute("aria-label", boton.title);
    boton.setAttribute("aria-pressed", String(oscuro));
  };

  boton.addEventListener("click", () => {
    const oscuro = document.documentElement.dataset.tema !== "oscuro";
    document.documentElement.dataset.tema = oscuro ? "oscuro" : "claro";
    localStorage.setItem("herdiex_tema", oscuro ? "oscuro" : "claro");
    actualizarBoton();
  });

  actualizarBoton();
  destino.appendChild(boton);
});
