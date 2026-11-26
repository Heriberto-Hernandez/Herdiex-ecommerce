<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

require_once __DIR__ . '/../models/ProductoModel.php';

class ProductoController {
    public function listar() {
        $modelo = new ProductoModel();
        $productos = $modelo->obtenerTodosLosProductos();
        echo json_encode($productos, JSON_UNESCAPED_UNICODE);
    }
}

// Enrutamiento básico para atender peticiones GET
$accion = $_GET['accion'] ?? 'listar';
$controlador = new ProductoController();

if ($accion === 'listar') {
    $controlador->listar();
}
?>