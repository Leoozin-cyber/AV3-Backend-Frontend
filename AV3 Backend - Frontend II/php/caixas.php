<?php
require_once "conexao.php";

if ($_SERVER["REQUEST_METHOD"] === "GET") {
    $resultado = $conexao->query("SELECT * FROM caixas ORDER BY id_caixa DESC");

    $caixas = [];

    while ($linha = $resultado->fetch_assoc()) {
        $caixas[] = $linha;
    }

    echo json_encode($caixas);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $dados = json_decode(file_get_contents("php://input"), true);

    $acao = $dados["acao"] ?? "abrir";

    if ($acao === "fechar") {
        $id_caixa = $dados["id_caixa"] ?? 0;
        $data_fechamento = $dados["data_fechamento"] ?? date("Y-m-d H:i:s");

        $sql = "UPDATE caixas
                SET data_fechamento = ?, status = 'Fechado'
                WHERE id_caixa = ?";

        $stmt = $conexao->prepare($sql);
        $stmt->bind_param("si", $data_fechamento, $id_caixa);
        $stmt->execute();

        echo json_encode(["mensagem" => "Caixa fechado com sucesso"]);
        exit;
    }

    $data_abertura = $dados["data_abertura"] ?? date("Y-m-d H:i:s");
    $fundo_inicial = $dados["fundo_inicial"] ?? 0;
    $status = $dados["status"] ?? "Aberto";

    $sql = "INSERT INTO caixas
            (data_abertura, fundo_inicial, status)
            VALUES (?, ?, ?)";

    $stmt = $conexao->prepare($sql);
    $stmt->bind_param("sds", $data_abertura, $fundo_inicial, $status);
    $stmt->execute();

    echo json_encode([
        "mensagem" => "Caixa aberto com sucesso",
        "id_caixa" => $stmt->insert_id
    ]);
    exit;
}
?>