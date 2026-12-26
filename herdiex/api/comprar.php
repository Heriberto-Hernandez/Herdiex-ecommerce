<?php
require '../config/conexion.php';

$yo = pedirSesion();
$carrito = json_decode($_POST['carrito'], true);
$metodo = $_POST['metodo'];
if (!$carrito) responder(['error' => 'Tu carrito está vacío.']);
if ($metodo == 'TARJETA' && empty($_POST['tarjeta'])) responder(['error' => 'Agrega una tarjeta en Mi cuenta.']);
$cliente = consulta("SELECT nombre, correo FROM usuarios WHERE id = ?", [$yo])->fetch();
if (!$cliente) responder(['error' => 'No se encontró tu cuenta. Inicia sesión nuevamente.']);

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
        $producto = consulta(
            "SELECT p.precio, p.nombre, v.talla, v.color
             FROM productos p JOIN producto_variantes v ON v.producto_id = p.id
             WHERE v.id = ?",
            [$item['id']]
        )->fetch();
        if (!$producto) throw new Exception('No se encontró uno de los productos de tu carrito.');
        $subtotal += $producto['precio'] * $cantidad;
        $lineas[] = [
            'variante_id' => $item['id'],
            'precio' => $producto['precio'],
            'cantidad' => $cantidad,
            'nombre' => $producto['nombre'],
            'talla' => $producto['talla'],
            'color' => $producto['color']
        ];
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
    foreach ($lineas as $linea) {
        consulta(
            "INSERT INTO detalle_ordenes (orden_id, variante_id, precio_unitario, cantidad) VALUES (?, ?, ?, ?)",
            [$orden, $linea['variante_id'], $linea['precio'], $linea['cantidad']]
        );
    }
    $db->commit();
} catch (Exception $ex) {
    $db->rollBack();
    responder(['error' => $ex->getMessage()]);
}

$remitente = getenv('HERDIEX_EMAIL_FROM') ?: 'herdiex72@gmail.com';
$detalleCorreo = [];
foreach ($lineas as $linea) {
    $detalleCorreo[] = sprintf(
        '%d x %s (talla %s, %s) - $%s',
        $linea['cantidad'],
        str_replace(["\r", "\n"], ' ', $linea['nombre']),
        $linea['talla'],
        $linea['color'],
        number_format($linea['precio'], 2)
    );
}
$cuerpo = "Hola {$cliente['nombre']},\n\n";
$cuerpo .= "Registramos tu compra en HerDiex.\nFolio: $folio\n\n";
$cuerpo .= "Productos:\n" . implode("\n", $detalleCorreo) . "\n\n";
$cuerpo .= "Subtotal: $" . number_format($subtotal, 2) . "\n";
$cuerpo .= "Descuento: $" . number_format($descuento, 2) . "\n";
$cuerpo .= "Total: $" . number_format($subtotal - $descuento, 2) . "\n";
$cuerpo .= "Estado del pago: $estado\n\nGracias por tu compra.";
$cabeceras = "From: HerDiex <$remitente>\r\n";
$cabeceras .= "Reply-To: herdiex72@gmail.com\r\n";
$cabeceras .= "Content-Type: text/plain; charset=UTF-8";

$correoEnviado = false;
$errorCorreo = null;
set_error_handler(function ($severidad, $mensaje) {
    if (error_reporting() & $severidad) {
        throw new ErrorException($mensaje, 0, $severidad);
    }
    return false;
});
try {
    $correoEnviado = mail($cliente['correo'], "Confirmacion de compra HerDiex - $folio", $cuerpo, $cabeceras);
} catch (ErrorException $ex) {
    $errorCorreo = $ex->getMessage();
} finally {
    restore_error_handler();
}

if (!$correoEnviado) {
    error_log("No se pudo enviar el correo de confirmacion del pedido $folio" . ($errorCorreo ? ": $errorCorreo" : "."));
}

$respuesta = [
    'mensaje' => "Compra registrada. Folio: $folio. Total: $" . number_format($subtotal - $descuento, 2),
    'comprado' => true,
    'correoEnviado' => $correoEnviado
];
if (!$correoEnviado) {
    $respuesta['aviso'] = 'La compra quedó registrada, pero no se pudo enviar el correo. Revisa la configuración de correo del servidor.';
}
responder($respuesta);
