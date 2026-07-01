const API_URL = "http://localhost/pizzaria-api";

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

const dataHora = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short"
});

const menu = [
  ["dashboard", "Painel", "Visao Geral", "Painel", "▦"],
  ["clientes", "Clientes", "Clientes", "RF01", "☎"],
  ["cardapio", "Cardapio", "Produtos e Cardapio", "RF02", "▤"],
  ["pedidos", "Pedidos", "Pedidos e Pagamentos", "RF03/RF08", "◉"],
  ["estoque", "Estoque", "Ingredientes e Estoque", "RF04", "▥"],
  ["equipe", "Equipe", "Funcionarios e Motoboys", "RF05/RF07", "♙"],
  ["caixa", "Caixa", "Controle de Caixa", "RF08", "$"]
];

let db = {
  clientes: [],
  funcionarios: [],
  motoboys: [],
  produtos: [],
  ingredientes: [],
  caixas: [],
  pedidos: [],
  itens_pedido: [],
  pagamentos: []
};

let filtroCategoria = "Todos";

function qs(seletor) {
  return document.querySelector(seletor);
}

function qsa(seletor) {
  return [...document.querySelectorAll(seletor)];
}

function pegarDadosFormulario(formulario) {
  return Object.fromEntries(new FormData(formulario).entries());
}

function encontrarPorId(tabela, campoId, valor) {
  return db[tabela].find(item => String(item[campoId]) === String(valor));
}

function normalizarBooleano(valor) {
  return valor === true || valor === 1 || valor === "1";
}

function mostrarAviso(texto) {
  const toast = qs("#toast");

  toast.textContent = texto;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 1800);
}

async function apiGet(arquivo) {
  const resposta = await fetch(`${API_URL}/${arquivo}`);

  if (!resposta.ok) {
    throw new Error(`Erro ao buscar ${arquivo}`);
  }

  return resposta.json();
}

async function apiPost(arquivo, dados) {
  const resposta = await fetch(`${API_URL}/${arquivo}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(dados)
  });

  if (!resposta.ok) {
    throw new Error(`Erro ao salvar em ${arquivo}`);
  }

  return resposta.json();
}

async function carregarClientesDoBanco() {
  db.clientes = await apiGet("clientes.php");
}

async function carregarProdutosDoBanco() {
  const produtos = await apiGet("produtos.php");

  db.produtos = produtos.map(produto => ({
    ...produto,
    preco_pequena: Number(produto.preco_pequena),
    preco_media: Number(produto.preco_media),
    preco_grande: Number(produto.preco_grande),
    preco_familia: Number(produto.preco_familia),
    preco_base: Number(produto.preco_base),
    ativo: normalizarBooleano(produto.ativo)
}));

}

async function carregarIngredientesDoBanco() {
  const ingredientes = await apiGet("ingredientes.php");

  db.ingredientes = ingredientes.map(ingrediente => ({
    ...ingrediente,
    quantidade_estoque: Number(ingrediente.quantidade_estoque)
  }));
}

async function carregarFuncionariosDoBanco() {
  db.funcionarios = await apiGet("funcionarios.php");
}

async function carregarMotoboysDoBanco() {
  const motoboys = await apiGet("motoboys.php");

  db.motoboys = motoboys.map(motoboy => ({
    ...motoboy,
    ativo: normalizarBooleano(motoboy.ativo)
  }));
}

async function carregarCaixasDoBanco() {
  const caixas = await apiGet("caixas.php");

  db.caixas = caixas.map(caixa => ({
    ...caixa,
    fundo_inicial: Number(caixa.fundo_inicial)
  }));
}

async function carregarPedidosDoBanco() {
  const dados = await apiGet("pedidos.php");

  db.pedidos = dados.pedidos || [];
  db.itens_pedido = dados.itens_pedido || [];
  db.pagamentos = dados.pagamentos || [];
}

async function carregarTudoDoBanco() {
  try {
    await carregarClientesDoBanco();
    await carregarProdutosDoBanco();
    await carregarIngredientesDoBanco();
    await carregarFuncionariosDoBanco();
    await carregarMotoboysDoBanco();
    await carregarCaixasDoBanco();
    await carregarPedidosDoBanco();

    renderizarTudo();
    mostrarAviso("Dados carregados do banco");
  } catch (erro) {
    console.log(erro);
    mostrarAviso("Erro ao carregar dados do banco");
  }
}

function criarMenu() {
  const nav = qs("#nav");

  nav.innerHTML = menu.map(item => {
    const [id, nome, , , icone] = item;

    return `
      <button type="button" data-view="${id}" class="${id === "dashboard" ? "active" : ""}">
        <span class="nav-icon">${icone}</span>
        <span>${nome}</span>
      </button>
    `;
  }).join("");

  qsa(".nav button").forEach(botao => {
    botao.addEventListener("click", () => trocarTela(botao.dataset.view));
  });
}

function trocarTela(nomeTela) {
  qsa(".view").forEach(tela => {
    tela.classList.toggle("active", tela.id === `view-${nomeTela}`);
  });

  qsa(".nav button").forEach(botao => {
    botao.classList.toggle("active", botao.dataset.view === nomeTela);
  });

  const itemMenu = menu.find(item => item[0] === nomeTela);

  qs("#section-title").textContent = itemMenu[2];
  qs("#section-eyebrow").textContent = itemMenu[3];

  if (nomeTela === "pedidos") {
    preencherOpcoesPedido();
  }
}

function renderizarTudo() {
  renderizarDashboard();
  renderizarClientes();
  renderizarProdutos();
  renderizarPedidos();
  renderizarIngredientes();
  renderizarEquipe();
  renderizarCaixas();
  preencherOpcoesPedido();
}

function renderizarDashboard() {
  const pedidosAtivos = db.pedidos.filter(pedido => {
    return !normalizarBooleano(pedido.cancelado) && pedido.status_atual !== "Entregue";
  });

  const faturamento = db.pagamentos.reduce((total, pagamento) => {
    return total + Number(pagamento.valor_pago || 0);
  }, 0);

  const caixaAberto = db.caixas.find(caixa => caixa.status === "Aberto");

  qs("#metric-orders").textContent = db.pedidos.length;
  qs("#metric-revenue").textContent = moeda.format(faturamento);
  qs("#metric-cash").textContent = caixaAberto ? "Aberto" : "Fechado";
  qs("#metric-deliveries").textContent = db.pedidos.filter(p => p.status_atual === "Saiu para Entrega").length;

  qs("#queue-count").textContent = `${pedidosAtivos.length} em andamento`;

  qs("#dashboard-orders").innerHTML = pedidosAtivos.length
    ? pedidosAtivos.slice(0, 4).map(criarCardPedido).join("")
    : `<div class="empty">Nenhum pedido em andamento.</div>`;

  const estoqueBaixo = db.ingredientes.filter(ingrediente => {
    const limite = ingrediente.unidade_medida === "UN" ? 20 : 3;
    return Number(ingrediente.quantidade_estoque) <= limite;
  });

  qs("#stock-alerts").innerHTML = estoqueBaixo.length
    ? estoqueBaixo.map(ingrediente => `
        <div class="stock-item">
          <div>
            <strong>${ingrediente.nome}</strong>
            <div class="muted">${ingrediente.quantidade_estoque} ${ingrediente.unidade_medida}</div>
          </div>
          <span class="badge yellow">Baixo</span>
        </div>
      `).join("")
    : `<div class="empty">Estoque sem alertas.</div>`;
}

function renderizarClientes() {
  const termo = (qs("#client-search").value || "").toLowerCase();

  const clientesFiltrados = db.clientes.filter(cliente => {
    const texto = `${cliente.nome} ${cliente.telefone}`.toLowerCase();
    return texto.includes(termo);
  });

  qs("#clients-table").innerHTML = clientesFiltrados.length
    ? clientesFiltrados.map(cliente => `
        <tr>
          <td>${cliente.telefone}</td>
          <td>${cliente.nome}</td>
          <td>${cliente.bairro}</td>
          <td>${cliente.logradouro}, ${cliente.numero || "s/n"}</td>
        </tr>
      `).join("")
    : `<tr><td colspan="4">Nenhum cliente cadastrado.</td></tr>`;
}

function renderizarProdutos() {
  const produtosFiltrados = db.produtos.filter(produto => {
    return filtroCategoria === "Todos" || produto.categoria === filtroCategoria;
  });

  qs("#products-grid").innerHTML = produtosFiltrados.length
    ? produtosFiltrados.map(produto => `
        <article class="product-card">
          <strong>${produto.nome}</strong>

          <div class="muted">${produto.categoria}</div>

          ${
            produto.categoria === "Pizza"
              ? `
                <p class="price">
                  P: ${moeda.format(produto.preco_pequena)}<br>
                  M: ${moeda.format(produto.preco_media)}<br>
                  G: ${moeda.format(produto.preco_grande)}<br>
                  F: ${moeda.format(produto.preco_familia)}
                </p>
              `
              : `
                <p class="price">
                  ${moeda.format(produto.preco_base)}
                </p>
              `
          }

          <span class="badge ${produto.ativo ? "green" : "red"}">
            ${produto.ativo ? "Ativo" : "Inativo"}
          </span>
        </article>
      `).join("")
    : `<div class="empty">Nenhum produto nesta categoria.</div>`;
}

function criarBadgeStatus(status) {
  let classe = "";

  if (status === "Entregue") classe = "green";
  if (status === "Cancelado") classe = "red";
  if (status === "Saiu para Entrega") classe = "yellow";

  return `<span class="badge ${classe}">${status}</span>`;
}

function criarCardPedido(pedido) {
  const cliente = encontrarPorId("clientes", "id_cliente", pedido.id_cliente) || {};
  const motoboy = encontrarPorId("motoboys", "id_motoboy", pedido.id_motoboy) || {};

  const itensDoPedido = db.itens_pedido.filter(item => {
    return String(item.id_pedido) === String(pedido.id_pedido);
  });

  const textoItens = itensDoPedido.map(item => {
    const produto = encontrarPorId("produtos", "id_produto", item.id_produto) || {};

    let icone = "📦";

    if (produto.categoria === "Pizza") {
        icone = "🍕";
    } else if (produto.categoria === "Bebida") {
        icone = "🥤";
    } else if (produto.categoria === "Borda") {
        icone = "🧀";
    }

    return `${icone} ${produto.nome || "Produto"} • ${item.quantidade} un`;
}).join("<br>");

  return `
    <article class="order-card">
      <div class="order-top">
        <div>
          <strong>#${pedido.id_pedido} - ${cliente.nome || "Cliente"}</strong>
          <div class="muted">
            ${textoItens || "Sem itens"} • ${motoboy.nome || "sem motoboy"}
          </div>
        </div>

        ${criarBadgeStatus(normalizarBooleano(pedido.cancelado) ? "Cancelado" : pedido.status_atual)}
      </div>

      <div class="price">${moeda.format(Number(pedido.valor_total || 0))}</div>

      <div class="order-actions">
        <button data-status="Em Preparo" data-order="${pedido.id_pedido}">Preparo</button>
        <button data-status="Saiu para Entrega" data-order="${pedido.id_pedido}">Saiu</button>
        <button data-status="Entregue" data-order="${pedido.id_pedido}">Entregue</button>
        <button data-cancel="${pedido.id_pedido}">Cancelar</button>
      </div>
    </article>
  `;
}

function renderizarPedidos() {
  qs("#orders-total-label").textContent = `${db.pedidos.length} pedidos`;

  qs("#orders-list").innerHTML = db.pedidos.length
    ? db.pedidos.slice().reverse().map(criarCardPedido).join("")
    : `<div class="empty">Registre o primeiro pedido.</div>`;

  qsa("[data-status]").forEach(botao => {
    botao.addEventListener("click", async () => {
      try {
        await apiPost("pedidos.php", {
          acao: "alterar_status",
          id_pedido: botao.dataset.order,
          status_atual: botao.dataset.status
        });

        await carregarPedidosDoBanco();
        renderizarTudo();

        mostrarAviso("Status alterado");
      } catch (erro) {
        mostrarAviso("Erro ao alterar status");
        console.log(erro);
      }
    });
  });

  qsa("[data-cancel]").forEach(botao => {
    botao.addEventListener("click", async () => {
      try {
        await apiPost("pedidos.php", {
          acao: "cancelar",
          id_pedido: botao.dataset.cancel,
          motivo_cancelamento: "Cancelado pelo operador"
        });

        await carregarPedidosDoBanco();
        renderizarTudo();

        mostrarAviso("Pedido cancelado");
      } catch (erro) {
        mostrarAviso("Erro ao cancelar pedido");
        console.log(erro);
      }
    });
  });
}

function renderizarIngredientes() {
  qs("#ingredients-table").innerHTML = db.ingredientes.length
    ? db.ingredientes.map(ingrediente => {
        const limite = ingrediente.unidade_medida === "UN" ? 20 : 3;
        const baixo = Number(ingrediente.quantidade_estoque) <= limite;

        return `
          <tr>
            <td>${ingrediente.nome}</td>
            <td>${ingrediente.unidade_medida}</td>
            <td>${ingrediente.quantidade_estoque}</td>
            <td>
              <span class="badge ${baixo ? "yellow" : "green"}">
                ${baixo ? "Baixo" : "OK"}
              </span>
            </td>
          </tr>
        `;
      }).join("")
    : `<tr><td colspan="4">Nenhum ingrediente.</td></tr>`;
}

function renderizarEquipe() {
  qs("#employees-list").innerHTML = db.funcionarios.length
    ? db.funcionarios.map(funcionario => `
        <div class="person-card">
          <strong>${funcionario.nome}</strong>
          <div class="muted">${funcionario.perfil_acesso}</div>
        </div>
      `).join("")
    : `<div class="empty">Nenhum funcionario.</div>`;

  qs("#motoboys-list").innerHTML = db.motoboys.length
    ? db.motoboys.map(motoboy => `
        <div class="person-card">
          <strong>${motoboy.nome}</strong>
          <div class="muted">${motoboy.placa_veiculo}</div>
          <span class="badge ${motoboy.ativo ? "green" : "red"}">
            ${motoboy.ativo ? "Ativo" : "Inativo"}
          </span>
        </div>
      `).join("")
    : `<div class="empty">Nenhum motoboy.</div>`;
}

function renderizarCaixas() {
  qs("#cash-table").innerHTML = db.caixas.length
    ? db.caixas.map(caixa => `
        <tr>
          <td>${dataHora.format(new Date(caixa.data_abertura))}</td>
          <td>${caixa.data_fechamento ? dataHora.format(new Date(caixa.data_fechamento)) : "-"}</td>
          <td>${moeda.format(Number(caixa.fundo_inicial || 0))}</td>
          <td>
            <span class="badge ${caixa.status === "Aberto" ? "green" : ""}">
              ${caixa.status}
            </span>
          </td>
        </tr>
      `).join("")
    : `<tr><td colspan="4">Nenhum caixa.</td></tr>`;
}

function preencherSelect(select, dados, campoId, texto, opcaoVazia = "") {
  select.innerHTML = "";

  if (opcaoVazia) {
    select.innerHTML += `<option value="">${opcaoVazia}</option>`;
  }

  select.innerHTML += dados.map(item => {
    return `<option value="${item[campoId]}">${texto(item)}</option>`;
  }).join("");
}

function preencherOpcoesPedido() {
  preencherSelect(
    qs("#order-form [name=id_cliente]"),
    db.clientes,
    "id_cliente",
    cliente => `${cliente.nome} - ${cliente.telefone}`
  );

  preencherSelect(
    qs("#order-form [name=id_funcionario]"),
    db.funcionarios,
    "id_funcionario",
    funcionario => funcionario.nome
  );

  preencherSelect(
    qs("#order-form [name=id_caixa]"),
    db.caixas.filter(caixa => caixa.status === "Aberto"),
    "id_caixa",
    caixa => `Caixa #${caixa.id_caixa}`,
    "Abra um caixa"
  );

  preencherSelect(
    qs("#order-form [name=id_motoboy]"),
    db.motoboys.filter(motoboy => motoboy.ativo),
    "id_motoboy",
    motoboy => motoboy.nome,
    "Retirada/balcao"
  );

  preencherSelect(
    qs("#order-form [name=id_produto_pizza]"),
    db.produtos.filter(produto => produto.ativo && produto.categoria === "Pizza"),
    "id_produto",
    produto => produto.nome, 
    "Nenhuma pizza"
  );

  preencherSelect(
    qs("#order-form [name=id_produto_bebida]"),
    db.produtos.filter(produto => produto.ativo && produto.categoria === "Bebida"),
    "id_produto",
    produto => `${produto.nome} - ${moeda.format(produto.preco_base)}`,
    "Nenhuma bebida"
  );
  preencherSelect(
  qs("#order-form [name=id_produto_borda]"),
  db.produtos.filter(produto => produto.ativo && produto.categoria === "Borda"),
  "id_produto",
  produto => `${produto.nome} - ${moeda.format(produto.preco_base)}`,
  "Sem borda"
);
}

function configurarFormularios() {
  qs("#client-form").addEventListener("submit", async event => {
    event.preventDefault();

    const cliente = pegarDadosFormulario(event.target);

    try {
      await apiPost("clientes.php", cliente);

      event.target.reset();

      await carregarClientesDoBanco();
      renderizarTudo();

      mostrarAviso("Cliente salvo no banco");
    } catch (erro) {
      mostrarAviso("Erro ao salvar cliente");
      console.log(erro);
    }
  });

  qs("#product-form").addEventListener("submit", async event => {
    event.preventDefault();

    const dados = pegarDadosFormulario(event.target);

    const produto = {
  nome: dados.nome,
  categoria: dados.categoria,
  preco_base: Number(dados.preco_base),
  preco_pequena: Number(dados.preco_pequena),
  preco_media: Number(dados.preco_media),
  preco_grande: Number(dados.preco_grande),
  preco_familia: Number(dados.preco_familia),

  ativo: event.target.ativo.checked
};

    try {
      await apiPost("produtos.php", produto);

      event.target.reset();
      event.target.ativo.checked = true;

      await carregarProdutosDoBanco();
      renderizarTudo();

      mostrarAviso("Produto salvo no banco");
    } catch (erro) {
      mostrarAviso("Erro ao salvar produto");
      console.log(erro);
    }
  });

  qs("#ingredient-form").addEventListener("submit", async event => {
    event.preventDefault();

    const dados = pegarDadosFormulario(event.target);

    const ingrediente = {
      nome: dados.nome,
      unidade_medida: dados.unidade_medida,
      quantidade_estoque: Number(dados.quantidade_estoque)
    };

    try {
      await apiPost("ingredientes.php", ingrediente);

      event.target.reset();

      await carregarIngredientesDoBanco();
      renderizarTudo();

      mostrarAviso("Ingrediente salvo no banco");
    } catch (erro) {
      mostrarAviso("Erro ao salvar ingrediente");
      console.log(erro);
    }
  });

  qs("#employee-form").addEventListener("submit", async event => {
    event.preventDefault();

    const funcionario = pegarDadosFormulario(event.target);

    try {
      await apiPost("funcionarios.php", funcionario);

      event.target.reset();

      await carregarFuncionariosDoBanco();
      renderizarTudo();

      mostrarAviso("Funcionario salvo no banco");
    } catch (erro) {
      mostrarAviso("Erro ao salvar funcionario");
      console.log(erro);
    }
  });

  qs("#motoboy-form").addEventListener("submit", async event => {
    event.preventDefault();

    const dados = pegarDadosFormulario(event.target);

    const motoboy = {
      nome: dados.nome,
      placa_veiculo: dados.placa_veiculo,
      ativo: event.target.ativo.checked
    };

    try {
      await apiPost("motoboys.php", motoboy);

      event.target.reset();
      event.target.ativo.checked = true;

      await carregarMotoboysDoBanco();
      renderizarTudo();

      mostrarAviso("Motoboy salvo no banco");
    } catch (erro) {
      mostrarAviso("Erro ao salvar motoboy");
      console.log(erro);
    }
  });

  qs("#cash-form").addEventListener("submit", async event => {
    event.preventDefault();

    const dados = pegarDadosFormulario(event.target);

    const caixa = {
      data_abertura: new Date().toISOString().slice(0, 19).replace("T", " "),
      fundo_inicial: Number(dados.fundo_inicial),
      status: "Aberto"
    };

    try {
      await apiPost("caixas.php", caixa);

      await carregarCaixasDoBanco();
      renderizarTudo();

      mostrarAviso("Caixa aberto");
    } catch (erro) {
      mostrarAviso("Erro ao abrir caixa");
      console.log(erro);
    }
  });

  qs("#order-form").addEventListener("submit", async event => {
    event.preventDefault();

    const dados = pegarDadosFormulario(event.target);

    if (!dados.id_caixa) {
      mostrarAviso("Abra um caixa antes de registrar pedido");
      return;
    }

    const itens = [];
    let total = Number(dados.taxa_entrega || 0);

    if (dados.id_produto_pizza) {
      const pizza = encontrarPorId("produtos", "id_produto", dados.id_produto_pizza);
      const quantidadePizza = Number(dados.quantidade_pizza || 1);
      const tamanhoPizza = dados.tamanho_pizza;

let precoPizza = 0;

switch (tamanhoPizza) {

case "Pequena":
    precoPizza = Number(pizza.preco_pequena);
    break;

case "Média":
case "Media":
    precoPizza = Number(pizza.preco_media);
    break;

case "Grande":
    precoPizza = Number(pizza.preco_grande);
    break;

case "Família":
case "Familia":
    precoPizza = Number(pizza.preco_familia);
    break;

default:
    precoPizza = Number(pizza.preco_grande);

}

      if (pizza && quantidadePizza > 0) {
        itens.push({
          id_produto: Number(pizza.id_produto),
          quantidade: quantidadePizza,
          valor_cobrado: precoPizza,
          observacao: dados.observacao
        });

        total += quantidadePizza * precoPizza;
      }
    }
    if (dados.id_produto_borda && !dados.id_produto_pizza) {
    mostrarAviso("Escolha uma pizza antes de adicionar uma borda.");
    return;
}

    if (dados.id_produto_bebida) {
      const bebida = encontrarPorId("produtos", "id_produto", dados.id_produto_bebida);
      const quantidadeBebida = Number(dados.quantidade_bebida || 1);

      if (bebida && quantidadeBebida > 0) {
        itens.push({
          id_produto: Number(bebida.id_produto),
          quantidade: quantidadeBebida,
          valor_cobrado: Number(bebida.preco_base),
          observacao: dados.observacao
        });

        total += quantidadeBebida * Number(bebida.preco_base);
      }
    }

    if (dados.id_produto_borda) {

    const borda = encontrarPorId(
        "produtos",
        "id_produto",
        dados.id_produto_borda
    );

    if (borda) {

        itens.push({
            id_produto: Number(borda.id_produto),
            quantidade: 1,
            valor_cobrado: Number(borda.preco_base),
            observacao: borda.nome
        });

        total += Number(borda.preco_base);

    }

}

    if (itens.length === 0) {
      mostrarAviso("Escolha pelo menos uma pizza ou uma bebida");
      return;
    }

    const pedidoCompleto = {
      acao: "criar",
      pedido: {
        id_cliente: Number(dados.id_cliente),
        id_funcionario: Number(dados.id_funcionario),
        id_caixa: Number(dados.id_caixa),
        id_motoboy: dados.id_motoboy ? Number(dados.id_motoboy) : null,
        status_atual: "Em Preparo",
        taxa_entrega: Number(dados.taxa_entrega || 0),
        valor_total: total,
        cancelado: false,
        motivo_cancelamento: ""
      },
      itens,
      pagamento: {
        forma_pagamento: dados.forma_pagamento,
        valor_pago: total
      }
    };

    try {
      await apiPost("pedidos.php", pedidoCompleto);

      event.target.reset();

      qs("#order-form [name=quantidade_pizza]").value = 1;
      qs("#order-form [name=quantidade_bebida]").value = 1;
      qs("#order-form [name=taxa_entrega]").value = 0;

      await carregarPedidosDoBanco();
      renderizarTudo();

      mostrarAviso("Pedido registrado no banco");
    } catch (erro) {
      mostrarAviso("Erro ao registrar pedido");
      console.log(erro);
    }
  });
}

function configurarBotoes() {
  qs("#client-search").addEventListener("input", renderizarClientes);

  qs("#new-order-btn").addEventListener("click", () => {
    trocarTela("pedidos");
  });

  qs("#close-cash-btn").addEventListener("click", async () => {
    const caixaAberto = db.caixas.find(caixa => caixa.status === "Aberto");

    if (!caixaAberto) {
      mostrarAviso("Nenhum caixa aberto");
      return;
    }

    try {
      await apiPost("caixas.php", {
        acao: "fechar",
        id_caixa: caixaAberto.id_caixa,
        data_fechamento: new Date().toISOString().slice(0, 19).replace("T", " ")
      });

      await carregarCaixasDoBanco();
      renderizarTudo();

      mostrarAviso("Caixa fechado");
    } catch (erro) {
      mostrarAviso("Erro ao fechar caixa");
      console.log(erro);
    }
  });

  qs("#seed-btn").addEventListener("click", async () => {
    await carregarTudoDoBanco();
  });

  qsa("#category-filter button").forEach(botao => {
    botao.addEventListener("click", () => {
      filtroCategoria = botao.dataset.filter;

      qsa("#category-filter button").forEach(item => {
        item.classList.toggle("active", item === botao);
      });

      renderizarProdutos();
    });
  });

  const categoriaProduto = document.getElementById("categoria-produto");

function atualizarCamposProduto() {

  const camposPizza = document.getElementById("campos-pizza");
  const camposBebida = document.getElementById("campos-bebida");

  if (categoriaProduto.value === "Pizza") {

    camposPizza.style.display = "block";
    camposBebida.style.display = "none";

  } else {

    camposPizza.style.display = "none";
    camposBebida.style.display = "block";

  }

}

categoriaProduto.addEventListener("change", atualizarCamposProduto);

atualizarCamposProduto();
}

criarMenu();
configurarFormularios();
configurarBotoes();
renderizarTudo();
carregarTudoDoBanco();


