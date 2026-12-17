(function () {
  const ROLE_KEY = "clube_bigode_role";

  function getRole() {
    return localStorage.getItem(ROLE_KEY) || "guest"; // "guest" | "admin"
  }

  function isAdmin() {
    return getRole() === "admin";
  }

  function setRole(role) {
    localStorage.setItem(ROLE_KEY, role);
    applyPermissions();
  }

  function logout() {
    localStorage.setItem(ROLE_KEY, "guest");
    applyPermissions();
  }

  function applyPermissions() {
    const admin = isAdmin();

    document.querySelectorAll(".admin-only").forEach((el) => {
      el.style.display = admin ? "" : "none";
    });

    document.body.dataset.role = getRole();

    const authBtn = document.getElementById("btn-auth-toggle");
    if (authBtn) {
      authBtn.textContent = admin ? "Sair (Admin)" : "Entrar";
    }
  }

  window.ClubeAuth = {
    getRole,
    isAdmin,
    setRole,
    logout,
    applyPermissions
  };

  document.addEventListener("DOMContentLoaded", applyPermissions);
})();