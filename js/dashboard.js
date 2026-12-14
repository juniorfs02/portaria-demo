/* Painel operacional: indicadores, ações rápidas, busca e listas resumidas.
   Exposto em Portaria.dashboard */
window.Portaria = window.Portaria || {};

Portaria.dashboard = (function () {
  const U = Portaria.utils;
  const store = Portaria.store;
  const ui = Portaria.ui;
  const els = {};

  function init() {
    els.statResidents = document.getElementById("stat-residents");
    els.statVehicles = document.getElementById("stat-vehicles");
    els.statVisitors = document.getElementById("stat-visitors");
    els.statPackages = document.getElementById("stat-packages");

    els.quickSearch = document.getElementById("quick-search");
    els.quickResults = document.getElementById("quick-results");
    els.dashVisitors = document.getElementById("dash-visitors");
    els.dashPackages = document.getElementById("dash-packages");

    document.querySelectorAll("[data-quick]").forEach((button) => {
      button.addEventListener("click", () => runQuickAction(button.dataset.quick));
    });

    els.quickSearch.addEventListener("input", U.debounce(renderSearch, 150));

    els.dashVisitors.addEventListener("click", onVisitorListClick);
    els.dashPackages.addEventListener("click", onPackageListClick);
  }

  function runQuickAction(action) {
    if (action === "new-visit") {
      Portaria.app.openTab("visitors", { visitorView: "visits" });
      Portaria.visits.openForm();
    } else if (action === "new-package") {
      Portaria.app.openTab("packages");
      Portaria.packages.openForm();
    } else if (action === "new-resident") {
      Portaria.app.openTab("residents");
      Portaria.residents.openForm();
    } else if (action === "new-vehicle") {
      Portaria.app.openTab("vehicles");
      Portaria.vehicles.openForm();
    }
  }

  // ------------------------------------------------------------------ indicadores

  function renderStats() {
    els.statResidents.textContent = store.list("residents").length;
    els.statVehicles.textContent = store.list("vehicles").length;
    els.statVisitors.textContent = store.visitsInside().length;
    els.statPackages.textContent = store
      .list("packages")
      .filter((item) => item.status === "pending").length;
  }

  // ------------------------------------------------------------------ busca rápida

  function renderSearch() {
    const term = els.quickSearch.value.trim();
    if (!term) {
      els.quickResults.innerHTML = "";
      return;
    }

    const normalized = U.normalizeText(term);
    const plateTerm = U.normalizePlate(term);
    const digits = U.onlyDigits(term);
    const results = [];
    const residentsById = {};

    store.list("residents").forEach((resident) => {
      residentsById[resident.id] = resident;

      const matches =
        U.normalizeText(resident.name).includes(normalized) ||
        U.matchesLocation(term, resident.block, resident.apartment) ||
        (digits && U.onlyDigits(resident.phone).includes(digits));

      if (matches) {
        results.push({
          icon: "user",
          main: resident.name,
          sub: `Bl ${resident.block} / Apto ${resident.apartment} · ${U.formatPhone(resident.phone) || "sem telefone"}`,
          tab: "residents",
          query: resident.name,
        });
      }
    });

    store.list("vehicles").forEach((vehicle) => {
      const owner = residentsById[vehicle.residentId];
      const matches =
        U.normalizePlate(vehicle.plate).includes(plateTerm) ||
        U.normalizeText(vehicle.model).includes(normalized) ||
        U.normalizeText(owner ? owner.name : "").includes(normalized) ||
        (owner && U.matchesLocation(term, owner.block, owner.apartment));

      if (matches) {
        results.push({
          icon: "car",
          main: `${U.formatPlate(vehicle.plate)} · ${vehicle.model}`,
          sub: owner ? `${owner.name} — Bl ${owner.block} / Apto ${owner.apartment}` : "Morador removido",
          tab: "vehicles",
          query: U.formatPlate(vehicle.plate),
        });
      }
    });

    store.list("visitors").forEach((visitor) => {
      const stats = store.statsForVisitor(visitor.id);
      const matches =
        U.normalizeText(visitor.name).includes(normalized) ||
        U.normalizeText(visitor.document).includes(normalized) ||
        (digits && U.onlyDigits(visitor.phone).includes(digits)) ||
        (plateTerm && U.normalizePlate(visitor.plate).includes(plateTerm));

      if (matches) {
        const summary = stats.count
          ? `${stats.count} visita(s) · última ${U.timeAgo(stats.lastVisitAt)}`
          : "Ainda sem visitas";
        results.push({
          icon: "key",
          main: visitor.name,
          sub: `Visitante · ${summary}`,
          tab: "visitors",
          query: visitor.name,
        });
      }
    });

    if (!results.length) {
      els.quickResults.innerHTML = `<div class="qr-item"><span class="qr-icon">${ui.icon("search")}</span><span class="qr-text"><span class="qr-sub">Nada encontrado para "${U.escapeHtml(term)}".</span></span></div>`;
      return;
    }

    els.quickResults.innerHTML = results
      .slice(0, 12)
      .map(
        (item, index) => `
          <div class="qr-item">
            <span class="qr-icon">${ui.icon(item.icon)}</span>
            <span class="qr-text">
              <span class="qr-main">${U.escapeHtml(item.main)}</span>
              <div class="qr-sub">${U.escapeHtml(item.sub)}</div>
            </span>
            <button type="button" class="btn tiny secondary" data-qr="${index}">Ver</button>
          </div>`,
      )
      .join("");

    els.quickResults.querySelectorAll("button[data-qr]").forEach((button) => {
      const item = results[Number(button.dataset.qr)];
      button.addEventListener("click", () => {
        Portaria.app.openTab(item.tab, { search: item.query });
      });
    });
  }

  // ------------------------------------------------------------------ listas resumidas

  function renderMiniLists() {
    const inside = store.visitsInside();

    if (!inside.length) {
      els.dashVisitors.innerHTML = ui.emptyInline("Nenhum visitante no condomínio.");
    } else {
      els.dashVisitors.innerHTML = inside
        .map(
          (visit) => `
            <li class="mini-item">
              <span class="mini-text">
                <span class="mini-main">${U.escapeHtml(visit.visitorName)}</span>
                <div class="mini-sub">${U.escapeHtml(visit.residentName || "-")} · Bl ${U.escapeHtml(visit.block)} / Apto ${U.escapeHtml(visit.apartment)}</div>
                <div class="mini-sub">Entrada: ${U.escapeHtml(U.formatTime(visit.enteredAt))} (${U.escapeHtml(U.timeAgo(visit.enteredAt))})</div>
              </span>
              <button type="button" class="btn tiny" data-action="exit" data-id="${visit.id}">Saída</button>
            </li>`,
        )
        .join("");
    }

    const pending = store
      .list("packages")
      .filter((item) => item.status === "pending")
      .sort((a, b) => (a.receivedAt || 0) - (b.receivedAt || 0));

    if (!pending.length) {
      els.dashPackages.innerHTML = ui.emptyInline("Nenhuma encomenda pendente.");
    } else {
      els.dashPackages.innerHTML = pending
        .map(
          (item) => `
            <li class="mini-item">
              <span class="mini-text">
                <span class="mini-main">${U.escapeHtml(item.residentName || "-")}</span>
                <div class="mini-sub">Bl ${U.escapeHtml(item.block)} / Apto ${U.escapeHtml(item.apartment)} · ${U.escapeHtml(item.carrier || "sem transportadora")}</div>
                <div class="mini-sub">Recebido ${U.escapeHtml(U.timeAgo(item.receivedAt))}</div>
              </span>
              <button type="button" class="btn tiny" data-action="deliver" data-id="${item.id}">Entregar</button>
            </li>`,
        )
        .join("");
    }
  }

  function onVisitorListClick(event) {
    const button = event.target.closest("button[data-action='exit']");
    if (!button) return;
    store.update("visits", button.dataset.id, {
      status: "left",
      leftAt: Date.now(),
    });
    ui.toast("Saída registrada.", "success");
  }

  async function onPackageListClick(event) {
    const button = event.target.closest("button[data-action='deliver']");
    if (!button) return;
    const item = store.find("packages", button.dataset.id);
    if (!item) return;

    const confirmed = await ui.confirmDialog(
      `Confirmar a entrega da encomenda para ${item.residentName}?`,
      { title: "Confirmar entrega", confirmLabel: "Confirmar entrega" },
    );
    if (!confirmed) return;

    store.update("packages", item.id, {
      status: "delivered",
      deliveredAt: Date.now(),
      deliveredTo: item.residentName || "",
    });
    ui.toast("Entrega confirmada.", "success");
  }

  function render() {
    renderStats();
    renderMiniLists();
    renderSearch();
  }

  return { init, render };
})();
