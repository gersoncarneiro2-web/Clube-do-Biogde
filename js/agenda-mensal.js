document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const agora = new Date();
  const mesAtual = params.get("mes") || "Dezembro";
  const rascunho = window.ClubeFluxo ? window.ClubeFluxo.getRascunho() : {};

  const servico = params.get("servico") || rascunho.servico || "";
  const valor = params.get("valor") || rascunho.valor || "";
  const duracao = params.get("duracao") || rascunho.duracao || "";
  const remarcarId = params.get("remarcarId") || rascunho.remarcandoId || "";

  const MESES_PT = {
    jan: 0, janeiro: 0,
    fev: 1, fevereiro: 1,
    mar: 2, março: 2, marco: 2,
    abr: 3, abril: 3,
    mai: 4, maio: 4,
    jun: 5, junho: 5,
    jul: 6, julho: 6,
    ago: 7, agosto: 7,
    set: 8, setembro: 8,
    out: 9, outubro: 9,
    nov: 10, novembro: 10,
    dez: 11, dezembro: 11
  };

  function resolverMesIndice(nomeMes) {
    const chave = String(nomeMes || "").toLowerCase().trim();
    if (chave in MESES_PT) return MESES_PT[chave];
    const prefixo = chave.slice(0, 3);
    return prefixo in MESES_PT ? MESES_PT[prefixo] : agora.getMonth();
  }

  function isDiaPassadoNoMes(diaNum, nomeMes, ano = agora.getFullYear()) {
    const mesIdx = resolverMesIndice(nomeMes);
    const alvo = new Date(ano, mesIdx, Number(diaNum));
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    return alvo < hoje;
  }

  if ((servico || remarcarId) && window.ClubeFluxo) {
    window.ClubeFluxo.salvarRascunho({
      ...(servico ? { servico } : {}),
      ...(valor ? { valor } : {}),
      ...(duracao ? { duracao } : {}),
      ...(remarcarId ? { remarcandoId: remarcarId } : {})
    });
  }

  const tituloMes = document.getElementById("titulo-mes");
  const btnMeses = document.getElementById("btn-meses");
  const dayCells = document.querySelectorAll(".day-cell:not(.muted)");

  if (tituloMes) {
    tituloMes.textContent = `${mesAtual}, ${agora.getFullYear()}`;
  }

  if (btnMeses) {
    btnMeses.addEventListener("click", () => {
      const q = new URLSearchParams();
      if (servico) q.set("servico", servico);
      if (valor) q.set("valor", valor);
      if (duracao) q.set("duracao", duracao);
      if (remarcarId) q.set("remarcarId", remarcarId);
      window.location.href = q.toString() ? `agenda-meses.html?${q.toString()}` : "agenda-meses.html";
    });
  }

  dayCells.forEach((cell) => {
    const dia = cell.querySelector(".day-num")?.textContent.trim();
    if (!dia) return;

    const passado = isDiaPassadoNoMes(Number(dia), mesAtual, agora.getFullYear());
    if (passado) {
      cell.classList.remove("selected");
      cell.classList.add("muted", "past-day");
      cell.style.cursor = "not-allowed";
      cell.style.opacity = "0.5";
      const info = cell.querySelector(".slot-info");
      if (info) {
        info.className = "slot-info none";
        info.textContent = "Encerrado";
      }
      return;
    }

    cell.addEventListener("click", () => {
      const query = new URLSearchParams({ dia, mes: mesAtual });
      if (servico) query.set("servico", servico);
      if (valor) query.set("valor", valor);
      if (duracao) query.set("duracao", duracao);
      if (remarcarId) query.set("remarcarId", remarcarId);

      window.location.href = `agenda-dia.html?${query.toString()}`;
    });
  });
});