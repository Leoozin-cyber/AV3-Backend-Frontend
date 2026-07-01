<?php
require_once "conexao.php";

if ($_SERVER["REQUEST_METHOD"] === "GET") {
    $resultado = $conexao->query("SELECT * FROM motoboys ORDER BY id_motoboy DESC");

    $motoboys = [];

    while ($linha = $resultado->fetch_assoc()) {
        $linha["ativo"] = (bool) $linha["ativo"];
        $motoboys[] = $linha;
    }

    echo json_encode($motoboys);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $dados = json_decode(file_get_contents("php://input"), true);

    $nome = $dados["nome"] ?? "";
    $placa_veiculo = $dados["placa_veiculo"] ?? "";
    $ativo = !empty($dados["ativo"]) ? 1 : 0;

    $sql = "INSERT INTO motoboys
            (nome, placa_veiculo, ativo)
            VALUES (?, ?, ?)";

    $stmt = $conexao->prepare($sql);
    $stmt->bind_param("ssi", $nome, $placa_veiculo, $ativo);
    $stmt->execute();

    echo json_encode([
        "mensagem" => "Motoboy cadastrado com sucesso",
        "id_motoboy" => $stmt->insert_id
    ]);
    exit;
}
?>