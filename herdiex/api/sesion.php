<?php
require '../config/conexion.php';

responder(['usuario' => $_SESSION['usuario'] ?? null]);
