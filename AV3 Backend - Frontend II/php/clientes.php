<?php
require_once "conexao.php";

if ($_SERVER["REQUEST_METHOD"] === "GET") {
    $resultado = $conexao->query("SELECT * FROM clientes ORDER BY id_cliente DESC");

    $clientes = [];

    while ($linha = $resultado->fetch_assoc()) {
        $clientes[] = $linha;
    }

    echo json_encode($clientes);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $dados = json_decode(file_get_contents("php://input"), true);

    $telefone = $dados["telefone"] ?? "";
    $nome = $dados["nome"] ?? "";
    $logradouro = $dados["logradouro"] ?? "";
    $bairro = $dados["bairro"] ?? "";
    $numero = $dados["numero"] ?? "";

    $sql = "INSERT INTO clientes 
            (telefone, nome, logradouro, bairro, numero)
            VALUES (?, ?, ?, ?, ?)";

    $stmt = $conexao->prepare($sql);
    $stmt->bind_param("sssss", $telefone, $nome, $logradouro, $bairro, $numero);
    $stmt->execute();

    echo json_encode([
        "mensagem" => "Cliente cadastrado com sucesso",
        "id_cliente" => $stmt->insert_id
    ]);
    exit;
}
?>