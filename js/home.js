document.addEventListener("DOMContentLoaded", async () => {
  const dateSelector = document.getElementById("date-selector");
  const textoDataAtiva = document.getElementById("texto-data-ativa");
  const timePillsContainer = document.getElementById("time-pills");
  const quickConfirmBox = document.getElementById("quick-confirm-box");
  const quickServiceSelect = document.getElementById("quick-service-select");
  const btnQuickConfirm = document.getElementById("btn-quick-confirm");
  const selectButtons = document.querySelectorAll(".service-card .btn-select");
  const linkContato = document.getElementById("link-contato");

  const HORARIOS_PADRAO = [
    "09:00",
    "10:00",
    "11:00",
    "14:00",
    "15:00",
    "16:00",
    "17:00"
  ];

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

  function parseDataLocal(dataChave, mesChave) {
    const agora = new Date();
    const texto = `${dataChave || ""} ${mesChave || ""}`.toLowerCase().trim();
    const matchDia = texto.match(/\b(\d{1,2})\b/);
    const matchAno = texto.match(/\b(20\d{2})\b/);
    const dia = matchDia ? Number(matchDia[1]) : null;
    const ano = matchAno ? Number(matchAno[1]) : agora.getFullYear();

    let mes = null;
    for (const [chave, idx] of Object.entries(MESES_PT)) {
      const rx = new RegExp(`(^|[^a-zà-ú])${chave}(\\.|[^a-zà-ú]|$)`, "i");
      if (rx.test(texto)) {
        mes = idx;
        break;
      }
    }

    if (dia === null || mes === null) return null;
    return new Date(ano, mes, dia, 0, 0, 0, 0);
  }

  function isDiaPassado(dataObj, agora = new Date()) {
    if (!dataObj) return false;
    const alvo = new Date(dataObj.getFullYear(), dataObj.getMonth(), dataObj.getDate());
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    return alvo < hoje;
  }

  function isHorarioPassado(dataObj, horarioStr, agora = new Date()) {
    if (!dataObj) return false;
    if (isDiaPassado(dataObj, agora)) return true;

    const alvoDia = new Date(dataObj.getFullYear(), dataObj.getMonth(), dataObj.getDate());
    const hojeDia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    if (alvoDia.getTime() !== hojeDia.getTime()) return false;

    const match = String(horarioStr || "").trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return false;

    const slotDate = new Date(
      agora.getFullYear(),
      agora.getMonth(),
      agora.getDate(),
      Number(match[1]),
      Number(match[2]),
      0,
      0
    );
    return slotDate <= agora;
  }

  if (window.ClubeFluxo && typeof window.ClubeFluxo.limparRascunho === "function") {
    window.ClubeFluxo.limparRascunho();
  }

  const agoraInicial = new Date();
  let dateCards = Array.from(document.querySelectorAll(".date-card"));

  dateCards.forEach((card) => {
    const dataCurta = card.querySelector("span")?.textContent.trim() || "";
    const chave = card.dataset.dateKey || `${dataCurta}. ${agoraInicial.getFullYear()}`;
    const mes = card.dataset.month || "Dezembro";
    const dataObj = parseDataLocal(chave, mes);
    if (dataObj && isDiaPassado(dataObj, agoraInicial)) {
      card.remove();
    }
  });

  dateCards = Array.from(document.querySelectorAll(".date-card"));
  if (dateCards.length > 3) {
    dateCards.slice(3).forEach((extra) => extra.remove());
    dateCards = Array.from(document.querySelectorAll(".date-card"));
  }

  let cardAtivoInicial = dateCards.find((c) => c.classList.contains("active")) || dateCards[0];
  if (cardAtivoInicial) {
    dateCards.forEach((c) => c.classList.toggle("active", c === cardAtivoInicial));
  }

  let dataSelecionada =
    cardAtivoInicial?.dataset.dateKey ||
    `${cardAtivoInicial?.querySelector("span")?.textContent.trim() || "17 dez"}. ${agoraInicial.getFullYear()}`;
  let mesSelecionado = cardAtivoInicial?.dataset.month || "Dezembro";
  let horarioRapidoSelecionado = null;

  if (textoDataAtiva && cardAtivoInicial?.dataset.fullDate) {
    textoDataAtiva.textContent = cardAtivoInicial.dataset.fullDate;
  }

  function obterServicoRapidoSelecionado() {
    const raw = quickServiceSelect?.value || "Corte de cabelo|R$ 30|45 min";
    const [servico, valor, duracao] = raw.split("|");
    return {
      servico: (servico || "Corte de cabelo").trim(),
      valor: (valor || "R$ 30").trim(),
      duracao: (duracao || "45 min").trim()
    };
  }

  function atualizarVisibilidadeConfirmacaoRapida() {
    if (!quickConfirmBox) return;
    if (horarioRapidoSelecionado) {
      quickConfirmBox.classList.add("active");
    } else {
      quickConfirmBox.classList.remove("active");
    }
  }

  function selecionarHorariosDaData(horariosDisponiveis, limiteTotal = 4, maxPorTurno = 2) {
    if (!Array.isArray(horariosDisponiveis) || horariosDisponiveis.length === 0) {
      return [];
    }

    if (horariosDisponiveis.length <= limiteTotal) {
      return horariosDisponiveis.slice(0, limiteTotal);
    }

    const manha = [];
    const tarde = [];

    for (const horario of horariosDisponiveis) {
      const hora = parseInt(String(horario).split(":")[0], 10);
      if (!Number.isNaN(hora) && hora < 12) {
        manha.push(horario);
      } else {
        tarde.push(horario);
      }
    }

    const manhaEscolhidos = manha.length > maxPorTurno ? manha.slice(0, maxPorTurno) : manha;
    const tardeEscolhidos = tarde.length > maxPorTurno ? tarde.slice(0, maxPorTurno) : tarde;

    return [...manhaEscolhidos, ...tardeEscolhidos].slice(0, limiteTotal);
  }

  async function buscarHorariosOcupados(dataChave, mesChave) {
    const ocupados = new Set();
    const cliente = window.ClubeSupabase?.cliente;
    if (!cliente) return ocupados;

    const { data: bloqueios } = await cliente
      .from("horarios_bloqueados")
      .select("escopo, mes_referencia, data_agendamento, horario_agendamento")
      .eq("mes_referencia", mesChave);

    if (Array.isArray(bloqueios) && bloqueios.length > 0) {
      const bloqueioMes = bloqueios.some((b) => b.escopo === "mes");
      const bloqueioDia = bloqueios.some(
        (b) => b.escopo === "dia" && b.data_agendamento === dataChave
      );

      if (bloqueioMes || bloqueioDia) {
        HORARIOS_PADRAO.forEach((h) => ocupados.add(h));
        return ocupados;
      }

      bloqueios
        .filter((b) => b.escopo === "horario" && b.data_agendamento === dataChave)
        .forEach((b) => {
          const h = (b.horario_agendamento || "").trim();
          if (h) ocupados.add(h);
        });
    }

    const { data: slotsPublicos, error: erroView } = await cliente
      .from("horarios_ocupados")
      .select("horario_agendamento")
      .eq("data_agendamento", dataChave);

    if (!erroView && Array.isArray(slotsPublicos)) {
      slotsPublicos.forEach((item) => {
        const h = (item.horario_agendamento || "").trim();
        if (h) ocupados.add(h);
      });
      return ocupados;
    }

    const { data: rowsFallback, error: erroFallback } = await cliente
      .from("agendamentos")
      .select("horario_agendamento")
      .eq("data_agendamento", dataChave);

    if (!erroFallback && Array.isArray(rowsFallback)) {
      rowsFallback.forEach((item) => {
        const h = (item.horario_agendamento || "").trim();
        if (h) ocupados.add(h);
      });
    }

    return ocupados;
  }

  async function salvarAgendamentoDireto({ servico, valor, duracao, data, horario }) {
    const dataObj = parseDataLocal(data, mesSelecionado);
    if (isHorarioPassado(dataObj, horario, new Date())) {
      throw new Error("Não é possível agendar uma data ou horário que já passou.");
    }

    if (window.ClubeFluxo && typeof window.ClubeFluxo.salvarRascunho === "function") {
      window.ClubeFluxo.salvarRascunho({ servico, valor, duracao, data, horario });
    }

    if (!window.ClubeSupabase?.criarAgendamento) {
      window.location.href = `pages/detalhe-servico.html?servico=${encodeURIComponent(servico)}&valor=${encodeURIComponent(valor)}&duracao=${encodeURIComponent(duracao)}`;
      return;
    }

    const usuario =
      typeof window.ClubeSupabase.obterUsuarioAtual === "function"
        ? await window.ClubeSupabase.obterUsuarioAtual()
        : null;

    if (!usuario) {
      window.location.href = "pages/modais.html";
      return;
    }

    const perfil =
      typeof window.ClubeSupabase.buscarPerfil === "function"
        ? await window.ClubeSupabase.buscarPerfil(usuario.id)
        : null;

    const nomeCliente = (perfil?.nome_completo || usuario.user_metadata?.nome_completo || "").trim();
    const telefoneCliente = (perfil?.telefone || usuario.user_metadata?.telefone || "").trim();
    const emailCliente = (perfil?.email || usuario.email || "").trim();

    if (!nomeCliente || !telefoneCliente || !emailCliente) {
      window.location.href = "pages/modais.html";
      return;
    }

    await window.ClubeSupabase.criarAgendamento({
      nome_cliente: nomeCliente,
      telefone_cliente: telefoneCliente,
      email_cliente: emailCliente,
      nome_servico: servico,
      valor_servico: valor,
      data_agendamento: data,
      horario_agendamento: horario
    });

    if (typeof window.ClubeFluxo?.limparRascunho === "function") {
      window.ClubeFluxo.limparRascunho();
    }

    window.location.href = "pages/meus-agendamentos.html";
  }

  function vincularEventosPills() {
    const pills = document.querySelectorAll(".time-pill");
    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        pills.forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        horarioRapidoSelecionado = pill.dataset.time || pill.textContent.trim();

        const { servico, valor, duracao } = obterServicoRapidoSelecionado();
        if (window.ClubeFluxo && typeof window.ClubeFluxo.salvarRascunho === "function") {
          window.ClubeFluxo.salvarRascunho({
            servico,
            valor,
            duracao,
            data: dataSelecionada,
            horario: horarioRapidoSelecionado
          });
        }

        atualizarVisibilidadeConfirmacaoRapida();
      });
    });
  }

  async function renderizarProximosHorarios(dataChave, mesChave) {
    if (!timePillsContainer) return;

    horarioRapidoSelecionado = null;
    atualizarVisibilidadeConfirmacaoRapida();
    timePillsContainer.innerHTML = `<span style="font-size:0.8rem;color:var(--text-secondary);">Carregando...</span>`;

    const agora = new Date();
    const dataObj = parseDataLocal(dataChave, mesChave);
    if (dataObj && isDiaPassado(dataObj, agora)) {
      timePillsContainer.innerHTML = `<span style="font-size:0.8rem;color:var(--text-secondary);">Sem horários livres</span>`;
      return;
    }

    const ocupados = await buscarHorariosOcupados(dataChave, mesChave);
    const disponiveis = HORARIOS_PADRAO.filter(
      (h) => !ocupados.has(h) && !isHorarioPassado(dataObj, h, agora)
    );
    const exibidos = selecionarHorariosDaData(disponiveis, 4, 2);

    if (exibidos.length === 0) {
      timePillsContainer.innerHTML = `<span style="font-size:0.8rem;color:var(--text-secondary);">Sem horários livres</span>`;
      return;
    }

    timePillsContainer.innerHTML = exibidos
      .map((horario) => `<button type="button" class="time-pill" data-time="${horario}">${horario}</button>`)
      .join("");

    vincularEventosPills();
  }

  if (quickServiceSelect) {
    quickServiceSelect.addEventListener("change", () => {
      const { servico, valor, duracao } = obterServicoRapidoSelecionado();
      if (window.ClubeFluxo && typeof window.ClubeFluxo.salvarRascunho === "function") {
        window.ClubeFluxo.salvarRascunho({
          servico,
          valor,
          duracao,
          data: dataSelecionada,
          horario: horarioRapidoSelecionado
        });
      }
    });
  }

  if (btnQuickConfirm) {
    btnQuickConfirm.addEventListener("click", async () => {
      if (!horarioRapidoSelecionado) {
        alert("Escolha um horário antes de confirmar.");
        return;
      }

      const { servico, valor, duracao } = obterServicoRapidoSelecionado();
      btnQuickConfirm.disabled = true;
      btnQuickConfirm.textContent = "Confirmando...";

      try {
        await salvarAgendamentoDireto({
          servico,
          valor,
          duracao,
          data: dataSelecionada,
          horario: horarioRapidoSelecionado
        });
      } catch (err) {
        alert(err.message || "Erro ao confirmar agendamento.");
        btnQuickConfirm.disabled = false;
        btnQuickConfirm.textContent = "Confirmar agendamento";
      }
    });
  }

  if (dateSelector) {
    dateCards.forEach((card) => {
      card.addEventListener("click", async () => {
        dateCards.forEach((c) => c.classList.remove("active"));
        card.classList.add("active");

        const dataCurta = card.querySelector("span")?.textContent.trim() || "17 dez";
        dataSelecionada = card.dataset.dateKey || `${dataCurta}. ${new Date().getFullYear()}`;
        mesSelecionado = card.dataset.month || "Dezembro";

        if (textoDataAtiva && card.dataset.fullDate) {
          textoDataAtiva.textContent = card.dataset.fullDate;
        }

        await renderizarProximosHorarios(dataSelecionada, mesSelecionado);
      });
    });
  }

  selectButtons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const card = btn.closest(".service-card");
      const servico =
        card?.dataset.service ||
        card?.querySelector("h3")?.textContent.trim() ||
        "Corte de cabelo";
      const valor =
        card?.dataset.price ||
        card?.querySelector(".price")?.textContent.trim() ||
        "R$ 30";
      const duracao =
        card?.querySelector(".duration span")?.textContent.trim() || "45 min";

      if (window.ClubeFluxo && typeof window.ClubeFluxo.salvarRascunho === "function") {
        window.ClubeFluxo.salvarRascunho({ servico, valor, duracao });
      }

      if (horarioRapidoSelecionado) {
        try {
          await salvarAgendamentoDireto({
            servico,
            valor,
            duracao,
            data: dataSelecionada,
            horario: horarioRapidoSelecionado
          });
          return;
        } catch (err) {
          alert(err.message || "Erro ao confirmar agendamento.");
          return;
        }
      }

      window.location.href = `pages/detalhe-servico.html?servico=${encodeURIComponent(servico)}&valor=${encodeURIComponent(valor)}&duracao=${encodeURIComponent(duracao)}`;
    });
  });

  if (linkContato) {
    linkContato.addEventListener("click", (e) => {
      e.preventDefault();
      alert("Atendimento Clube do Bigode: terça a sábado, das 09h às 19h.");
    });
  }

  await renderizarProximosHorarios(dataSelecionada, mesSelecionado);
});