<?php
require_once "conexao.php";

if ($_SERVER["REQUEST_METHOD"] === "GET") {
    $pedidos_resultado = $conexao->query("SELECT * FROM pedidos ORDER BY id_pedido DESC");
    $itens_resultado = $conexao->query("SELECT * FROM itens_pedido ORDER BY id_item DESC");
    $pagamentos_resultado = $conexao->query("SELECT * FROM pagamentos ORDER BY id_pagamento DESC");

    $pedidos = [];
    $itens_pedido = [];
    $pagamentos = [];

    while ($linha = $pedidos_resultado->fetch_assoc()) {
        $linha["cancelado"] = (bool) $linha["cancelado"];
        $pedidos[] = $linha;
    }

    while ($linha = $itens_resultado->fetch_assoc()) {
        $itens_pedido[] = $linha;
    }

    while ($linha = $pagamentos_resultado->fetch_assoc()) {
        $pagamentos[] = $linha;
    }

    echo json_encode([
        "pedidos" => $pedidos,
        "itens_pedido" => $itens_pedido,
        "pagamentos" => $pagamentos
    ]);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $dados = json_decode(file_get_contents("php://input"), true);

    $acao = $dados["acao"] ?? "criar";

    if ($acao === "alterar_status") {
        $id_pedido = $dados["id_pedido"] ?? 0;
        $status_atual = $dados["status_atual"] ?? "Em Preparo";

        $sql = "UPDATE pedidos
                SET status_atual = ?
                WHERE id_pedido = ?";

        $stmt = $conexao->prepare($sql);
        $stmt->bind_param("si", $status_atual, $id_pedido);
        $stmt->execute();

        echo json_encode(["mensagem" => "Status alterado com sucesso"]);
        exit;
    }

    if ($acao === "cancelar") {
        $id_pedido = $dados["id_pedido"] ?? 0;
        $motivo_cancelamento = $dados["motivo_cancelamento"] ?? "Cancelado pelo operador";

        $sql = "UPDATE pedidos
                SET cancelado = 1,
                    status_atual = 'Cancelado',
                    motivo_cancelamento = ?
                WHERE id_pedido = ?";

        $stmt = $conexao->prepare($sql);
        $stmt->bind_param("si", $motivo_cancelamento, $id_pedido);
        $stmt->execute();

        echo json_encode(["mensagem" => "Pedido cancelado com sucesso"]);
        exit;
    }

    $pedido = $dados["pedido"] ?? [];
    $itens = $dados["itens"] ?? [];
    $pagamento = $dados["pagamento"] ?? [];

    $conexao->begin_transaction();

    try {
        $id_cliente = $pedido["id_cliente"] ?? 0;
        $id_funcionario = $pedido["id_funcionario"] ?? 0;
        $id_caixa = $pedido["id_caixa"] ?? 0;
        $id_motoboy = $pedido["id_motoboy"] ?? null;
        $status_atual = $pedido["status_atual"] ?? "Em Preparo";
        $taxa_entrega = $pedido["taxa_entrega"] ?? 0;
        $valor_total = $pedido["valor_total"] ?? 0;
        $cancelado = !empty($pedido["cancelado"]) ? 1 : 0;
        $motivo_cancelamento = $pedido["motivo_cancelamento"] ?? "";

        $sql_pedido = "INSERT INTO pedidos
            (id_cliente, id_funcionario, id_caixa, id_motoboy, status_atual, taxa_entrega, valor_total, cancelado, motivo_cancelamento)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";

        $stmt_pedido = $conexao->prepare($sql_pedido);
        $stmt_pedido->bind_param(
            "iiiisddis",
            $id_cliente,
            $id_funcionario,
            $id_caixa,
            $id_motoboy,
            $status_atual,
            $taxa_entrega,
            $valor_total,
            $cancelado,
            $motivo_cancelamento
        );
        $stmt_pedido->execute();

        $id_pedido = $stmt_pedido->insert_id;

        $sql_item = "INSERT INTO itens_pedido
(id_pedido, id_produto, quantidade, valor_cobrado, observacao)
VALUES (?, ?, ?, ?, ?)";

$stmt_item = $conexao->prepare($sql_item);

foreach ($itens as $item) {

    $id_produto = $item["id_produto"];
    $quantidade = $item["quantidade"];
    $valor_cobrado = $item["valor_cobrado"];
    $observacao = $item["observacao"] ?? "";

    $stmt_item->bind_param(
        "iiids",
        $id_pedido,
        $id_produto,
        $quantidade,
        $valor_cobrado,
        $observacao
    );

    $stmt_item->execute();
}

        $forma_pagamento = $pagamento["forma_pagamento"] ?? "";
        $valor_pago = $pagamento["valor_pago"] ?? 0;

        $sql_pagamento = "INSERT INTO pagamentos
            (id_pedido, forma_pagamento, valor_pago)
            VALUES (?, ?, ?)";

        $stmt_pagamento = $conexao->prepare($sql_pagamento);
        $stmt_pagamento->bind_param(
            "isd",
            $id_pedido,
            $forma_pagamento,
            $valor_pago
        );
        $stmt_pagamento->execute();

        $conexao->commit();

        echo json_encode([
            "mensagem" => "Pedido cadastrado com sucesso",
            "id_pedido" => $id_pedido
        ]);
        exit;
    } catch (Exception $erro) {
        $conexao->rollback();

        http_response_code(500);
        echo json_encode([
            "erro" => "Erro ao cadastrar pedido",
            "detalhe" => $erro->getMessage()
        ]);
        exit;
    }
}
?>