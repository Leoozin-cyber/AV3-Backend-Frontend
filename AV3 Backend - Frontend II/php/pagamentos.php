<?php
require_once "conexao.php";

if ($_SERVER["REQUEST_METHOD"] === "GET") {
    $resultado = $conexao->query("SELECT * FROM pagamentos ORDER BY id_pagamento DESC");

    $pagamentos = [];

    while ($linha = $resultado->fetch_assoc()) {
        $pagamentos[] = $linha;
    }

    echo json_encode($pagamentos);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $dados = json_decode(file_get_contents("php://input"), true);

    $id_pedido = $dados["id_pedido"] ?? 0;
    $forma_pagamento = $dados["forma_pagamento"] ?? "";
    $valor_pago = $dados["valor_pago"] ?? 0;

    $sql = "INSERT INTO pagamentos
            (id_pedido, forma_pagamento, valor_pago)
            VALUES (?, ?, ?)";

    $stmt = $conexao->prepare($sql);
    $stmt->bind_param("isd", $id_pedido, $forma_pagamento, $valor_pago);
    $stmt->execute();

    echo json_encode([
        "mensagem" => "Pagamento cadastrado com sucesso",
        "id_pagamento" => $stmt->insert_id
    ]);
    exit;
}
?>