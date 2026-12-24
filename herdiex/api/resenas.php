<?php
require '../config/conexion.php';

if ($_POST) {
    $yo = pedirSesion();
    consulta("INSERT INTO resenas (producto_id, usuario_id, calificacion, comentario) VALUES (?, ?, ?, ?)",
        [$_POST['producto_id'], $yo, $_POST['calificacion'], $_POST['comentario']]);
    responder(['ir' => 'producto.html?id=' . (int) $_POST['producto_id']]);
}
responder(consulta("SELECT r.calificacion, r.comentario, u.nombre FROM resenas r JOIN usuarios u ON u.id = r.usuario_id
    WHERE r.producto_id = ? ORDER BY r.fecha DESC", [$_GET['id']])->fetchAll());
