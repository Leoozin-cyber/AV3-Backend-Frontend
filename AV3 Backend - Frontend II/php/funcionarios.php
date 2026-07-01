<?php
require_once "conexao.php";

if ($_SERVER["REQUEST_METHOD"] === "GET") {
    $resultado = $conexao->query("SELECT * FROM funcionarios ORDER BY id_funcionario DESC");

    $funcionarios = [];

    while ($linha = $resultado->fetch_assoc()) {
        $funcionarios[] = $linha;
    }

    echo json_encode($funcionarios);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $dados = json_decode(file_get_contents("php://input"), true);

    $nome = $dados["nome"] ?? "";
    $perfil_acesso = $dados["perfil_acesso"] ?? "";
    $senha_hash = $dados["senha_hash"] ?? "";

    $sql = "INSERT INTO funcionarios
            (nome, perfil_acesso, senha_hash)
            VALUES (?, ?, ?)";

    $stmt = $conexao->prepare($sql);
    $stmt->bind_param("sss", $nome, $perfil_acesso, $senha_hash);
    $stmt->execute();

    echo json_encode([
        "mensagem" => "Funcionario cadastrado com sucesso",
        "id_funcionario" => $stmt->insert_id
    ]);
    exit;
}
?>