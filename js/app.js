/* Ponto de entrada: inicializa módulos, autenticação, abas e topbar.
   Exposto em Portaria.app */

import { store } from "./store.js";

Portaria.app = (function () {
  const ui = Portaria.ui;

  const views = {};
  let currentTab = "dashboard";

  // ------------------------------------------------------------------ init

  function init() {
    Portaria.residents.init();
    Portaria.vehicles.init();
    Portaria.visitors.init();
    Portaria.visits.init();
    Portaria.packages.init();
    Portaria.dashboard.init();

    document.querySelectorAll(".view").forEach((view) => {
      views[view.dataset.view] = view;
    });
    document.getElementById("tabs").addEventListener("click", (event) => {
      const tab = event.target.closest(".tab");
      if (tab) openTab(tab.dataset.tab);
    });

    ui.bindModalDismiss();
    startClock();

    store.subscribe(() => {
      renderActive();
      if (currentTab !== "dashboard") Portaria.dashboard.render();
    });

    store.setErrorHandler(onStoreError);

    // Enquanto não houver login, o app fica bloqueado pela tela de acesso.
    Portaria.auth.onChange((user) => {
      if (user) store.start();
      else store.stop();

      openTab("dashboard", { silent: true });
    });
    Portaria.auth.init();

    openTab("dashboard", { silent: true });
  }

  function onStoreError(error) {
    const messages = {
      "permission-denied": "Sem permissão para acessar os dados. Faça login novamente.",
      unavailable: "Sem conexão com o servidor. Os dados serão sincronizados depois.",
    };
    ui.toast(messages[error.code] || "Erro ao acessar os dados.", "error");
  }

  // ------------------------------------------------------------------ navegação

  function openTab(name, options = {}) {
    if (!views[name]) name = "dashboard";
    currentTab = name;

    document.querySelectorAll(".tab").forEach((tab) => {
      tab.classList.toggle("is-active", tab.dataset.tab === name);
    });
    Object.entries(views).forEach(([key, view]) => {
      view.hidden = key !== name;
    });

    if (name === "visitors") {
      Portaria.visitors.showSubview(options.visitorView || "profiles");
    }

    renderActive();

    if (options.residentId) Portaria.vehicles.focusResident(options.residentId);
    if (options.search) {
      const input = views[name] ? views[name].querySelector("input") : null;
      if (input) {
        input.value = options.search;
        input.dispatchEvent(new Event("input"));
      }
    }

    window.scrollTo({ top: 0, behavior: options.silent ? "auto" : "smooth" });
  }

  function renderActive() {
    if (currentTab === "dashboard") Portaria.dashboard.render();
    else if (currentTab === "residents") Portaria.residents.render();
    else if (currentTab === "vehicles") Portaria.vehicles.render();
    else if (currentTab === "visitors") {
      Portaria.visitors.render();
      Portaria.visits.render();
    } else if (currentTab === "packages") Portaria.packages.render();
  }

  // ------------------------------------------------------------------ relógio

  function startClock() {
    const clock = document.getElementById("clock");
    const formatter = new Intl.DateTimeFormat("pt-BR", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

    function tick() {
      clock.textContent = formatter.format(new Date());
    }

    tick();
    setInterval(tick, 15000);
  }

  return { init, openTab };
})();

// Os módulos são carregados com `type="module"` (adiados), então o DOM já está pronto
// na maioria dos casos — mas garantimos os dois cenários.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", Portaria.app.init);
} else {
  Portaria.app.init();
}
