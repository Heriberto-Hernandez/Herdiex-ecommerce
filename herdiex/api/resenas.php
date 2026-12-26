<?php
require '../config/conexion.php';

if ($_POST) {
    $yo = pedirSesion();
    $productoId = filter_var($_POST['producto_id'] ?? null, FILTER_VALIDATE_INT);
    $calificacion = filter_var($_POST['calificacion'] ?? null, FILTER_VALIDATE_INT);
    $comentario = trim($_POST['comentario'] ?? '');
    if (!$productoId || !$calificacion || $calificacion < 1 || $calificacion > 5 || $comentario === '') {
        responder(['error' => 'Revisa el producto, la calificación y el comentario.']);
    }
    if (!consulta("SELECT id FROM productos WHERE id = ? AND activo = 1", [$productoId])->fetch()) {
        responder(['error' => 'No se encontró el producto para esta reseña.']);
    }
    consulta("INSERT INTO resenas (producto_id, usuario_id, calificacion, comentario) VALUES (?, ?, ?, ?)",
        [$productoId, $yo, $calificacion, $comentario]);
    responder(['ir' => 'producto.html?id=' . $productoId]);
}

if (isset($_GET['id'])) {
    $productoId = filter_var($_GET['id'], FILTER_VALIDATE_INT);
    if (!$productoId) responder(['error' => 'El producto solicitado no es válido.']);
    responder(consulta(
        "SELECT r.calificacion, r.comentario, u.nombre
         FROM resenas r JOIN usuarios u ON u.id = r.usuario_id
         WHERE r.producto_id = ? AND r.tipo = 'RESENA'
         ORDER BY r.fecha DESC",
        [$productoId]
    )->fetchAll());
}

responder(consulta(
    "SELECT r.producto_id, p.nombre AS producto, r.calificacion, r.comentario, u.nombre, r.fecha
     FROM resenas r
     JOIN usuarios u ON u.id = r.usuario_id
     JOIN productos p ON p.id = r.producto_id
     WHERE r.tipo = 'RESENA' AND p.activo = 1
     ORDER BY r.fecha DESC
     LIMIT 6"
)->fetchAll());
