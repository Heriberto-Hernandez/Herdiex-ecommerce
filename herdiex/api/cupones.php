<?php
require '../config/conexion.php';

responder(consulta("SELECT codigo, descripcion FROM cupones WHERE activo = 1")->fetchAll());
