document.addEventListener("DOMContentLoaded", async () => {
  const rascunho = window.ClubeFluxo ? window.ClubeFluxo.getRascunho() : {};

  const elServico = document.getElementById("rascunho-servico");
  const elValor = document.getElementById("rascunho-valor");
  const elDataHora = document.getElementById("rascunho-data-hora");
  const form = document.getElementById("form-conta-agendamento");
  const inputNome = document.getElementById("input-nome");
  const inputTelefone = document.getElementById("input-telefone");
  const inputEmail = document.getElementById("input-email");
  const inputSenha = document.getElementById("input-senha");
  const btnAlternar = document.getElementById("btn-alternar-modo");
  const btnSubmit = document.getElementById("btn-submit-conta");
  const tituloForm = document.getElementById("titulo-form-conta");
  const msgErro = document.getElementById("msg-erro-conta");

  let modoLogin = false;

  if (elServico) elServico.textContent = rascunho.servico || "Corte de cabelo";
  if (elValor) elValor.textContent = rascunho.valor || "R$ 30,00";
  if (elDataHora) {
    elDataHora.textContent = `${rascunho.data || "15 dez. 2026"} · ${rascunho.horario || "09:00"}`;
  }

  if (window.ClubeSupabase) {
    const user = await window.ClubeSupabase.getCurrentUser();
    if (user) {
      const perfil = await window.ClubeSupabase.buscarPerfil(user.id);
      if (inputEmail) inputEmail.value = user.email || "";
      if (perfil) {
        if (inputNome) inputNome.value = perfil.full_name || "";
        if (inputTelefone) inputTelefone.value = perfil.phone || "";
      }
      if (tituloForm) tituloForm.textContent = "Confirme seus dados para agendar";
      if (btnSubmit) btnSubmit.textContent = "Confirmar agendamento";
      if (btnAlternar) btnAlternar.style.display = "none";
    }
  }

  if (btnAlternar) {
    btnAlternar.addEventListener("click", () => {
      modoLogin = !modoLogin;
      if (modoLogin) {
        if (tituloForm) tituloForm.textContent = "Entrar na sua conta";
        if (inputNome) {
          inputNome.required = false;
          inputNome.parentElement.style.display = "none";
        }
        if (inputTelefone) {
          inputTelefone.required = false;
          inputTelefone.parentElement.style.display = "none";
        }
        if (btnSubmit) btnSubmit.textContent = "Entrar e agendar";
        btnAlternar.textContent = "Criar nova conta";
      } else {
        if (tituloForm) tituloForm.textContent = "Crie sua conta para agendar";
        if (inputNome) {
          inputNome.required = true;
          inputNome.parentElement.style.display = "flex";
        }
        if (inputTelefone) {
          inputTelefone.required = true;
          inputTelefone.parentElement.style.display = "flex";
        }
        if (btnSubmit) btnSubmit.textContent = "Criar conta e agendar";
        btnAlternar.textContent = "Já tenho conta";
      }
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (msgErro) msgErro.textContent = "";

      const nome = inputNome?.value.trim() || "";
      const telefone = inputTelefone?.value.trim() || "";
      const email = inputEmail?.value.trim() || "";
      const senha = inputSenha?.value || "";

      if (!email || !senha) {
        if (msgErro) msgErro.textContent = "Preencha e-mail e senha.";
        return;
      }

      if (!modoLogin && (!nome || !telefone)) {
        if (msgErro) msgErro.textContent = "Informe nome, telefone e e-mail.";
        return;
      }

      try {
        btnSubmit.disabled = true;

        let user = await window.ClubeSupabase.getCurrentUser();
        if (!user) {
          if (modoLogin) {
            const authData = await window.ClubeSupabase.entrarConta({ email, password: senha });
            user = authData.user;
          } else {
            const authData = await window.ClubeSupabase.cadastrarConta({
              name: nome,
              phone: telefone,
              email,
              password: senha
            });
            user = authData.user;
          }
        }

        const nomeFinal = nome || user?.user_metadata?.full_name || "Cliente";
        const telefoneFinal = telefone || user?.user_metadata?.phone || "";

        await window.ClubeSupabase.salvarPerfil({
          name: nomeFinal,
          phone: telefoneFinal,
          email
        });

        if (rascunho.servico && rascunho.data && rascunho.horario) {
          await window.ClubeSupabase.criarAgendamentoSupabase({
            client_name: nomeFinal,
            client_phone: telefoneFinal,
            client_email: email,
            servico: rascunho.servico,
            valor: rascunho.valor || "R$ 30,00",
            data: rascunho.data,
            horario: rascunho.horario
          });

          if (window.ClubeFluxo) {
            window.ClubeFluxo.limparRascunho();
          }
        }

        window.location.href = "meus-agendamentos.html";
      } catch (err) {
        if (msgErro) {
          msgErro.textContent = err.message || "Erro ao processar conta/agendamento.";
        }
      } finally {
        btnSubmit.disabled = false;
      }
    });
  }
});