<?php
require '../config/conexion.php';

session_destroy();
responder(['ir' => 'index.html']);
