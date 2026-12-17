document.addEventListener("DOMContentLoaded", async () => {
  const tbody = document.getElementById("tbody-agendamentos");
  const theadRow = document.querySelector(".appointments-table thead tr");
  const btnSair = document.getElementById("btn-sair");
  const badgeTipoDados = document.getElementById("badge-tipo-dados");

  if (window.ClubeFluxo && typeof window.ClubeFluxo.limparRemarcacaoRascunho === "function") {
    window.ClubeFluxo.limparRemarcacaoRascunho();
  }

  function configurarCabecalhoTabela(adminAtivo) {
    if (!theadRow) return;
    if (adminAtivo) {
      theadRow.innerHTML = `
        <th>Cliente</th>
        <th>Telefone</th>
        <th>E-mail</th>
        <th>Nome do corte</th>
        <th>Data</th>
        <th>Horário</th>
        <th>Valor</th>
        <th class="col-actions">Ações</th>
      `;
    } else {
      theadRow.innerHTML = `
        <th>Nome do corte</th>
        <th>Data</th>
        <th>Horário</th>
        <th>Valor</th>
        <th class="col-actions">Ações</th>
      `;
    }
  }

  function criarLinha(item, adminAtivo) {
    const tr = document.createElement("tr");
    tr.dataset.id = item.id !== undefined && item.id !== null ? String(item.id) : "";

    const servico = item.nome_servico || "Corte de cabelo";
    const data = item.data_agendamento || "";
    const horario = item.horario_agendamento || "";
    const valor = item.valor_servico || "R$ 30,00";

    if (adminAtivo) {
      const cliente = item.nome_cliente || "—";
      const telefone = item.telefone_cliente || "—";
      const email = item.email_cliente || "—";

      tr.innerHTML = `
        <td>${cliente}</td>
        <td>${telefone}</td>
        <td>${email}</td>
        <td class="service-name">${servico}</td>
        <td>${data}</td>
        <td>${horario}</td>
        <td>${valor}</td>
        <td class="col-actions">
          <button type="button" class="btn-reschedule">Remarcar</button>
          <button type="button" class="btn-cancel-text">Cancelar</button>
        </td>
      `;
    } else {
      tr.innerHTML = `
        <td class="service-name">${servico}</td>
        <td>${data}</td>
        <td>${horario}</td>
        <td>${valor}</td>
        <td class="col-actions">
          <button type="button" class="btn-reschedule">Remarcar</button>
          <button type="button" class="btn-cancel-text">Cancelar</button>
        </td>
      `;
    }

    return tr;
  }

  async function cancelarNoBanco(id) {
    if (!window.ClubeSupabase || typeof window.ClubeSupabase.cancelarAgendamento !== "function") {
      throw new Error("Função cancelarAgendamento não encontrada no supabase-client.js.");
    }

    const idNormalizado = /^\d+$/.test(String(id).trim()) ? Number(String(id).trim()) : String(id).trim();
    await window.ClubeSupabase.cancelarAgendamento(idNormalizado);
  }

  async function carregarLista() {
    if (!tbody) return;

    if (!window.ClubeSupabase) {
      configurarCabecalhoTabela(false);
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:18px;">Supabase não configurado.</td></tr>`;
      return;
    }

    const usuario = await window.ClubeSupabase.obterUsuarioAtual();
    if (!usuario) {
      configurarCabecalhoTabela(false);
      if (badgeTipoDados) {
        badgeTipoDados.textContent = "Conta necessária";
      }
      tbody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align:center; padding:18px;">
            Crie uma conta ou entre para ver seus agendamentos. <a href="./modais.html">Ir para conta</a>
          </td>
        </tr>
      `;
      return;
    }

    let adminAtivo = false;
    try {
      adminAtivo = await window.ClubeSupabase.verificarAdministrador();
    } catch (err) {
      console.error("Erro ao verificar administrador:", err);
    }

    configurarCabecalhoTabela(adminAtivo);

    const registros = adminAtivo
      ? await window.ClubeSupabase.listarTodosAgendamentosAdmin()
      : await window.ClubeSupabase.listarAgendamentosUsuario();

    tbody.innerHTML = "";

    if (!registros || registros.length === 0) {
      if (badgeTipoDados) {
        badgeTipoDados.textContent = adminAtivo ? "Visão do administrador" : "Sem agendamentos";
      }
      tbody.innerHTML = `
        <tr>
          <td colspan="${adminAtivo ? 8 : 5}" style="text-align:center; padding:18px;">
            Nenhum agendamento encontrado.
          </td>
        </tr>
      `;
      return;
    }

    if (badgeTipoDados) {
      badgeTipoDados.textContent = adminAtivo ? "Dados completos (Admin)" : "Meus agendamentos";
    }

    registros.forEach((item) => {
      tbody.appendChild(criarLinha(item, adminAtivo));
    });
  }

  if (tbody) {
    tbody.addEventListener("click", async (event) => {
      const btnCancelar = event.target.closest(".btn-cancel-text");
      const btnRemarcar = event.target.closest(".btn-reschedule");
      if (!btnCancelar && !btnRemarcar) return;

      const tr = event.target.closest("tr");
      if (!tr) return;

      const id = (tr.dataset.id || "").trim();
      if (!id) {
        alert("Este item é de exemplo e não possui ID no banco.");
        return;
      }

      const servico = tr.querySelector(".service-name")?.textContent.trim() || "Serviço";
      const colunas = Array.from(tr.children).map((td) => td.textContent.trim());
      const adminTabela = colunas.length >= 8;
      const data = adminTabela ? colunas[4] : colunas[1];
      const horario = adminTabela ? colunas[5] : colunas[2];
      const valor = adminTabela ? colunas[6] : colunas[3];

      if (btnCancelar) {
        const confirmar = confirm(`Deseja cancelar o agendamento de "${servico}" (${data} às ${horario})?`);
        if (!confirmar) return;

        btnCancelar.disabled = true;
        btnCancelar.textContent = "Cancelando...";

        try {
          await cancelarNoBanco(id);
          await carregarLista();
        } catch (err) {
          console.error("Erro ao cancelar:", err);
          alert(err.message || "Erro ao cancelar agendamento no banco.");
          btnCancelar.disabled = false;
          btnCancelar.textContent = "Cancelar";
        }
        return;
      }

      if (btnRemarcar) {
        const dadosRascunho = {
          servico,
          valor,
          remarcandoId: id
        };

        if (adminTabela) {
          dadosRascunho.remarcarClienteNome = colunas[0] !== "—" ? colunas[0] : "";
          dadosRascunho.remarcarClienteTelefone = colunas[1] !== "—" ? colunas[1] : "";
          dadosRascunho.remarcarClienteEmail = colunas[2] !== "—" ? colunas[2] : "";
        }

        if (window.ClubeFluxo && typeof window.ClubeFluxo.salvarRascunho === "function") {
          window.ClubeFluxo.salvarRascunho(dadosRascunho);
        }

        const query = new URLSearchParams({
          servico,
          valor,
          remarcarId: id
        });

        window.location.assign(`./agenda-mensal.html?${query.toString()}`);
      }
    });
  }

  if (btnSair) {
    btnSair.addEventListener("click", async (event) => {
      event.preventDefault();
      try {
        if (window.ClubeSupabase && typeof window.ClubeSupabase.sairConta === "function") {
          await window.ClubeSupabase.sairConta();
        } else if (window.ClubeAuth && typeof window.ClubeAuth.logout === "function") {
          window.ClubeAuth.logout();
        }
      } catch (err) {
        console.error(err);
      }
      window.location.assign("../index.html");
    });
  }

  await carregarLista();
});