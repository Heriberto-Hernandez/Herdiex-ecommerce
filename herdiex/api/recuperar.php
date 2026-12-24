<?php
require '../config/conexion.php';

// Versión sencilla: se comprueba correo + teléfono (no manda correo)
$u = consulta("SELECT id FROM usuarios WHERE correo = ? AND telefono = ?", [$_POST['correo'], $_POST['telefono']])->fetch();
if (!$u) responder(['error' => 'El correo y el teléfono no coinciden.']);

consulta("UPDATE usuarios SET password_hash = ? WHERE id = ?", [password_hash($_POST['password'], PASSWORD_DEFAULT), $u['id']]);
responder(['mensaje' => 'Contraseña cambiada. Ya puedes iniciar sesión.']);
