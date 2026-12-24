<?php
require '../config/conexion.php';

$productos = consulta("SELECT * FROM productos WHERE activo = 1")->fetchAll();
foreach ($productos as $i => $p) {
    $productos[$i]['variantes'] = consulta("SELECT id, talla, color, stock FROM producto_variantes WHERE producto_id = ? AND stock > 0", [$p['id']])->fetchAll();
}
responder($productos);
