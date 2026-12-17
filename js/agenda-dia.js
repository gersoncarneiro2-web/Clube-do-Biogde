document.addEventListener("DOMContentLoaded", async () => {
  const params = new URLSearchParams(window.location.search);
  const agora = new Date();
  const diaParam = params.get("dia") || String(agora.getDate());
  const mesParam = params.get("mes") || "Dezembro";
  const mesLower = mesParam.toLowerCase();
  const anoAtual = agora.getFullYear();
  const dataFormatada = `${diaParam} ${mesLower.slice(0, 3)}. ${anoAtual}`;

  const rascunhoAtual =
    window.ClubeFluxo && typeof window.ClubeFluxo.getRascunho === "function"
      ? window.ClubeFluxo.getRascunho() || {}
      : {};

  const remarcandoId = (params.get("remarcarId") || rascunhoAtual.remarcandoId || "").trim();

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

  function isDiaPassado() {
    const mesIdx = resolverMesIndice(mesParam);
    const alvo = new Date(anoAtual, mesIdx, Number(diaParam));
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    return alvo < hoje;
  }

  function isHorarioPassado(horarioStr) {
    if (isDiaPassado()) return true;
    const mesIdx = resolverMesIndice(mesParam);
    const alvoDia = new Date(anoAtual, mesIdx, Number(diaParam));
    const hojeDia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    if (alvoDia.getTime() !== hojeDia.getTime()) return false;

    const match = String(horarioStr || "").trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return false;

    const agoraRef = new Date();
    const slotHora = new Date(
      agoraRef.getFullYear(),
      agoraRef.getMonth(),
      agoraRef.getDate(),
      Number(match[1]),
      Number(match[2]),
      0,
      0
    );
    return slotHora <= agoraRef;
  }

  const labelMesAno = document.getElementById("label-mes-ano");
  const tituloDia = document.getElementById("titulo-dia");
  const resumoVagas = document.getElementById("resumo-vagas");
  const seletorCorteDia = document.getElementById("seletor-corte-dia");
  const adminControlBar = document.getElementById("admin-control-bar");
  const adminEscopoSelect = document.getElementById("admin-escopo-select");
  const adminSelecaoResumo = document.getElementById("admin-selecao-resumo");
  const adminStatusMsg = document.getElementById("admin-status-msg");
  const btnAdminLimparSelecao = document.getElementById("btn-admin-limpar-selecao");
  const btnAdminBloquear = document.getElementById("btn-admin-bloquear");
  const btnAdminAbrir = document.getElementById("btn-admin-abrir");
  const btnDias = document.getElementById("btn-dias");
  const btnMeses = document.getElementById("btn-meses");
  const linkVoltar = document.getElementById("link-voltar-calendario");
  const btnGerenciar = document.getElementById("btn-gerenciar-disp");
  const slotRows = Array.from(document.querySelectorAll(".slot-row"));

  const horariosSelecionadosAdmin = new Set();

  const isAdminRole = () => Boolean(window.ClubeAuth && window.ClubeAuth.isAdmin());

  function setAdminStatus(msg, isError = false) {
    if (!adminStatusMsg) return;
    adminStatusMsg.textContent = msg || "";
    adminStatusMsg.style.color = isError ? "#b91c1c" : "var(--accent-terracotta, #9B4B39)";
  }

  function atualizarVisualSelecaoAdmin() {
    slotRows.forEach((row) => {
      const h = row.querySelector(".slot-time")?.textContent.trim();
      row.classList.toggle("admin-selected", Boolean(h && horariosSelecionadosAdmin.has(h)));
    });

    if (!adminSelecaoResumo) return;
    const escopo = adminEscopoSelect?.value || "horario";

    if (escopo === "mes") {
      adminSelecaoResumo.textContent = `Escopo selecionado: mês inteiro (${mesParam}, ${anoAtual})`;
      if (btnAdminLimparSelecao) btnAdminLimparSelecao.style.display = "none";
      return;
    }

    if (escopo === "dia") {
      adminSelecaoResumo.textContent = `Escopo selecionado: dia inteiro (${dataFormatada})`;
      if (btnAdminLimparSelecao) btnAdminLimparSelecao.style.display = "none";
      return;
    }

    if (btnAdminLimparSelecao) btnAdminLimparSelecao.style.display = "";
    if (horariosSelecionadosAdmin.size === 0) {
      adminSelecaoResumo.textContent = "Clique em um ou mais horários abaixo para selecionar";
    } else {
      const lista = Array.from(horariosSelecionadosAdmin).join(", ");
      adminSelecaoResumo.textContent = `Selecionados (${horariosSelecionadosAdmin.size}): ${lista}`;
    }
  }

  function montarUrlMensal() {
    const q = new URLSearchParams({ mes: mesParam });
    if (remarcandoId) {
      q.set("remarcarId", remarcandoId);
      const { servicoEscolhido, valorEscolhido } = obterCorteEscolhido();
      if (servicoEscolhido) q.set("servico", servicoEscolhido);
      if (valorEscolhido) q.set("valor", valorEscolhido);
    }
    return `agenda-mensal.html?${q.toString()}`;
  }

  if (labelMesAno) {
    labelMesAno.textContent = `${mesParam}, ${anoAtual}`;
  }

  if (params.get("dia") && tituloDia) {
    tituloDia.textContent = `Dia ${diaParam} de ${mesLower}`;
  }

  const servicoInicial = params.get("servico") || rascunhoAtual.servico || "";
  if (seletorCorteDia && servicoInicial) {
    const opcaoInicial = Array.from(seletorCorteDia.options).find((opt) =>
      opt.value.startsWith(`${servicoInicial}|`)
    );
    if (opcaoInicial) {
      seletorCorteDia.value = opcaoInicial.value;
    }
  }

  function obterCorteEscolhido() {
    const raw = seletorCorteDia?.value || "Corte de cabelo|R$ 30";
    const [servico, valor] = raw.split("|");
    return {
      servicoEscolhido: (servico || "Corte de cabelo").trim(),
      valorEscolhido: (valor || "R$ 30").trim()
    };
  }

  if (linkVoltar) {
    linkVoltar.href = montarUrlMensal();
  }

  if (btnDias) {
    btnDias.addEventListener("click", () => {
      window.location.href = montarUrlMensal();
    });
  }

  if (btnMeses) {
    btnMeses.addEventListener("click", () => {
      const q = new URLSearchParams();
      if (remarcandoId) {
        q.set("remarcarId", remarcandoId);
        const { servicoEscolhido, valorEscolhido } = obterCorteEscolhido();
        q.set("servico", servicoEscolhido);
        q.set("valor", valorEscolhido);
      }
      window.location.href = q.toString() ? `agenda-meses.html?${q.toString()}` : "agenda-meses.html";
    });
  }

  if (btnGerenciar) {
    btnGerenciar.addEventListener("click", () => {
      if (!isAdminRole()) return;
      adminControlBar?.classList.toggle("active");
    });
  }

  if (seletorCorteDia) {
    seletorCorteDia.addEventListener("change", () => {
      const { servicoEscolhido, valorEscolhido } = obterCorteEscolhido();
      if (window.ClubeFluxo && typeof window.ClubeFluxo.salvarRascunho === "function") {
        window.ClubeFluxo.salvarRascunho({
          servico: servicoEscolhido,
          valor: valorEscolhido,
          data: dataFormatada,
          remarcandoId: remarcandoId || undefined
        });
      }
      if (linkVoltar) {
        linkVoltar.href = montarUrlMensal();
      }
    });
  }

  const eAdmin =
    window.ClubeSupabase && typeof window.ClubeSupabase.verificarAdministrador === "function"
      ? await window.ClubeSupabase.verificarAdministrador()
      : false;

  const adminAtivo = Boolean(eAdmin || isAdminRole());

  if (adminAtivo && adminControlBar) {
    adminControlBar.classList.add("active");
    atualizarVisualSelecaoAdmin();
  }

  if (adminEscopoSelect) {
    adminEscopoSelect.addEventListener("change", () => {
      atualizarVisualSelecaoAdmin();
      setAdminStatus("");
    });
  }

  if (btnAdminLimparSelecao) {
    btnAdminLimparSelecao.addEventListener("click", () => {
      horariosSelecionadosAdmin.clear();
      atualizarVisualSelecaoAdmin();
      setAdminStatus("Seleção de horários limpa.");
    });
  }

  const usuarioAtual =
    window.ClubeSupabase && typeof window.ClubeSupabase.obterUsuarioAtual === "function"
      ? await window.ClubeSupabase.obterUsuarioAtual()
      : null;

  function atualizarResumo() {
    const disponiveis = document.querySelectorAll(".slot-row .badge.available").length;
    const ocupados = document.querySelectorAll(".slot-row .badge.occupied").length;
    if (resumoVagas) {
      resumoVagas.innerHTML = `Disponíveis: <strong>${disponiveis}</strong> &middot; Ocupados: ${ocupados}`;
    }
  }

  function marcarComoOcupado(badge) {
    badge.classList.remove("available");
    badge.classList.add("occupied");
    badge.textContent = "Ocupado";
  }

  function marcarComoDisponivel(badge) {
    badge.classList.remove("occupied");
    badge.classList.add("available");
    badge.textContent = "Disponível";
  }

  function removerBotoesConfirmarOutros(linhaAtiva) {
    document.querySelectorAll(".btn-confirmar-horario").forEach((btn) => {
      if (btn.closest(".slot-row") !== linhaAtiva) {
        btn.remove();
      }
    });
  }

  function setFeedbackLinha(row, texto) {
    let fb = row.querySelector(".slot-feedback");
    if (!fb) {
      fb = document.createElement("div");
      fb.className = "slot-feedback";
      row.appendChild(fb);
    }
    fb.textContent = texto;
  }

  function limparDetalhesClienteLinha(row) {
    const elDetalhes = row.querySelector(".slot-client-details");
    if (elDetalhes) elDetalhes.remove();
  }

  function exibirDetalhesClienteLinha(row, nomeCliente, telefoneCliente, ehDono) {
    if (!nomeCliente && !telefoneCliente) return;
    const infoContainer = row.querySelector(".slot-main-info") || row;
    let elDetalhes = row.querySelector(".slot-client-details");
    if (!elDetalhes) {
      elDetalhes = document.createElement("span");
      elDetalhes.className = "slot-client-details";
      infoContainer.appendChild(elDetalhes);
    }

    const partes = [];
    if (nomeCliente) partes.push(ehDono ? `${nomeCliente} (Você)` : nomeCliente);
    if (telefoneCliente) partes.push(`Tel: ${telefoneCliente}`);
    elDetalhes.textContent = partes.join(" · ");
  }

  function atualizarBotaoAcaoAdmin(row, horario, estaOcupado) {
    if (!adminAtivo) return;
    const actions = row.querySelector(".slot-actions");
    if (!actions) return;

    let btnToggle = row.querySelector(".btn-slot-toggle");
    if (!btnToggle) {
      btnToggle = document.createElement("button");
      btnToggle.type = "button";
      btnToggle.className = "btn-slot-toggle";
      actions.appendChild(btnToggle);
    }

    btnToggle.classList.toggle("abrir", estaOcupado);
    btnToggle.textContent = estaOcupado ? "Abrir" : "Bloquear";
    btnToggle.onclick = async (e) => {
      e.stopPropagation();
      await aplicarBloqueioOuAbertura({
        escopo: "horario",
        horariosAlvo: [horario],
        bloquear: !estaOcupado
      });
    };
  }

  async function buscarBloqueiosAtivos() {
    const cliente = window.ClubeSupabase?.cliente;
    if (!cliente) return [];

    const { data, error } = await cliente
      .from("horarios_bloqueados")
      .select("id, escopo, mes_referencia, data_agendamento, horario_agendamento");

    if (error) {
      console.error("Erro ao consultar horarios_bloqueados:", error);
      setAdminStatus(`Erro ao ler bloqueios no Supabase: ${error.message}`, true);
      return [];
    }

    const mesAlvoLower = mesParam.trim().toLowerCase();
    return (Array.isArray(data) ? data : []).filter((b) => {
      const m = (b.mes_referencia || "").trim().toLowerCase();
      return m === mesAlvoLower || m.startsWith(mesAlvoLower.slice(0, 3));
    });
  }

  async function aplicarBloqueioOuAbertura({ escopo, horariosAlvo, bloquear }) {
    const cliente = window.ClubeSupabase?.cliente;
    if (!cliente) {
      setAdminStatus("Cliente Supabase não inicializado.", true);
      return;
    }

    if (!adminAtivo) {
      setAdminStatus("Apenas contas de administrador podem bloquear ou abrir.", true);
      return;
    }

    if (btnAdminBloquear) btnAdminBloquear.disabled = true;
    if (btnAdminAbrir) btnAdminAbrir.disabled = true;

    try {
      if (escopo === "mes") {
        if (bloquear) {
          const { data: existentes, error: errBusca } = await cliente
            .from("horarios_bloqueados")
            .select("id")
            .eq("escopo", "mes")
            .eq("mes_referencia", mesParam);

          if (errBusca) throw errBusca;

          if (!existentes || existentes.length === 0) {
            const { error } = await cliente.from("horarios_bloqueados").insert({
              escopo: "mes",
              mes_referencia: mesParam,
              data_agendamento: null,
              horario_agendamento: null
            });
            if (error) throw error;
          }
          setAdminStatus(`Mês de ${mesParam} bloqueado com sucesso.`);
        } else {
          const { error } = await cliente
            .from("horarios_bloqueados")
            .delete()
            .eq("escopo", "mes")
            .eq("mes_referencia", mesParam);
          if (error) throw error;
          setAdminStatus(`Mês de ${mesParam} aberto com sucesso.`);
        }
      } else if (escopo === "dia") {
        if (bloquear) {
          const { data: existentes, error: errBusca } = await cliente
            .from("horarios_bloqueados")
            .select("id")
            .eq("escopo", "dia")
            .eq("data_agendamento", dataFormatada);

          if (errBusca) throw errBusca;

          if (!existentes || existentes.length === 0) {
            const { error } = await cliente.from("horarios_bloqueados").insert({
              escopo: "dia",
              mes_referencia: mesParam,
              data_agendamento: dataFormatada,
              horario_agendamento: null
            });
            if (error) throw error;
          }
          setAdminStatus(`Dia ${dataFormatada} bloqueado por inteiro.`);
        } else {
          const { error } = await cliente
            .from("horarios_bloqueados")
            .delete()
            .eq("escopo", "dia")
            .eq("data_agendamento", dataFormatada);
          if (error) throw error;
          setAdminStatus(`Dia ${dataFormatada} aberto.`);
        }
      } else {
        const listaHorarios = Array.isArray(horariosAlvo) && horariosAlvo.length > 0
          ? horariosAlvo
          : Array.from(horariosSelecionadosAdmin);

        if (listaHorarios.length === 0) {
          setAdminStatus("Selecione pelo menos um horário para bloquear ou abrir.", true);
          return;
        }

        for (const hRaw of listaHorarios) {
          const h = String(hRaw || "").trim();
          if (!h) continue;

          if (bloquear) {
            const { data: existentes, error: errBusca } = await cliente
              .from("horarios_bloqueados")
              .select("id")
              .eq("escopo", "horario")
              .eq("data_agendamento", dataFormatada)
              .eq("horario_agendamento", h);

            if (errBusca) throw errBusca;

            if (!existentes || existentes.length === 0) {
              const { error } = await cliente.from("horarios_bloqueados").insert({
                escopo: "horario",
                mes_referencia: mesParam,
                data_agendamento: dataFormatada,
                horario_agendamento: h
              });
              if (error) throw error;
            }
          } else {
            const { error } = await cliente
              .from("horarios_bloqueados")
              .delete()
              .eq("escopo", "horario")
              .eq("data_agendamento", dataFormatada)
              .eq("horario_agendamento", h);
            if (error) throw error;
          }
        }

        horariosSelecionadosAdmin.clear();
        atualizarVisualSelecaoAdmin();
        setAdminStatus(
          bloquear
            ? `Horário(s) bloqueado(s): ${listaHorarios.join(", ")}.`
            : `Horário(s) aberto(s): ${listaHorarios.join(", ")}.`
        );
      }

      await carregarHorariosDoDia();
      atualizarResumo();
    } catch (err) {
      console.error("Erro ao atualizar bloqueio:", err);
      setAdminStatus(err.message || "Erro ao salvar bloqueio no Supabase.", true);
    } finally {
      if (btnAdminBloquear) btnAdminBloquear.disabled = false;
      if (btnAdminAbrir) btnAdminAbrir.disabled = false;
    }
  }

  async function carregarHorariosDoDia() {
    if (!window.ClubeSupabase || !window.ClubeSupabase.cliente) return;

    const horariosOcupados = new Set();
    const mapaVisivelPorHorario = new Map();
    const bloqueios = await buscarBloqueiosAtivos();

    const bloqueioMesAtivo = bloqueios.some((b) => b.escopo === "mes");
    const bloqueioDiaAtivo = bloqueios.some(
      (b) => b.escopo === "dia" && b.data_agendamento === dataFormatada
    );
    const bloqueiosHorarioAtivos = new Set(
      bloqueios
        .filter((b) => b.escopo === "horario" && b.data_agendamento === dataFormatada)
        .map((b) => (b.horario_agendamento || "").trim())
        .filter(Boolean)
    );

    const { data: slotsPublicos, error: erroSlots } = await window.ClubeSupabase.cliente
      .from("horarios_ocupados")
      .select("horario_agendamento")
      .eq("data_agendamento", dataFormatada);

    if (erroSlots) {
      const { data: fallbackRows } = await window.ClubeSupabase.cliente
        .from("agendamentos")
        .select("horario_agendamento, usuario_id, nome_cliente, telefone_cliente")
        .eq("data_agendamento", dataFormatada);

      (fallbackRows || []).forEach((item) => {
        const h = (item.horario_agendamento || "").trim();
        if (h) horariosOcupados.add(h);
      });
    } else {
      (slotsPublicos || []).forEach((item) => {
        const h = (item.horario_agendamento || "").trim();
        if (h) horariosOcupados.add(h);
      });
    }

    if (usuarioAtual) {
      let queryDetalhes = window.ClubeSupabase.cliente
        .from("agendamentos")
        .select("horario_agendamento, usuario_id, nome_cliente, telefone_cliente")
        .eq("data_agendamento", dataFormatada);

      if (!adminAtivo) {
        queryDetalhes = queryDetalhes.eq("usuario_id", usuarioAtual.id);
      }

      const { data: detalhesVisiveis, error: erroDetalhes } = await queryDetalhes;
      if (!erroDetalhes && Array.isArray(detalhesVisiveis)) {
        detalhesVisiveis.forEach((item) => {
          const h = (item.horario_agendamento || "").trim();
          if (!h) return;
          mapaVisivelPorHorario.set(h, {
            nome: (item.nome_cliente || "").trim(),
            telefone: (item.telefone_cliente || "").trim(),
            ehDono: item.usuario_id === usuarioAtual.id
          });
        });
      }
    }

    slotRows.forEach((row) => {
      const horario = row.querySelector(".slot-time")?.textContent.trim();
      const badge = row.querySelector(".badge");
      if (!horario || !badge) return;

      limparDetalhesClienteLinha(row);

      const jaPassou = isHorarioPassado(horario);
      const bloqueadoManualmente =
        bloqueioMesAtivo || bloqueioDiaAtivo || bloqueiosHorarioAtivos.has(horario);

      if (
        jaPassou ||
        horariosOcupados.has(horario) ||
        mapaVisivelPorHorario.has(horario) ||
        bloqueadoManualmente
      ) {
        marcarComoOcupado(badge);
        const btnConfirmar = row.querySelector(".btn-confirmar-horario");
        if (btnConfirmar) btnConfirmar.remove();

        const infoVisivel = mapaVisivelPorHorario.get(horario);
        if (infoVisivel && (infoVisivel.ehDono || adminAtivo)) {
          exibirDetalhesClienteLinha(
            row,
            infoVisivel.nome,
            adminAtivo ? infoVisivel.telefone : "",
            infoVisivel.ehDono
          );
        } else if (bloqueadoManualmente && adminAtivo) {
          exibirDetalhesClienteLinha(row, "Bloqueado pelo admin", "", false);
        } else if (jaPassou) {
          exibirDetalhesClienteLinha(row, "Horário encerrado", "", false);
        }

        atualizarBotaoAcaoAdmin(row, horario, true);
      } else {
        marcarComoDisponivel(badge);
        atualizarBotaoAcaoAdmin(row, horario, false);
      }
    });

    atualizarVisualSelecaoAdmin();
  }

  async function executarConfirmacao(row, horario, badge) {
    if (isHorarioPassado(horario)) {
      setFeedbackLinha(row, "Não é possível agendar uma data ou horário que já passou.");
      return;
    }

    const { servicoEscolhido, valorEscolhido } = obterCorteEscolhido();

    if (!servicoEscolhido) {
      setFeedbackLinha(row, "Escolha qual corte ou serviço você quer antes de confirmar.");
      seletorCorteDia?.focus();
      return;
    }

    if (window.ClubeFluxo && typeof window.ClubeFluxo.salvarRascunho === "function") {
      window.ClubeFluxo.salvarRascunho({
        servico: servicoEscolhido,
        valor: valorEscolhido,
        data: dataFormatada,
        horario,
        remarcandoId: remarcandoId || undefined
      });
    }

    const usuario =
      window.ClubeSupabase && typeof window.ClubeSupabase.obterUsuarioAtual === "function"
        ? await window.ClubeSupabase.obterUsuarioAtual()
        : null;

    if (!usuario) {
      window.location.href = "modais.html";
      return;
    }

    const perfil =
      window.ClubeSupabase && typeof window.ClubeSupabase.buscarPerfil === "function"
        ? await window.ClubeSupabase.buscarPerfil(usuario.id)
        : null;

    const usarDadosDoClienteRemarcado = Boolean(remarcandoId && adminAtivo);

    const nomeCliente = usarDadosDoClienteRemarcado && rascunhoAtual.remarcarClienteNome
      ? rascunhoAtual.remarcarClienteNome
      : (perfil?.nome_completo || usuario.user_metadata?.nome_completo || "").trim();

    const telefoneCliente = usarDadosDoClienteRemarcado && rascunhoAtual.remarcarClienteTelefone
      ? rascunhoAtual.remarcarClienteTelefone
      : (perfil?.telefone || usuario.user_metadata?.telefone || "").trim();

    const emailCliente = usarDadosDoClienteRemarcado && rascunhoAtual.remarcarClienteEmail
      ? rascunhoAtual.remarcarClienteEmail
      : (perfil?.email || usuario.email || "").trim();

    if (!nomeCliente || !telefoneCliente || !emailCliente) {
      setFeedbackLinha(row, "Complete seu nome e telefone na sua conta antes de agendar.");
      window.location.href = "modais.html";
      return;
    }

    const btnConfirmar = row.querySelector(".btn-confirmar-horario");
    if (btnConfirmar) {
      btnConfirmar.disabled = true;
      btnConfirmar.textContent = "Confirmando...";
    }

    try {
      const novoAgendamento = {
        nome_cliente: nomeCliente,
        telefone_cliente: telefoneCliente,
        email_cliente: emailCliente,
        nome_servico: servicoEscolhido,
        valor_servico: valorEscolhido,
        data_agendamento: dataFormatada,
        horario_agendamento: horario
      };

      if (remarcandoId && typeof window.ClubeSupabase.remarcarAgendamento === "function") {
        const idAntigo = /^\d+$/.test(remarcandoId) ? Number(remarcandoId) : remarcandoId;
        await window.ClubeSupabase.remarcarAgendamento({
          idAntigo,
          novoAgendamento
        });
      } else {
        await window.ClubeSupabase.criarAgendamento(novoAgendamento);
        if (remarcandoId && typeof window.ClubeSupabase.cancelarAgendamento === "function") {
          const idAntigo = /^\d+$/.test(remarcandoId) ? Number(remarcandoId) : remarcandoId;
          await window.ClubeSupabase.cancelarAgendamento(idAntigo);
        }
      }

      if (window.ClubeFluxo && typeof window.ClubeFluxo.limparRascunho === "function") {
        window.ClubeFluxo.limparRascunho();
      }

      marcarComoOcupado(badge);
      exibirDetalhesClienteLinha(row, nomeCliente, telefoneCliente, true);
      if (btnConfirmar) btnConfirmar.remove();
      atualizarResumo();
      window.location.href = "meus-agendamentos.html";
    } catch (err) {
      setFeedbackLinha(row, err.message || "Não foi possível confirmar o agendamento.");
      if (btnConfirmar) {
        btnConfirmar.disabled = false;
        btnConfirmar.textContent = remarcandoId ? "Confirmar remarcação" : "Confirmar agendamento";
      }
    }
  }

  if (btnAdminBloquear) {
    btnAdminBloquear.addEventListener("click", async () => {
      if (!adminAtivo) return;
      const escopo = adminEscopoSelect?.value || "horario";
      await aplicarBloqueioOuAbertura({ escopo, bloquear: true });
    });
  }

  if (btnAdminAbrir) {
    btnAdminAbrir.addEventListener("click", async () => {
      if (!adminAtivo) return;
      const escopo = adminEscopoSelect?.value || "horario";
      await aplicarBloqueioOuAbertura({ escopo, bloquear: false });
    });
  }

  slotRows.forEach((row) => {
    row.style.cursor = "pointer";

    row.addEventListener("click", async (event) => {
      if (
        event.target.closest(".btn-confirmar-horario") ||
        event.target.closest(".btn-slot-toggle")
      ) {
        return;
      }

      const horario = row.querySelector(".slot-time")?.textContent.trim();
      const badge = row.querySelector(".badge");
      const actions = row.querySelector(".slot-actions");
      if (!badge || !horario || !actions) return;

      if (adminAtivo) {
        if (adminEscopoSelect && adminEscopoSelect.value !== "horario") {
          adminEscopoSelect.value = "horario";
        }

        if (horariosSelecionadosAdmin.has(horario)) {
          horariosSelecionadosAdmin.delete(horario);
        } else {
          horariosSelecionadosAdmin.add(horario);
        }
        atualizarVisualSelecaoAdmin();
        setAdminStatus("");
        return;
      }

      if (isHorarioPassado(horario)) {
        setFeedbackLinha(row, "Este horário já passou e não pode ser agendado.");
        return;
      }

      const estaDisponivel = badge.classList.contains("available");
      if (!estaDisponivel) {
        setFeedbackLinha(row, "Este horário já está ocupado.");
        return;
      }

      removerBotoesConfirmarOutros(row);

      let btnConfirmar = row.querySelector(".btn-confirmar-horario");
      if (!btnConfirmar) {
        btnConfirmar = document.createElement("button");
        btnConfirmar.type = "button";
        btnConfirmar.className = "btn-confirmar-horario";
        btnConfirmar.textContent = remarcandoId ? "Confirmar remarcação" : "Confirmar agendamento";
        btnConfirmar.addEventListener("click", (e) => {
          e.stopPropagation();
          executarConfirmacao(row, horario, badge);
        });
        actions.appendChild(btnConfirmar);
      }
    });
  });

  await carregarHorariosDoDia();
  atualizarResumo();
});