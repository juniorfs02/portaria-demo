/* Autenticação — versão DEMO.
   Não há login de verdade: o botão "Entrar na demo" libera o app e a sessão
   fica guardada só nesta aba (sessionStorage).
   Também adiciona o botão "Restaurar dados" na barra do topo.
   Exposto em Portaria.auth */

import { store } from "./store.js";

window.Portaria = window.Portaria || {};

Portaria.auth = (function () {
  const SESSION_KEY = "portaria-demo:session";
  const DEMO_USER = { uid: "demo", email: "porteiro@demo", isDemo: true };

  const els = {};
  let currentUser = null;
  const listeners = new Set();

  function init() {
    els.gate = document.getElementById("auth-gate");
    els.form = document.getElementById("auth-form");
    els.signout = document.getElementById("btn-signout");
    els.reset = document.getElementById("btn-demo-reset");

    els.form.addEventListener("submit", onSubmit);
    els.signout.addEventListener("click", onSignOut);
    if (els.reset) els.reset.addEventListener("click", onReset);

    const remembered = sessionStorage.getItem(SESSION_KEY) === "1";
    applyUser(remembered ? DEMO_USER : null);
  }

  function applyUser(user) {
    currentUser = user;
    document.body.classList.remove("is-checking");
    document.body.classList.toggle("is-locked", !user);
    els.gate.hidden = Boolean(user);
    els.signout.hidden = !user;
    if (els.reset) els.reset.hidden = !user;

    listeners.forEach((listener) => {
      try {
        listener(user);
      } catch (error) {
        console.error("Erro em listener de auth:", error);
      }
    });
  }

  function onSubmit(event) {
    event.preventDefault();
    sessionStorage.setItem(SESSION_KEY, "1");
    applyUser(DEMO_USER);
  }

  function onSignOut() {
    sessionStorage.removeItem(SESSION_KEY);
    applyUser(null);
  }

  async function onReset() {
    const confirmed = await Portaria.ui.confirmDialog(
      "Apagar o que você mudou e voltar aos dados fictícios originais?",
      { title: "Restaurar dados", confirmLabel: "Restaurar" },
    );
    if (!confirmed) return;
    store.reset();
    Portaria.ui.toast("Dados da demo restaurados.", "success");
  }

  function getUser() {
    return currentUser;
  }

  function onChange(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return { init, getUser, onChange };
})();

window.Portaria.auth = Portaria.auth;
