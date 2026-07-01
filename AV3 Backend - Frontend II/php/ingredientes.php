<?php
require_once "conexao.php";

if ($_SERVER["REQUEST_METHOD"] === "GET") {
    $resultado = $conexao->query("SELECT * FROM ingredientes ORDER BY id_ingrediente DESC");

    $ingredientes = [];

    while ($linha = $resultado->fetch_assoc()) {
        $ingredientes[] = $linha;
    }

    echo json_encode($ingredientes);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $dados = json_decode(file_get_contents("php://input"), true);

    $nome = $dados["nome"] ?? "";
    $unidade_medida = $dados["unidade_medida"] ?? "";
    $quantidade_estoque = $dados["quantidade_estoque"] ?? 0;

    $sql = "INSERT INTO ingredientes
            (nome, unidade_medida, quantidade_estoque)
            VALUES (?, ?, ?)";

    $stmt = $conexao->prepare($sql);
    $stmt->bind_param("ssd", $nome, $unidade_medida, $quantidade_estoque);
    $stmt->execute();

    echo json_encode([
        "mensagem" => "Ingrediente cadastrado com sucesso",
        "id_ingrediente" => $stmt->insert_id
    ]);
    exit;
}
?>