document.addEventListener("DOMContentLoaded", () => {
  const btnDias = document.getElementById("btn-dias");
  const monthCards = document.querySelectorAll(".month-card");
  const btnGerenciar = document.getElementById("btn-gerenciar");

  // Alterna para a visão mensal de dias
  if (btnDias) {
    btnDias.addEventListener("click", () => {
      window.location.href = "agenda-mensal.html";
    });
  }

  // Ao clicar em qualquer mês, abre agenda-mensal.html levando o mês escolhido
  monthCards.forEach((card) => {
    card.addEventListener("click", () => {
      const mes = card.dataset.mes;
      window.location.href = `agenda-mensal.html?mes=${encodeURIComponent(mes)}`;
    });
  });

  // Botão inferior de gerenciar disponibilidade
  if (btnGerenciar) {
    btnGerenciar.addEventListener("click", () => {
      window.location.href = "modais.html";
    });
  }
});