<?php
require_once "conexao.php";

if ($_SERVER["REQUEST_METHOD"] === "GET") {
    $resultado = $conexao->query("SELECT * FROM produtos ORDER BY id_produto DESC");

    $produtos = [];

    while ($linha = $resultado->fetch_assoc()) {
        $linha["ativo"] = (bool) $linha["ativo"];
        $produtos[] = $linha;
    }

    echo json_encode($produtos);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $dados = json_decode(file_get_contents("php://input"), true);

    $nome = $dados["nome"] ?? "";
    $categoria = $dados["categoria"] ?? "";
    $preco_pequena = $dados["preco_pequena"] ?? 0;
    $preco_media = $dados["preco_media"] ?? 0;
    $preco_grande = $dados["preco_grande"] ?? 0;
    $preco_familia = $dados["preco_familia"] ?? 0;
    $ativo = !empty($dados["ativo"]) ? 1 : 0;

   $sql = "INSERT INTO produtos
(nome, categoria, preco_pequena, preco_media, preco_grande, preco_familia, ativo)
VALUES (?, ?, ?, ?, ?, ?, ?)";

    $stmt = $conexao->prepare($sql);
    if (!$stmt) {
    die(json_encode([
        "erro" => $conexao->error
    ]));
}
    $stmt->bind_param(
    "ssddddi",
    $nome,
    $categoria,
    $preco_pequena,
    $preco_media,
    $preco_grande,
    $preco_familia,
    $ativo
);
    if ($stmt->execute()) {

    echo json_encode([
        "mensagem" => "Produto cadastrado com sucesso",
        "id_produto" => $stmt->insert_id
    ]);

} else {

    echo json_encode([
        "erro" => $stmt->error
    ]);

}
    exit;
}
?>