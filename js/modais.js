document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("form-conta");
  const grupoCadastro = document.getElementById("grupo-cadastro");
  const inputNome = document.getElementById("conta-nome");
  const inputTelefone = document.getElementById("conta-telefone");
  const inputEmail = document.getElementById("conta-email");
  const inputSenha = document.getElementById("conta-senha");
  const btnEnviar = document.getElementById("btn-enviar-conta");
  const btnTrocarModo = document.getElementById("btn-trocar-modo");
  const btnVoltarAnterior = document.getElementById("btn-voltar-anterior");
  const btnSairCadastro = document.getElementById("btn-sair-cadastro");
  const tituloPainel = document.getElementById("titulo-painel-conta");
  const subtituloPainel = document.getElementById("subtitulo-painel-conta");
  const mensagemEl = document.getElementById("conta-mensagem");

  const sessaoAtivaBox = document.getElementById("sessao-ativa-box");
  const nomeLogadoEl = document.getElementById("nome-usuario-logado");
  const detalhesLogadoEl = document.getElementById("detalhes-usuario-logado");
  const statusAdminEl = document.getElementById("status-admin-conta");
  const btnDeslogar = document.getElementById("btn-deslogar");

  const PAGINA_INICIAL = "../index.html";
  let modoEntrar = false;

  function voltarPaginaAnterior() {
    const referrer = document.referrer || "";
    const mesmaOrigem = referrer.startsWith(window.location.origin) && referrer !== window.location.href;

    if (mesmaOrigem && window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = PAGINA_INICIAL;
    }
  }

  function setMensagem(texto, isSucesso = false) {
    if (!mensagemEl) return;
    mensagemEl.textContent = texto || "";
    mensagemEl.style.color = isSucesso ? "#2A5C3B" : "#9B4B39";
  }

  function atualizarModoFormulario() {
    if (!form) return;
    setMensagem("");

    if (modoEntrar) {
      if (tituloPainel) tituloPainel.textContent = "Entrar na conta";
      if (subtituloPainel) subtituloPainel.textContent = "Informe seu e-mail e senha para acessar.";
      if (grupoCadastro) grupoCadastro.style.display = "none";
      if (inputNome) inputNome.required = false;
      if (inputTelefone) inputTelefone.required = false;
      if (btnEnviar) btnEnviar.textContent = "Entrar";
      if (btnTrocarModo) btnTrocarModo.textContent = "Ainda não tenho conta — Criar conta";
    } else {
      if (tituloPainel) tituloPainel.textContent = "Criar conta";
      if (subtituloPainel) subtituloPainel.textContent = "Preencha nome, telefone e e-mail para criar sua conta e agendar seus horários.";
      if (grupoCadastro) grupoCadastro.style.display = "flex";
      if (inputNome) inputNome.required = true;
      if (inputTelefone) inputTelefone.required = true;
      if (btnEnviar) btnEnviar.textContent = "Criar conta";
      if (btnTrocarModo) btnTrocarModo.textContent = "Já tenho conta — Entrar";
    }
  }

  async function verificarSessaoAtual() {
    if (!window.ClubeSupabase) {
      atualizarModoFormulario();
      return;
    }

    const usuario = await window.ClubeSupabase.obterUsuarioAtual();
    if (!usuario) {
      if (sessaoAtivaBox) sessaoAtivaBox.style.display = "none";
      if (form) form.style.display = "flex";
      if (window.ClubeAuth && typeof window.ClubeAuth.setRole === "function") {
        window.ClubeAuth.setRole("guest");
      }
      atualizarModoFormulario();
      return;
    }

    const perfil = await window.ClubeSupabase.buscarPerfil(usuario.id);
    const eAdmin = Boolean(perfil && perfil.eh_administrador === true);

    if (window.ClubeAuth && typeof window.ClubeAuth.setRole === "function") {
      window.ClubeAuth.setRole(eAdmin ? "admin" : "guest");
    }

    if (form) form.style.display = "none";
    if (sessaoAtivaBox) sessaoAtivaBox.style.display = "block";
    if (tituloPainel) tituloPainel.textContent = "Sua conta";
    if (subtituloPainel) subtituloPainel.textContent = "Você está conectado. Pode deslogar quando quiser.";

    if (nomeLogadoEl) {
      nomeLogadoEl.textContent = perfil?.nome_completo || usuario.user_metadata?.nome_completo || "Cliente";
    }
    if (detalhesLogadoEl) {
      const tel = perfil?.telefone || usuario.user_metadata?.telefone || "Sem telefone";
      const mail = perfil?.email || usuario.email || "";
      detalhesLogadoEl.textContent = `${tel} · ${mail}`;
    }
    if (statusAdminEl) {
      statusAdminEl.textContent = eAdmin ? "Administrador" : "Cliente";
    }
  }

  if (btnVoltarAnterior) {
    btnVoltarAnterior.addEventListener("click", voltarPaginaAnterior);
  }

  if (btnSairCadastro) {
    btnSairCadastro.addEventListener("click", voltarPaginaAnterior);
  }

  if (btnTrocarModo) {
    btnTrocarModo.addEventListener("click", () => {
      modoEntrar = !modoEntrar;
      atualizarModoFormulario();
    });
  }

  if (btnDeslogar) {
    btnDeslogar.addEventListener("click", async () => {
      try {
        btnDeslogar.disabled = true;
        if (window.ClubeSupabase && typeof window.ClubeSupabase.sairConta === "function") {
          await window.ClubeSupabase.sairConta();
        } else if (window.ClubeAuth && typeof window.ClubeAuth.logout === "function") {
          window.ClubeAuth.logout();
        }
        await verificarSessaoAtual();
        setMensagem("Você saiu da conta.", true);
      } catch (err) {
        setMensagem(err.message || "Erro ao deslogar.");
      } finally {
        btnDeslogar.disabled = false;
      }
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      setMensagem("");

      const nome = inputNome?.value.trim() || "";
      const telefone = inputTelefone?.value.trim() || "";
      const email = inputEmail?.value.trim() || "";
      const senha = inputSenha?.value || "";

      if (!email || !senha) {
        setMensagem("Preencha e-mail e senha.");
        return;
      }

      if (!modoEntrar && (!nome || !telefone)) {
        setMensagem("Informe nome, telefone e e-mail para criar a conta.");
        return;
      }

      if (!window.ClubeSupabase) {
        setMensagem("Supabase não configurado.");
        return;
      }

      try {
        btnEnviar.disabled = true;

        let resultadoAuth;
        if (modoEntrar) {
          resultadoAuth = await window.ClubeSupabase.entrarConta({ email, senha });
        } else {
          resultadoAuth = await window.ClubeSupabase.cadastrarConta({
            nome,
            telefone,
            email,
            senha
          });
        }

        const usuario = resultadoAuth?.user || (await window.ClubeSupabase.obterUsuarioAtual());

        if (!usuario && !modoEntrar) {
          setMensagem("Conta criada! Verifique seu e-mail para confirmar a conta e depois faça login.", true);
          return;
        }

        if (usuario) {
          const perfilExistente = await window.ClubeSupabase.buscarPerfil(usuario.id);
          const nomeFinal = nome || perfilExistente?.nome_completo || usuario.user_metadata?.nome_completo || "";
          const telefoneFinal = telefone || perfilExistente?.telefone || usuario.user_metadata?.telefone || "";
          const emailFinal = perfilExistente?.email || usuario.email || email;

          if (nomeFinal && telefoneFinal && emailFinal) {
            await window.ClubeSupabase.salvarPerfil({
              nome: nomeFinal,
              telefone: telefoneFinal,
              email: emailFinal
            });
          }

          const eAdmin = await window.ClubeSupabase.verificarAdministrador();
          if (window.ClubeAuth && typeof window.ClubeAuth.setRole === "function") {
            window.ClubeAuth.setRole(eAdmin ? "admin" : "guest");
          }

          const rascunho = window.ClubeFluxo ? window.ClubeFluxo.getRascunho() : {};
          if (rascunho.servico && rascunho.data && rascunho.horario) {
            if (!nomeFinal || !telefoneFinal || !emailFinal) {
              setMensagem("Complete seu nome e telefone antes de concluir o agendamento.");
              if (grupoCadastro) grupoCadastro.style.display = "flex";
              if (inputNome) {
                inputNome.required = true;
                inputNome.value = nomeFinal;
              }
              if (inputTelefone) {
                inputTelefone.required = true;
                inputTelefone.value = telefoneFinal;
              }
              return;
            }

            await window.ClubeSupabase.criarAgendamento({
              nome_cliente: nomeFinal,
              telefone_cliente: telefoneFinal,
              email_cliente: emailFinal,
              nome_servico: rascunho.servico,
              valor_servico: rascunho.valor || "R$ 30,00",
              data_agendamento: rascunho.data,
              horario_agendamento: rascunho.horario
            });

            if (window.ClubeFluxo && typeof window.ClubeFluxo.limparRascunho === "function") {
              window.ClubeFluxo.limparRascunho();
            }
          }

          // Após logar ou criar conta com sessão ativa, vai direto para a página inicial
          window.location.href = PAGINA_INICIAL;
          return;
        }

        window.location.href = PAGINA_INICIAL;
      } catch (err) {
        setMensagem(err.message || "Não foi possível concluir.");
      } finally {
        btnEnviar.disabled = false;
      }
    });
  }

  await verificarSessaoAtual();
});