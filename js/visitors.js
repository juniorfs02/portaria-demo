/* Módulo de Visitantes — cadastro único da pessoa (reaproveitado nas visitas).
   Exposto em Portaria.visitors */
window.Portaria = window.Portaria || {};

Portaria.visitors = (function () {
  const U = Portaria.utils;
  const store = Portaria.store;
  const ui = Portaria.ui;
  const els = {};
  let editingId = null;
  let currentSubview = "profiles";

  function init() {
    els.body = document.getElementById("visitors-body");
    els.search = document.getElementById("visitor-search");
    els.btnNew = document.getElementById("btn-new-visitor");
    els.subnav = document.getElementById("visitor-subnav");
    els.subnavButtons = Array.from(els.subnav.querySelectorAll("[data-visitor-view]"));
    els.profilesPanel = document.getElementById("visitor-profiles");
    els.visitsPanel = document.getElementById("visitor-visits");

    els.modalTitle = document.getElementById("visitor-modal-title");
    els.form = document.getElementById("visitor-form");
    els.id = document.getElementById("visitor-id");
    els.name = document.getElementById("visitor-name");
    els.document = document.getElementById("visitor-document");
    els.phone = document.getElementById("visitor-phone");
    els.plate = document.getElementById("visitor-plate");
    els.notes = document.getElementById("visitor-notes");
    els.submit = document.getElementById("visitor-submit");
    els.delete = document.getElementById("visitor-delete");

    els.plate.addEventListener("input", () => {
      els.plate.value = U.formatPlate(els.plate.value);
    });

    els.subnavButtons.forEach((button) => {
      button.addEventListener("click", () => showSubview(button.dataset.visitorView));
    });

    els.search.addEventListener("input", U.debounce(render, 150));
    els.btnNew.addEventListener("click", () => openForm());
    els.form.addEventListener("submit", onSubmit);
    els.delete.addEventListener("click", onDeleteCurrent);
    els.body.addEventListener("click", onBodyClick);
  }

  /** Alterna entre "Perfis" e "Visitas" dentro da mesma aba. */
  function showSubview(view) {
    currentSubview = view === "visits" ? "visits" : "profiles";
    els.profilesPanel.hidden = currentSubview !== "profiles";
    els.visitsPanel.hidden = currentSubview !== "visits";
    els.subnavButtons.forEach((button) => {
      button.classList.toggle("is-active", button.dataset.visitorView === currentSubview);
    });

    if (currentSubview === "visits") Portaria.visits.render();
    else render();
  }

  /** Histórico: vai para "Visitas" já filtrado pelo visitante. */
  function showHistory(visitorId) {
    const visitor = store.find("visitors", visitorId);
    if (!visitor) return;
    showSubview("visits");
    Portaria.visits.filterByVisitorName(visitor.name);
  }

  function onBodyClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.dataset.id;

    if (button.dataset.action === "visit") {
      // Reaproveita o cadastro: abre uma nova visita já com o visitante escolhido.
      Portaria.visits.openForm(null, { visitorId: id });
    } else if (button.dataset.action === "history") {
      showHistory(id);
    } else if (button.dataset.action === "edit") {
      openForm(id);
    } else if (button.dataset.action === "delete") {
      onDelete(id);
    }
  }

  function openForm(id) {
    editingId = id || null;
    els.form.reset();
    els.delete.hidden = !editingId;
    els.submit.textContent = editingId ? "Salvar alterações" : "Salvar";
    els.modalTitle.textContent = editingId ? "Editar visitante" : "Novo visitante";
    els.id.value = "";

    if (editingId) {
      const visitor = store.find("visitors", editingId);
      if (!visitor) return;
      els.id.value = visitor.id;
      els.name.value = visitor.name || "";
      els.document.value = visitor.document || "";
      els.phone.value = visitor.phone || "";
      els.plate.value = U.formatPlate(visitor.plate || "");
      els.notes.value = visitor.notes || "";
    }

    ui.openModal("visitor-modal");
    els.name.focus();
  }

  function onSubmit(event) {
    event.preventDefault();

    const data = {
      name: els.name.value.trim(),
      document: els.document.value.trim(),
      phone: els.phone.value.trim(),
      plate: U.normalizePlate(els.plate.value),
      notes: els.notes.value.trim(),
    };

    if (!data.name) {
      ui.toast("Informe o nome do visitante.", "error");
      return;
    }

    if (editingId) {
      const current = store.find("visitors", editingId);
      if (current && current.notes === undefined) data.notes = "";
      store.update("visitors", editingId, data);
      ui.toast("Visitante atualizado.", "success");
    } else {
      const duplicate = store
        .list("visitors")
        .find(
          (item) =>
            (data.document && U.onlyDigits(item.document) === U.onlyDigits(data.document)) ||
            (!data.document && U.normalizeText(item.name) === U.normalizeText(data.name)),
        );

      if (duplicate) {
        ui.toast(`"${duplicate.name}" já está cadastrado.`, "error");
        return;
      }

      store.add("visitors", data);
      ui.toast("Visitante cadastrado.", "success");
    }

    ui.closeModal("visitor-modal");
  }

  async function onDelete(id) {
    const visitor = store.find("visitors", id);
    if (!visitor) return;

    const count = store.visitsOfVisitor(id).length;
    const detail = count ? ` As ${count} visita(s) registradas também serão removidas.` : "";

    const confirmed = await ui.confirmDialog(
      `Excluir o visitante ${visitor.name}?${detail}`,
      { title: "Excluir visitante", confirmLabel: "Excluir", danger: true },
    );
    if (!confirmed) return;

    store.removeVisitor(id);
    ui.toast("Visitante excluído.", "success");
  }

  function onDeleteCurrent() {
    if (!editingId) return;
    const id = editingId;
    ui.closeModal("visitor-modal");
    onDelete(id);
  }

  function render() {
    const term = els.search.value.trim();
    const normalized = U.normalizeText(term);
    const digits = U.onlyDigits(term);
    const plateTerm = U.normalizePlate(term);

    let visitors = store.list("visitors").sort(U.sortByName);

    if (term) {
      visitors = visitors.filter((visitor) => {
        return (
          U.normalizeText(visitor.name).includes(normalized) ||
          U.normalizeText(visitor.document).includes(normalized) ||
          (digits && U.onlyDigits(visitor.phone).includes(digits)) ||
          (plateTerm && U.normalizePlate(visitor.plate).includes(plateTerm))
        );
      });
    }

    if (!visitors.length) {
      els.body.innerHTML = ui.emptyRow(
        5,
        store.list("visitors").length
          ? "Nenhum visitante encontrado."
          : "Nenhum visitante cadastrado ainda.",
      );
      return;
    }

    els.body.innerHTML = visitors
      .map((visitor) => {
        const stats = store.statsForVisitor(visitor.id);

        let visitsCell = `<span class="muted-text">—</span>`;
        if (stats.count) {
          const parts = [U.timeAgo(stats.lastVisitAt)];
          if (stats.lastResidentName) parts.push(U.escapeHtml(stats.lastResidentName));
          visitsCell = `<span class="count-text">${stats.count}</span><div class="cell-sub">${parts.join(" · ")}</div>`;
        }

        const sub = visitor.document || visitor.notes || "";

        return `
          <tr>
            <td>
              <div class="cell-main">${U.escapeHtml(visitor.name)}</div>
              <div class="cell-sub">${U.escapeHtml(sub)}</div>
            </td>
            <td>${U.escapeHtml(U.formatPhone(visitor.phone) || "-")}</td>
            <td>${visitor.plate ? `<span class="plate">${U.escapeHtml(U.formatPlate(visitor.plate))}</span>` : "-"}</td>
            <td>${visitsCell}</td>
            <td>
              <div class="table-actions">
                <button type="button" class="btn tiny icon-only" data-action="visit" data-id="${visitor.id}" title="Nova visita" aria-label="Nova visita">${ui.icon("userPlus")}</button>
                <button type="button" class="btn tiny secondary icon-only" data-action="history" data-id="${visitor.id}" title="Histórico" aria-label="Histórico">${ui.icon("history")}</button>
                <button type="button" class="btn tiny secondary icon-only" data-action="edit" data-id="${visitor.id}" title="Editar" aria-label="Editar">${ui.icon("edit")}</button>
                <button type="button" class="btn tiny danger icon-only" data-action="delete" data-id="${visitor.id}" title="Excluir" aria-label="Excluir">${ui.icon("trash")}</button>
              </div>
            </td>
          </tr>`;
      })
      .join("");
  }

  return { init, render, openForm, showSubview };
})();
