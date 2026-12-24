<?php
require '../config/conexion.php';

$yo = pedirSesion();
responder(consulta("SELECT folio, total, estado_pago FROM ordenes WHERE usuario_id = ? ORDER BY id DESC", [$yo])->fetchAll());
