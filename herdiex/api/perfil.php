<?php
require '../config/conexion.php';

$yo = pedirSesion();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $nombre = trim($_POST['nombre'] ?? '');
    $correo = trim($_POST['correo'] ?? '');
    $telefono = trim($_POST['telefono'] ?? '');

    if ($nombre === '' || mb_strlen($nombre) > 120) {
        responder(['error' => 'Escribe un nombre válido de hasta 120 caracteres.']);
    }
    if (!filter_var($correo, FILTER_VALIDATE_EMAIL) || strlen($correo) > 190) {
        responder(['error' => 'Escribe un correo válido.']);
    }
    if ($telefono === '' || mb_strlen($telefono) > 30) {
        responder(['error' => 'Escribe un teléfono válido de hasta 30 caracteres.']);
    }

    $correoEnUso = consulta(
        "SELECT id FROM usuarios WHERE correo = ? AND id <> ?",
        [$correo, $yo]
    )->fetch();
    if ($correoEnUso) {
        responder(['error' => 'Ese correo ya está registrado por otra cuenta.']);
    }

    consulta(
        "UPDATE usuarios SET nombre = ?, correo = ?, telefono = ? WHERE id = ?",
        [$nombre, $correo, $telefono, $yo]
    );

    $usuario = consulta(
        "SELECT id, nombre, correo, telefono, foto_perfil AS foto FROM usuarios WHERE id = ?",
        [$yo]
    )->fetch();
    $_SESSION['usuario'] = $usuario;

    responder(['actualizado' => true, 'usuario' => $usuario, 'mensaje' => 'Tu perfil se actualizó correctamente.']);
}

$usuario = consulta(
    "SELECT id, nombre, correo, telefono, foto_perfil AS foto FROM usuarios WHERE id = ?",
    [$yo]
)->fetch();

if (!$usuario) {
    session_destroy();
    responder(['error' => 'No se encontró tu cuenta. Inicia sesión nuevamente.']);
}

responder(['usuario' => $usuario]);
