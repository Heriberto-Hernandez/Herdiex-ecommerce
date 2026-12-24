<?php
// Conexión y funciones que usan todas las APIs
session_start();
header('Content-Type: application/json; charset=utf-8');

$db = new PDO("mysql:host=localhost;dbname=herdiex_sistema_db;charset=utf8mb4", "root", "");
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

// Ejecuta una consulta. Los ? se cambian por los datos
function consulta($sql, $datos = []) {
    global $db;
    $q = $db->prepare($sql);
    $q->execute($datos);
    return $q;
}

// Manda la respuesta al JavaScript y termina
function responder($datos) {
    echo json_encode($datos);
    exit;
}

// Devuelve el id del usuario, o avisa que debe iniciar sesión
function pedirSesion() {
    if (!isset($_SESSION['usuario'])) responder(['error' => 'Primero inicia sesión.']);
    return $_SESSION['usuario']['id'];
}
