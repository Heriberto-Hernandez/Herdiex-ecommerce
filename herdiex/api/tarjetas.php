<?php
require '../config/conexion.php';

$yo = pedirSesion();

if (isset($_POST['borrar'])) {
    consulta("DELETE FROM tarjetas_usuario WHERE id = ? AND usuario_id = ?", [$_POST['borrar'], $yo]);
    responder(['ok' => true]);
}
if (isset($_POST['numero'])) {
    // Simulación: solo se guardan los últimos 4 dígitos
    consulta("INSERT INTO tarjetas_usuario (usuario_id, titular, ultimos_cuatro, mes_expiracion, anio_expiracion) VALUES (?, ?, ?, ?, ?)",
        [$yo, $_POST['titular'], substr($_POST['numero'], -4), $_POST['mes'], $_POST['anio']]);
    responder(['ir' => 'cuenta.html']);
}
responder(consulta("SELECT * FROM tarjetas_usuario WHERE usuario_id = ?", [$yo])->fetchAll());
