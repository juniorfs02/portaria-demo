/* Módulo de Encomendas / correspondências.
   Exposto em Portaria.packages */
window.Portaria = window.Portaria || {};

Portaria.packages = (function () {
  const U = Portaria.utils;
  const store = Portaria.store;
  const ui = Portaria.ui;
  const els = {};
  let editingId = null;

  function init() {
    els.body = document.getElementById("packages-body");
    els.search = document.getElementById("package-search");
    els.filterStatus = document.getElementById("package-filter-status");
    els.btnNew = document.getElementById("btn-new-package");

    els.modalTitle = document.getElementById("package-modal-title");
    els.form = document.getElementById("package-form");
    els.id = document.getElementById("package-id");
    els.resident = document.getElementById("package-resident");
    els.carrier = document.getElementById("package-carrier");
    els.tracking = document.getElementById("package-tracking");
    els.description = document.getElementById("package-description");
    els.notes = document.getElementById("package-notes");
    els.submit = document.getElementById("package-submit");
    els.delete = document.getElementById("package-delete");

    els.search.addEventListener("input", U.debounce(render, 150));
    els.filterStatus.addEventListener("change", render);
    els.btnNew.addEventListener("click", () => openForm());
    els.form.addEventListener("submit", onSubmit);
    els.delete.addEventListener("click", onDeleteCurrent);
    els.body.addEventListener("click", onBodyClick);
  }

  function onBodyClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "edit") openForm(id);
    else if (action === "delete") onDelete(id);
    else if (action === "deliver") markDelivered(id);
  }

  function openForm(id) {
    editingId = id || null;
    els.form.reset();
    els.delete.hidden = !editingId;
    els.submit.textContent = editingId ? "Salvar alterações" : "Salvar";
    els.modalTitle.textContent = editingId ? "Editar encomenda" : "Registrar encomenda";
    els.id.value = "";

    ui.fillResidentSelect(els.resident, { emptyLabel: "Selecione o morador" });

    if (editingId) {
      const item = store.find("packages", editingId);
      if (!item) return;
      els.id.value = item.id;
      els.resident.value = item.residentId || "";
      els.carrier.value = item.carrier || "";
      els.tracking.value = item.tracking || "";
      els.description.value = item.description || "";
      els.notes.value = item.notes || "";
    }

    ui.openModal("package-modal");
    els.resident.focus();
  }

  function onSubmit(event) {
    event.preventDefault();

    const data = {
      carrier: els.carrier.value.trim(),
      tracking: els.tracking.value.trim(),
      description: els.description.value.trim(),
      notes: els.notes.value.trim(),
    };

    if (!els.resident.value) {
      ui.toast("Selecione o morador de destino.", "error");
      return;
    }

    const snapshot = store.snapshotResident(els.resident.value);
    if (!snapshot) {
      ui.toast("Morador de destino não encontrado.", "error");
      return;
    }

    if (editingId) {
      store.update("packages", editingId, { ...data, ...snapshot });
      ui.toast("Encomenda atualizada.", "success");
    } else {
      store.add("packages", {
        ...data,
        ...snapshot,
        status: "pending",
        receivedAt: Date.now(),
        deliveredAt: null,
        deliveredTo: "",
      });
      ui.toast("Encomenda registrada.", "success");
    }

    ui.closeModal("package-modal");
  }

  async function markDelivered(id) {
    const item = store.find("packages", id);
    if (!item) return;

    const confirmed = await ui.confirmDialog(
      `Confirmar a entrega da encomenda para ${item.residentName} (Bl ${item.block} / Apto ${item.apartment})?`,
      { title: "Confirmar entrega", confirmLabel: "Confirmar entrega" },
    );
    if (!confirmed) return;

    store.update("packages", id, {
      status: "delivered",
      deliveredAt: Date.now(),
      deliveredTo: item.residentName || "",
    });
    ui.toast("Entrega confirmada.", "success");
  }

  async function onDelete(id) {
    const item = store.find("packages", id);
    if (!item) return;

    const confirmed = await ui.confirmDialog("Excluir este registro de encomenda?", {
      title: "Excluir encomenda",
      confirmLabel: "Excluir",
      danger: true,
    });
    if (!confirmed) return;

    store.remove("packages", id);
    ui.toast("Encomenda excluída.", "success");
  }

  function onDeleteCurrent() {
    if (!editingId) return;
    const id = editingId;
    ui.closeModal("package-modal");
    onDelete(id);
  }

  function render() {
    const term = els.search.value.trim().toLowerCase();
    const statusFilter = els.filterStatus.value;

    let packages = store
      .list("packages")
      .sort((a, b) => (b.receivedAt || 0) - (a.receivedAt || 0));

    if (statusFilter) {
      packages = packages.filter((p) => p.status === statusFilter);
    }
    if (term) {
      packages = packages.filter((p) => {
        return (
          (p.residentName || "").toLowerCase().includes(term) ||
          (p.carrier || "").toLowerCase().includes(term) ||
          (p.tracking || "").toLowerCase().includes(term) ||
          (p.description || "").toLowerCase().includes(term) ||
          U.matchesLocation(term, p.block, p.apartment)
        );
      });
    }

    if (!packages.length) {
      els.body.innerHTML = ui.emptyRow(7, "Nenhuma encomenda encontrada.");
      return;
    }

    els.body.innerHTML = packages
      .map((item) => {
        const pending = item.status === "pending";
        const statusBadge = pending
          ? ui.badge("Pendente", "warning")
          : ui.badge("Entregue", "success");

        const delivery = item.deliveredAt
          ? `${U.escapeHtml(U.formatDateTime(item.deliveredAt))}<div class="cell-sub">${U.escapeHtml(item.deliveredTo || "")}</div>`
          : "-";

        const deliverButton = pending
          ? `<button type="button" class="btn tiny icon-only" data-action="deliver" data-id="${item.id}" title="Entregar" aria-label="Entregar">${ui.icon("check")}</button>`
          : "";

        return `
          <tr>
            <td>
              <div class="cell-main">${U.escapeHtml(item.residentName || "-")}</div>
              <div class="cell-sub">Bl ${U.escapeHtml(item.block)} / Apto ${U.escapeHtml(item.apartment)}</div>
            </td>
            <td>${U.escapeHtml(item.carrier || "-")}</td>
            <td>
              <div class="cell-main">${U.escapeHtml(item.tracking || "-")}</div>
              <div class="cell-sub">${U.escapeHtml(item.description || "")}</div>
            </td>
            <td>${U.escapeHtml(U.formatDateTime(item.receivedAt))}</td>
            <td>${delivery}</td>
            <td>${statusBadge}</td>
            <td>
              <div class="table-actions">
                ${deliverButton}
                <button type="button" class="btn tiny secondary icon-only" data-action="edit" data-id="${item.id}" title="Editar" aria-label="Editar">${ui.icon("edit")}</button>
                <button type="button" class="btn tiny danger icon-only" data-action="delete" data-id="${item.id}" title="Excluir" aria-label="Excluir">${ui.icon("trash")}</button>
              </div>
            </td>
          </tr>`;
      })
      .join("");
  }

  return { init, render, openForm };
})();
