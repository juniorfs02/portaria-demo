/* Módulo de Visitas — cada passagem de um visitante pelo condomínio.
   Exposto em Portaria.visits */
window.Portaria = window.Portaria || {};

Portaria.visits = (function () {
  const U = Portaria.utils;
  const store = Portaria.store;
  const ui = Portaria.ui;
  const els = {};
  let editingId = null;
  let currentMode = "existing";

  const STATUS = {
    authorized: { label: "Autorizado", tone: "warning" },
    inside: { label: "No condomínio", tone: "success" },
    left: { label: "Saiu", tone: "muted" },
  };

  function init() {
    els.activeBody = document.getElementById("visits-active-body");
    els.historyBody = document.getElementById("visits-history-body");
    els.activeCount = document.getElementById("visits-active-count");
    els.historyCount = document.getElementById("visits-history-count");
    els.search = document.getElementById("visit-search");
    els.btnNew = document.getElementById("btn-new-visit");

    els.modalTitle = document.getElementById("visit-modal-title");
    els.modeSwitch = document.getElementById("visit-mode-switch");
    els.modeButtons = Array.from(els.modeSwitch.querySelectorAll("[data-visit-mode]"));
    els.existingBlock = document.getElementById("visit-existing-block");
    els.newBlock = document.getElementById("visit-new-block");

    els.form = document.getElementById("visit-form");
    els.id = document.getElementById("visit-id");
    els.visitor = document.getElementById("visit-visitor");
    els.newName = document.getElementById("visit-new-name");
    els.newDocument = document.getElementById("visit-new-document");
    els.newPhone = document.getElementById("visit-new-phone");
    els.newPlate = document.getElementById("visit-new-plate");
    els.resident = document.getElementById("visit-resident");
    els.purpose = document.getElementById("visit-purpose");
    els.notes = document.getElementById("visit-notes");
    els.submit = document.getElementById("visit-submit");
    els.delete = document.getElementById("visit-delete");

    els.purpose.innerHTML = U.VISIT_PURPOSES.map(
      (purpose) => `<option value="${purpose}">${purpose}</option>`,
    ).join("");

    els.modeButtons.forEach((button) => {
      button.addEventListener("click", () => setMode(button.dataset.visitMode));
    });

    // Ao escolher um visitante já cadastrado, lembra o último destino dele.
    els.visitor.addEventListener("change", applyLastDestination);

    els.newPlate.addEventListener("input", () => {
      els.newPlate.value = U.formatPlate(els.newPlate.value);
    });

    els.search.addEventListener("input", U.debounce(render, 150));
    els.btnNew.addEventListener("click", () => openForm());
    els.form.addEventListener("submit", onSubmit);
    els.delete.addEventListener("click", onDeleteCurrent);
    els.activeBody.addEventListener("click", onBodyClick);
    els.historyBody.addEventListener("click", onBodyClick);
  }

  function onBodyClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "edit") openForm(id);
    else if (action === "delete") onDelete(id);
    else if (action === "enter") markEntered(id);
    else if (action === "exit") markLeft(id);
  }

  function setMode(mode) {
    currentMode = mode;
    els.existingBlock.hidden = mode !== "existing";
    els.newBlock.hidden = mode !== "new";
    els.modeButtons.forEach((button) => {
      button.classList.toggle("is-active", button.dataset.visitMode === mode);
    });
  }

  /** Pré-preenche o destino com o morador da última visita desse visitante. */
  function applyLastDestination() {
    if (!els.visitor.value || els.resident.value) return;
    const stats = store.statsForVisitor(els.visitor.value);
    if (stats.lastResidentId && store.getResident(stats.lastResidentId)) {
      els.resident.value = stats.lastResidentId;
      ui.syncCombo(els.resident);
    }
  }

  function openForm(id, options = {}) {
    editingId = id || null;
    els.form.reset();
    els.delete.hidden = !editingId;
    els.submit.textContent = editingId ? "Salvar alterações" : "Salvar";
    els.modalTitle.textContent = editingId ? "Editar visita" : "Registrar visita";
    els.id.value = "";
    els.purpose.value = "Visita";

    ui.fillVisitorSelect(els.visitor, { emptyLabel: "Selecione um visitante" });
    ui.fillResidentSelect(els.resident, { emptyLabel: "Selecione o morador" });
    setMode("existing");

    if (editingId) {
      const visit = store.find("visits", editingId);
      if (!visit) return;
      els.id.value = visit.id;
      els.visitor.value = visit.visitorId || "";
      els.resident.value = visit.residentId || "";
      els.purpose.value = visit.purpose || "Visita";
      els.notes.value = visit.notes || "";
      ui.syncCombo(els.visitor);
      ui.syncCombo(els.resident);
      // Numa edição o visitante já existe: não faz sentido trocar para "novo".
      els.modeSwitch.hidden = true;
    } else {
      els.modeSwitch.hidden = false;
      if (options.visitorId) {
        els.visitor.value = options.visitorId;
        ui.syncCombo(els.visitor);
        applyLastDestination();
      }
    }

    ui.openModal("visit-modal");
    if (currentMode === "new") els.newName.focus();
    else els.visitor.focus();
  }

  function onSubmit(event) {
    event.preventDefault();

    if (!els.resident.value) {
      ui.toast("Selecione o morador de destino.", "error");
      return;
    }

    let visitor = null;

    if (currentMode === "new" && !editingId) {
      const name = els.newName.value.trim();
      if (!name) {
        ui.toast("Informe o nome do visitante.", "error");
        els.newName.focus();
        return;
      }
      // Reaproveita o cadastro se já existir alguém com o mesmo documento/nome.
      visitor = store.upsertVisitor({
        name,
        document: els.newDocument.value.trim(),
        phone: els.newPhone.value.trim(),
        plate: U.normalizePlate(els.newPlate.value),
      });
    } else {
      if (!els.visitor.value) {
        ui.toast("Selecione o visitante.", "error");
        return;
      }
      visitor = store.find("visitors", els.visitor.value);
      if (!visitor) {
        ui.toast("Visitante não encontrado.", "error");
        return;
      }
    }

    const snapshot = store.snapshotResident(els.resident.value);
    if (!snapshot) {
      ui.toast("Morador de destino não encontrado.", "error");
      return;
    }

    const data = {
      visitorId: visitor.id,
      visitorName: visitor.name,
      visitorPlate: visitor.plate || "",
      ...snapshot,
      purpose: els.purpose.value,
      notes: els.notes.value.trim(),
    };

    if (editingId) {
      store.update("visits", editingId, data);
      ui.toast("Visita atualizada.", "success");
    } else {
      store.add("visits", {
        ...data,
        status: "authorized",
        authorizedAt: Date.now(),
        enteredAt: null,
        leftAt: null,
      });
      ui.toast("Visita registrada.", "success");
    }

    ui.closeModal("visit-modal");
  }

  function markEntered(id) {
    store.update("visits", id, { status: "inside", enteredAt: Date.now() });
    ui.toast("Entrada registrada.", "success");
  }

  function markLeft(id) {
    store.update("visits", id, { status: "left", leftAt: Date.now() });
    ui.toast("Saída registrada.", "success");
  }

  async function onDelete(id) {
    const visit = store.find("visits", id);
    if (!visit) return;

    const confirmed = await ui.confirmDialog(
      `Excluir a visita de ${visit.visitorName}?`,
      { title: "Excluir visita", confirmLabel: "Excluir", danger: true },
    );
    if (!confirmed) return;

    store.remove("visits", id);
    ui.toast("Visita excluída.", "success");
  }

  function onDeleteCurrent() {
    if (!editingId) return;
    const id = editingId;
    ui.closeModal("visit-modal");
    onDelete(id);
  }

  function rowHtml(visit, visitorsById) {
    const visitor = visitorsById[visit.visitorId];
    const status = STATUS[visit.status] || STATUS.authorized;

    const visitorCell = `
      <div class="cell-main">${U.escapeHtml(visit.visitorName)}</div>
      <div class="cell-sub">${U.escapeHtml(visitor ? visitor.document : "") || U.escapeHtml(visit.purpose || "")}</div>`;

    const destination = visit.residentName
      ? `<div class="cell-main">${U.escapeHtml(visit.residentName)}</div>
         <div class="cell-sub">Bl ${U.escapeHtml(visit.block)} / Apto ${U.escapeHtml(visit.apartment)}</div>`
      : `<span class="muted-text">—</span>`;

    let actions = `<button type="button" class="btn tiny secondary icon-only" data-action="edit" data-id="${visit.id}" title="Editar" aria-label="Editar">${ui.icon("edit")}</button>`;
    if (visit.status === "authorized") {
      actions =
        `<button type="button" class="btn tiny icon-only" data-action="enter" data-id="${visit.id}" title="Registrar entrada" aria-label="Registrar entrada">${ui.icon("enter")}</button>` +
        actions;
    } else if (visit.status === "inside") {
      actions =
        `<button type="button" class="btn tiny icon-only" data-action="exit" data-id="${visit.id}" title="Registrar saída" aria-label="Registrar saída">${ui.icon("exit")}</button>` +
        actions;
    }
    actions += `<button type="button" class="btn tiny danger icon-only" data-action="delete" data-id="${visit.id}" title="Excluir" aria-label="Excluir">${ui.icon("trash")}</button>`;

    return `
      <tr>
        <td>${visitorCell}</td>
        <td>${destination}</td>
        <td>${visit.visitorPlate ? `<span class="plate">${U.escapeHtml(U.formatPlate(visit.visitorPlate))}</span>` : "-"}</td>
        <td>${U.escapeHtml(visit.enteredAt ? U.formatDateTime(visit.enteredAt) : "-")}</td>
        <td>${U.escapeHtml(visit.leftAt ? U.formatDateTime(visit.leftAt) : "-")}</td>
        <td>${ui.badge(status.label, status.tone)}</td>
        <td><div class="table-actions">${actions}</div></td>
      </tr>`;
  }

  function render() {
    const term = els.search.value.trim();
    const normalized = U.normalizeText(term);
    const plateTerm = U.normalizePlate(term);

    const visitorsById = {};
    store.list("visitors").forEach((visitor) => {
      visitorsById[visitor.id] = visitor;
    });

    let visits = store
      .list("visits")
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    if (term) {
      visits = visits.filter((visit) => {
        const visitor = visitorsById[visit.visitorId];
        return (
          U.normalizeText(visit.visitorName).includes(normalized) ||
          U.normalizeText(visitor ? visitor.document : "").includes(normalized) ||
          U.normalizeText(visit.residentName).includes(normalized) ||
          (visit.notes || "").toLowerCase().includes(term.toLowerCase()) ||
          (plateTerm && U.normalizePlate(visit.visitorPlate).includes(plateTerm)) ||
          U.matchesLocation(term, visit.block, visit.apartment)
        );
      });
    }

    // Seção 1 — quem está no condomínio agora.
    const active = visits
      .filter((visit) => visit.status === "inside")
      .sort((a, b) => (b.enteredAt || 0) - (a.enteredAt || 0));

    // Seção 2 — autorizadas (ainda não entraram) e já encerradas.
    const others = visits.filter((visit) => visit.status !== "inside");

    els.activeBody.innerHTML = active.length
      ? active.map((visit) => rowHtml(visit, visitorsById)).join("")
      : ui.emptyRow(
          7,
          term ? "Nenhuma visita ativa encontrada." : "Ninguém no condomínio no momento.",
        );

    els.historyBody.innerHTML = others.length
      ? others.map((visit) => rowHtml(visit, visitorsById)).join("")
      : ui.emptyRow(
          7,
          term ? "Nenhum registro encontrado." : "Nenhuma outra visita registrada.",
        );

    els.activeCount.textContent = active.length
      ? `${active.length} no condomínio`
      : "Ninguém no condomínio";

    els.historyCount.textContent = others.length
      ? others.length === 1
        ? "1 registro"
        : `${others.length} registros`
      : "Sem registros";
  }

  /** Usado pelo atalho "Histórico" da lista de visitantes. */
  function filterByVisitorName(name) {
    els.search.value = name;
    render();
  }

  return { init, render, openForm, filterByVisitorName };
})();
