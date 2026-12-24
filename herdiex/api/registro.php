<?php
require '../config/conexion.php';

if (consulta("SELECT id FROM usuarios WHERE correo = ?", [$_POST['correo']])->fetch()) {
    responder(['error' => 'Ese correo ya está registrado.']);
}

// Foto opcional, solo si es una imagen
$foto = null;
if (!empty($_FILES['foto']['tmp_name'])) {
    $ext = strtolower(pathinfo($_FILES['foto']['name'], PATHINFO_EXTENSION));
    if (in_array($ext, ['jpg', 'jpeg', 'png', 'webp']) && getimagesize($_FILES['foto']['tmp_name'])) {
        $foto = time() . rand(100, 999) . ".$ext";
        move_uploaded_file($_FILES['foto']['tmp_name'], "../public/uploads/$foto");
    }
}

consulta("INSERT INTO usuarios (nombre, correo, telefono, password_hash, foto_perfil) VALUES (?, ?, ?, ?, ?)",
    [$_POST['nombre'], $_POST['correo'], $_POST['telefono'], password_hash($_POST['password'], PASSWORD_DEFAULT), $foto]);
responder(['ir' => 'login.html']);
