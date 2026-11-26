<?php
require_once __DIR__ . '/../config/conexion.php';

class ProductoModel {
    private $db;

    public function __construct() {
        $this->db = Conexion::conectar();
    }

    // Obtener catálogo completo de prendas sostenibles
    public function obtenerTodosLosProductos() {
        $sentencia = $this->db->prepare("SELECT id, nombre, categoria, precio, imagen, descripcion, material FROM productos");
        $sentencia->execute();
        return $sentencia->fetchAll();
    }
}
?>