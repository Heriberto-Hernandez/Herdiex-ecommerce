<?php
require '../config/conexion.php';

$u = consulta("SELECT * FROM usuarios WHERE correo = ?", [$_POST['correo']])->fetch();
if (!$u || !password_verify($_POST['password'], $u['password_hash'])) {
    responder(['error' => 'Correo o contraseña incorrectos.']);
}
$_SESSION['usuario'] = [
    'id' => $u['id'],
    'nombre' => $u['nombre'],
    'correo' => $u['correo'],
    'telefono' => $u['telefono'],
    'foto' => $u['foto_perfil']
];
responder(['ir' => 'index.html?bienvenida=1']);
