document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const rascunho = window.ClubeFluxo ? window.ClubeFluxo.getRascunho() : {};

  let servicoAtual = params.get("servico") || rascunho.servico || "Corte clássico";
  let valorAtual = params.get("valor") || rascunho.valor || "R$ 30";
  let duracaoAtual = params.get("duracao") || rascunho.duracao || "45 min";

  const elTitulo = document.getElementById("servico-titulo") || document.querySelector("h1");
  const elPreco = document.getElementById("servico-preco");
  const elDuracao = document.getElementById("servico-duracao");
  const elImagem = document.getElementById("servico-imagem");
  const elDescricao = document.getElementById("servico-descricao");
  const btnAgendar = document.getElementById("btn-agendar") || document.querySelector(".btn-outline-action");
  const miniCards = document.querySelectorAll(".mini-card");
  const dots = document.querySelectorAll(".carousel-dots .dot-ind");

  function renderizarServico(dados, fotoSrc = null, descricaoTexto = null) {
    servicoAtual = dados.servico;
    valorAtual = dados.valor;
    duracaoAtual = dados.duracao;

    document.title = `${servicoAtual} — Clube do Bigode`;
    if (elTitulo) elTitulo.textContent = servicoAtual;
    if (elPreco) elPreco.textContent = valorAtual;
    if (elDuracao) elDuracao.textContent = duracaoAtual;
    if (elImagem) {
      elImagem.alt = servicoAtual;
      if (fotoSrc) {
        elImagem.src = fotoSrc.replace(/w=\d+/, "w=900");
      }
    }
    if (elDescricao && descricaoTexto) {
      elDescricao.textContent = descricaoTexto;
    }

    if (window.ClubeFluxo) {
      window.ClubeFluxo.salvarRascunho({
        servico: servicoAtual,
        valor: valorAtual,
        duracao: duracaoAtual
      });
    }
  }

  // Inicializa com os dados vindos da URL ou do rascunho
  renderizarServico({
    servico: servicoAtual,
    valor: valorAtual,
    duracao: duracaoAtual
  });

  // Botão principal "Agendar ->"
  if (btnAgendar) {
    btnAgendar.addEventListener("click", (e) => {
      e.preventDefault();
      if (window.ClubeFluxo) {
        window.ClubeFluxo.salvarRascunho({
          servico: servicoAtual,
          valor: valorAtual,
          duracao: duracaoAtual
        });
      }
      window.location.href = `agenda-mensal.html?servico=${encodeURIComponent(servicoAtual)}&valor=${encodeURIComponent(valorAtual)}&duracao=${encodeURIComponent(duracaoAtual)}`;
    });
  }

  // Clicar em "Selecionar ->" nos outros serviços atualiza o detalhe ou leva para agendar
  miniCards.forEach((card) => {
    const btnMini = card.querySelector(".btn-mini");
    if (!btnMini) return;

    btnMini.addEventListener("click", () => {
      const nome = card.querySelector("h3")?.textContent.trim() || "Serviço";
      const preco = card.querySelector(".mini-foot strong")?.textContent.trim() || "R$ 30";
      const duracaoRaw = card.querySelector(".mini-dur")?.textContent.replace(/[^\d\w\s]/g, "").trim() || "45 min";
      const desc = card.querySelector("p")?.textContent.trim() || "";
      const imgSrc = card.querySelector("img")?.getAttribute("src") || "";

      renderizarServico(
        { servico: nome, valor: preco, duracao: duracaoRaw },
        imgSrc,
        desc
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  // Indicadores visuais do carrossel
  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      dots.forEach((d) => d.classList.remove("active"));
      dot.classList.add("active");
    });
  });
});