<?php
require '../config/conexion.php';

$yo = pedirSesion();
$carrito = json_decode($_POST['carrito'], true);
$metodo = $_POST['metodo'];
if (!$carrito) responder(['error' => 'Tu carrito está vacío.']);
if ($metodo == 'TARJETA' && empty($_POST['tarjeta'])) responder(['error' => 'Agrega una tarjeta en Mi cuenta.']);

try {
    // Transacción: o se guarda todo, o nada
    $db->beginTransaction();
    $subtotal = 0;
    $lineas = [];

    foreach ($carrito as $item) {
        $cantidad = (int) $item['cantidad'];
        if ($cantidad < 1) throw new Exception('Cantidad no válida.');

        // AQUÍ SE DESCUENTA EL STOCK (solo si alcanza)
        $q = consulta("UPDATE producto_variantes SET stock = stock - ? WHERE id = ? AND stock >= ?", [$cantidad, $item['id'], $cantidad]);
        if ($q->rowCount() == 0) throw new Exception('No hay suficiente stock de ' . $item['nombre']);

        // El precio se toma de la base de datos
        $precio = consulta("SELECT p.precio FROM productos p JOIN producto_variantes v ON v.producto_id = p.id WHERE v.id = ?", [$item['id']])->fetchColumn();
        $subtotal += $precio * $cantidad;
        $lineas[] = [$item['id'], $precio, $cantidad];
    }

    $descuento = 0;
    if (!empty($_POST['cupon'])) {
        $c = consulta("SELECT * FROM cupones WHERE codigo = ? AND activo = 1", [trim($_POST['cupon'])])->fetch();
        if (!$c) throw new Exception('Ese cupón no existe.');
        if ($c['solo_primera_compra'] && consulta("SELECT id FROM ordenes WHERE usuario_id = ?", [$yo])->fetch()) {
            throw new Exception('Ese cupón es solo para tu primera compra.');
        }
        $descuento = round($subtotal * $c['porcentaje'] / 100, 2);
    }

    $folio = 'HDX-' . time() . rand(100, 999);
    $estado = $metodo == 'TARJETA' ? 'PAGADO' : 'PENDIENTE';
    consulta("INSERT INTO ordenes (folio, usuario_id, metodo_pago, estado_pago, subtotal, descuento, total) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [$folio, $yo, $metodo, $estado, $subtotal, $descuento, $subtotal - $descuento]);
    $orden = $db->lastInsertId();
    foreach ($lineas as $l) {
        consulta("INSERT INTO detalle_ordenes (orden_id, variante_id, precio_unitario, cantidad) VALUES (?, ?, ?, ?)", [$orden, $l[0], $l[1], $l[2]]);
    }
    $db->commit();
    responder(['mensaje' => "Compra registrada. Folio: $folio. Total: $" . number_format($subtotal - $descuento, 2), 'comprado' => true]);
} catch (Exception $ex) {
    $db->rollBack();
    responder(['error' => $ex->getMessage()]);
}
