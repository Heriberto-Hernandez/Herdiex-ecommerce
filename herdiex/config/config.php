<?php
class Conexion {
    private static $host = "localhost";
    private static $db   = "herdiex_sistema_db";
    private static $user = "root";
    private static $pass = "";
    private static $charset = "utf8mb4";

    public static function conectar() {
        $opciones = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];
        $dsn = "mysql:host=" . self::$host . ";dbname=" . self::$db . ";charset=" . self::$charset;
        try {
            return new PDO($dsn, self::$user, self::$pass, $opciones);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(["error" => "Fallo de conexión a la base de datos: " . $e->getMessage()]);
            exit;
        }
    }
}
?>