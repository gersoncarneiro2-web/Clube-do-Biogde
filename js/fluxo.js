(function () {
  const RASCUNHO_KEY = "clube_bigode_rascunho";
  const AGENDAMENTOS_KEY = "clube_bigode_agendamentos";

  function getRascunho() {
    try {
      return JSON.parse(localStorage.getItem(RASCUNHO_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function salvarRascunho(dados) {
    const atual = getRascunho();
    const atualizado = { ...atual, ...dados };
    localStorage.setItem(RASCUNHO_KEY, JSON.stringify(atualizado));
    return atualizado;
  }

  function limparRascunho() {
    localStorage.removeItem(RASCUNHO_KEY);
  }

  function limparRemarcacaoRascunho() {
    const atual = getRascunho();
    const {
      remarcandoId,
      remarcarClienteNome,
      remarcarClienteTelefone,
      remarcarClienteEmail,
      ...resto
    } = atual;
    localStorage.setItem(RASCUNHO_KEY, JSON.stringify(resto));
    return resto;
  }

  function getAgendamentos() {
    try {
      return JSON.parse(localStorage.getItem(AGENDAMENTOS_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function salvarAgendamentoLocal(item) {
    const lista = getAgendamentos();
    lista.push(item);
    localStorage.setItem(AGENDAMENTOS_KEY, JSON.stringify(lista));
  }

  async function confirmarAgendamento(dadosExtras = {}) {
    const final = salvarRascunho(dadosExtras);
    if (!final.servico || !final.data || !final.horario) {
      return null;
    }

    const novoItem = {
      id: Date.now(),
      client_name: (final.client_name || "").trim(),
      client_phone: (final.client_phone || "").trim(),
      client_email: (final.client_email || "").trim(),
      servico: final.servico,
      valor: final.valor || "R$ 30,00",
      duracao: final.duracao || "45 min",
      data: final.data,
      horario: final.horario,
      status: "Confirmado"
    };

    if (window.ClubeSupabase && typeof window.ClubeSupabase.criarAgendamentoSupabase === "function") {
      const criado = await window.ClubeSupabase.criarAgendamentoSupabase(novoItem);
      limparRascunho();
      return criado;
    }

    salvarAgendamentoLocal(novoItem);
    limparRascunho();
    return novoItem;
  }

  window.ClubeFluxo = {
    getRascunho,
    salvarRascunho,
    limparRascunho,
    limparRemarcacaoRascunho,
    getAgendamentos,
    confirmarAgendamento
  };
})();