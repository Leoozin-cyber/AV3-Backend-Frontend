<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

$conexao = new mysqli("localhost", "root", "", "db_pizzaria");

if ($conexao->connect_error) {
    http_response_code(500);
    echo json_encode(["erro" => "Erro ao conectar ao banco"]);
    exit;
}

$conexao->set_charset("utf8mb4");
?>