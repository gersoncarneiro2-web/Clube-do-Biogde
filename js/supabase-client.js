(function () {
  const SUPABASE_URL = "https://dqzuoxrhrdijgkmkwtlp.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_7AxeUp9wCsvaC50jvniRkQ_ANWGhJ7Q";

  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    console.warn("SDK do Supabase não carregado.");
    return;
  }

  const supabaseCliente = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  async function obterSessao() {
    const { data, error } = await supabaseCliente.auth.getSession();
    if (error) {
      console.error("Erro ao obter sessão:", error);
      return null;
    }
    return data.session;
  }

  async function obterUsuarioAtual() {
    const sessao = await obterSessao();
    return sessao ? sessao.user : null;
  }

  async function buscarPerfil(usuarioId) {
    if (!usuarioId) return null;

    const { data, error } = await supabaseCliente
      .from("perfis")
      .select("*")
      .eq("id", usuarioId)
      .maybeSingle();

    if (error) {
      console.error("Erro ao buscar perfil:", error);
      return null;
    }
    return data;
  }

  async function salvarPerfil({ nome, telefone, email }) {
    const usuario = await obterUsuarioAtual();
    if (!usuario) {
      throw new Error("É necessário estar autenticado para salvar o perfil.");
    }

    const nomeLimpo = (nome || "").trim();
    const telefoneLimpo = (telefone || "").trim();
    const emailLimpo = (email || usuario.email || "").trim();

    if (!nomeLimpo || !telefoneLimpo || !emailLimpo) {
      throw new Error("Informe nome, telefone e e-mail para salvar o perfil.");
    }

    const { data, error } = await supabaseCliente
      .from("perfis")
      .upsert({
        id: usuario.id,
        nome_completo: nomeLimpo,
        telefone: telefoneLimpo,
        email: emailLimpo
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async function cadastrarConta({ nome, telefone, email, senha }) {
    const nomeLimpo = (nome || "").trim();
    const telefoneLimpo = (telefone || "").trim();
    const emailLimpo = (email || "").trim();

    if (!nomeLimpo || !telefoneLimpo || !emailLimpo || !senha) {
      throw new Error("Preencha nome, telefone, e-mail e senha para criar a conta.");
    }

    const { data, error } = await supabaseCliente.auth.signUp({
      email: emailLimpo,
      password: senha,
      options: {
        data: {
          nome_completo: nomeLimpo,
          telefone: telefoneLimpo
        }
      }
    });

    if (error) throw error;

    if (data.user) {
      const { error: erroPerfil } = await supabaseCliente.from("perfis").upsert({
        id: data.user.id,
        nome_completo: nomeLimpo,
        telefone: telefoneLimpo,
        email: emailLimpo,
        eh_administrador: false
      });

      if (erroPerfil) {
        console.error("Erro ao salvar perfil inicial:", erroPerfil);
      }
    }

    return data;
  }

  async function entrarConta({ email, senha }) {
    const { data, error } = await supabaseCliente.auth.signInWithPassword({
      email: (email || "").trim(),
      password: senha
    });
    if (error) throw error;
    return data;
  }

  async function sairConta() {
    const { error } = await supabaseCliente.auth.signOut();
    if (error) throw error;

    if (window.ClubeAuth && typeof window.ClubeAuth.logout === "function") {
      window.ClubeAuth.logout({ skipSupabase: true });
    }
    if (window.ClubeFluxo && typeof window.ClubeFluxo.limparRascunho === "function") {
      window.ClubeFluxo.limparRascunho();
    }
  }

  async function verificarAdministrador() {
    const usuario = await obterUsuarioAtual();
    if (!usuario) {
      if (window.ClubeAuth && typeof window.ClubeAuth.setRole === "function") {
        window.ClubeAuth.setRole("guest");
      }
      return false;
    }

    const perfil = await buscarPerfil(usuario.id);
    const eAdmin = Boolean(perfil && perfil.eh_administrador === true);

    if (window.ClubeAuth && typeof window.ClubeAuth.setRole === "function") {
      window.ClubeAuth.setRole(eAdmin ? "admin" : "guest");
    }

    return eAdmin;
  }

  async function criarAgendamento(agendamento) {
    const usuario = await obterUsuarioAtual();
    if (!usuario) {
      throw new Error("É necessário criar uma conta ou entrar para agendar.");
    }

    const nomeCliente = (agendamento.nome_cliente || agendamento.client_name || "").trim();
    const telefoneCliente = (agendamento.telefone_cliente || agendamento.client_phone || "").trim();
    const emailCliente = (agendamento.email_cliente || agendamento.client_email || usuario.email || "").trim();

    if (!nomeCliente || !telefoneCliente || !emailCliente) {
      throw new Error("Informe nome, telefone e e-mail para vincular o agendamento.");
    }

    const payload = {
      usuario_id: usuario.id,
      nome_cliente: nomeCliente,
      telefone_cliente: telefoneCliente,
      email_cliente: emailCliente,
      nome_servico: agendamento.nome_servico || agendamento.servico,
      valor_servico: agendamento.valor_servico || agendamento.valor,
      data_agendamento: agendamento.data_agendamento || agendamento.data,
      horario_agendamento: agendamento.horario_agendamento || agendamento.horario,
      status: "Confirmado"
    };

    const { data, error } = await supabaseCliente
      .from("agendamentos")
      .insert(payload)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async function remarcarAgendamento({ idAntigo, novoAgendamento }) {
    if (!idAntigo) {
      throw new Error("ID do agendamento original não informado para remarcação.");
    }

    const criado = await criarAgendamento(novoAgendamento);

    try {
      await cancelarAgendamento(idAntigo);
    } catch (erroCancelamento) {
      console.error("Novo horário criado, mas falhou ao remover o agendamento anterior:", erroCancelamento);
      throw new Error(
        "O novo horário foi reservado, mas não foi possível remover o agendamento anterior automaticamente. Verifique em Meus Agendamentos."
      );
    }

    return criado;
  }

  // Cliente comum vê apenas os próprios agendamentos (sem expor lista geral)
  async function listarAgendamentosUsuario() {
    const usuario = await obterUsuarioAtual();
    if (!usuario) return [];

    const { data, error } = await supabaseCliente
      .from("agendamentos")
      .select("id, usuario_id, nome_servico, valor_servico, data_agendamento, horario_agendamento, status, criado_em")
      .eq("usuario_id", usuario.id)
      .order("criado_em", { ascending: false });

    if (error) {
      console.error("Erro ao listar agendamentos do usuário:", error);
      return [];
    }
    return data || [];
  }

  // Dados completos (incluindo nome, telefone e e-mail): SOMENTE para administrador
  async function listarTodosAgendamentosAdmin() {
    const autorizado = await verificarAdministrador();
    if (!autorizado) {
      console.warn("Acesso negado: dados completos de agendamento são exclusivos do administrador.");
      return [];
    }

    const { data, error } = await supabaseCliente
      .from("agendamentos")
      .select("*")
      .order("criado_em", { ascending: false });

    if (error) {
      console.error("Erro ao listar agendamentos para administrador:", error);
      return [];
    }
    return data || [];
  }

  async function cancelarAgendamento(id) {
    const usuario = await obterUsuarioAtual();
    if (!usuario) {
      throw new Error("Usuário não autenticado.");
    }

    const { error } = await supabaseCliente
      .from("agendamentos")
      .delete()
      .eq("id", id);

    if (error) throw error;
  }

  window.ClubeSupabase = {
    cliente: supabaseCliente,
    obterSessao,
    obterUsuarioAtual,
    buscarPerfil,
    salvarPerfil,
    cadastrarConta,
    entrarConta,
    sairConta,
    verificarAdministrador,
    criarAgendamento,
    remarcarAgendamento,
    listarAgendamentosUsuario,
    listarTodosAgendamentosAdmin,
    cancelarAgendamento
  };
})();