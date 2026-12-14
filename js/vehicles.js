/* Módulo de Veículos. Exposto em Portaria.vehicles */
window.Portaria = window.Portaria || {};

Portaria.vehicles = (function () {
  const U = Portaria.utils;
  const store = Portaria.store;
  const ui = Portaria.ui;
  const els = {};
  let editingId = null;

  function init() {
    els.body = document.getElementById("vehicles-body");
    els.search = document.getElementById("vehicle-search");
    els.filterResident = document.getElementById("vehicle-filter-resident");
    els.filterType = document.getElementById("vehicle-filter-type");
    els.btnNew = document.getElementById("btn-new-vehicle");

    els.modalTitle = document.getElementById("vehicle-modal-title");
    els.form = document.getElementById("vehicle-form");
    els.id = document.getElementById("vehicle-id");
    els.resident = document.getElementById("vehicle-resident");
    els.plate = document.getElementById("vehicle-plate");
    els.model = document.getElementById("vehicle-model");
    els.color = document.getElementById("vehicle-color");
    els.type = document.getElementById("vehicle-type");
    els.notes = document.getElementById("vehicle-notes");
    els.submit = document.getElementById("vehicle-submit");
    els.delete = document.getElementById("vehicle-delete");

    els.filterType.innerHTML =
      `<option value="">Todos os tipos</option>` +
      U.VEHICLE_TYPES.map((type) => `<option value="${type}">${type}</option>`).join("");

    els.type.innerHTML =
      `<option value="">Selecione</option>` +
      U.VEHICLE_TYPES.map((type) => `<option value="${type}">${type}</option>`).join("");

    els.plate.addEventListener("input", () => {
      els.plate.value = U.formatPlate(els.plate.value);
    });

    els.search.addEventListener("input", U.debounce(render, 150));
    els.filterResident.addEventListener("change", render);
    els.filterType.addEventListener("change", render);
    els.btnNew.addEventListener("click", () => openForm());
    els.form.addEventListener("submit", onSubmit);
    els.delete.addEventListener("click", onDeleteCurrent);
    els.body.addEventListener("click", onBodyClick);
  }

  function onBodyClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.dataset.id;

    if (button.dataset.action === "edit") openForm(id);
    else if (button.dataset.action === "delete") onDelete(id);
  }

  /** Chamado ao abrir a aba por um morador específico. */
  function focusResident(residentId) {
    render(); // garante que o select está populado
    els.filterResident.value = residentId || "";
    render();
  }

  function openForm(id) {
    editingId = id || null;
    els.form.reset();
    els.delete.hidden = !editingId;
    els.submit.textContent = editingId ? "Salvar alterações" : "Salvar";
    els.modalTitle.textContent = editingId ? "Editar veículo" : "Adicionar veículo";
    els.id.value = "";

    ui.fillResidentSelect(els.resident, {
      emptyLabel: "Selecione um morador",
      selected: id ? "" : els.filterResident.value,
    });

    if (editingId) {
      const vehicle = store.find("vehicles", editingId);
      if (!vehicle) return;
      els.id.value = vehicle.id;
      els.resident.value = vehicle.residentId || "";
      els.plate.value = U.formatPlate(vehicle.plate);
      els.model.value = vehicle.model || "";
      els.color.value = vehicle.color || "";
      els.type.value = vehicle.type || "";
      els.notes.value = vehicle.notes || "";
    }

    ui.openModal("vehicle-modal");
    els.resident.focus();
  }

  function onSubmit(event) {
    event.preventDefault();

    const data = {
      residentId: els.resident.value,
      plate: U.normalizePlate(els.plate.value),
      model: els.model.value.trim(),
      color: els.color.value.trim(),
      type: els.type.value,
      notes: els.notes.value.trim(),
    };

    if (!data.residentId) {
      ui.toast("Selecione o morador vinculado.", "error");
      return;
    }
    if (!data.plate || !data.model || !data.color || !data.type) {
      ui.toast("Preencha placa, tipo, modelo e cor.", "error");
      return;
    }
    if (store.hasPlaca(data.plate, editingId || "")) {
      ui.toast("Já existe um veículo com esta placa.", "error");
      return;
    }

    if (editingId) {
      store.update("vehicles", editingId, data);
      ui.toast("Veículo atualizado.", "success");
    } else {
      store.add("vehicles", data);
      ui.toast("Veículo cadastrado.", "success");
    }

    ui.closeModal("vehicle-modal");
  }

  async function onDelete(id) {
    const vehicle = store.find("vehicles", id);
    if (!vehicle) return;

    const confirmed = await ui.confirmDialog(
      `Excluir o veículo de placa ${U.formatPlate(vehicle.plate)}?`,
      { title: "Excluir veículo", confirmLabel: "Excluir", danger: true },
    );
    if (!confirmed) return;

    store.remove("vehicles", id);
    ui.toast("Veículo excluído.", "success");
  }

  function onDeleteCurrent() {
    if (!editingId) return;
    const id = editingId;
    ui.closeModal("vehicle-modal");
    onDelete(id);
  }

  function render() {
    // Repopula o filtro preservando a seleção atual.
    const currentResident = els.filterResident.value;
    ui.fillResidentSelect(els.filterResident, {
      emptyLabel: "Todos os moradores",
      selected: currentResident,
    });

    const term = els.search.value.trim().toLowerCase();
    const plateTerm = U.normalizePlate(term);
    const residentFilter = els.filterResident.value;
    const typeFilter = els.filterType.value;

    const residentsById = {};
    store.list("residents").forEach((r) => {
      residentsById[r.id] = r;
    });

    let vehicles = store.list("vehicles").sort((a, b) =>
      U.normalizePlate(a.plate).localeCompare(U.normalizePlate(b.plate)),
    );

    if (residentFilter) {
      vehicles = vehicles.filter((v) => v.residentId === residentFilter);
    }
    if (typeFilter) {
      vehicles = vehicles.filter((v) => v.type === typeFilter);
    }
    if (term) {
      vehicles = vehicles.filter((v) => {
        const owner = residentsById[v.residentId];
        return (
          U.normalizePlate(v.plate).includes(plateTerm) ||
          (v.model || "").toLowerCase().includes(term) ||
          (v.color || "").toLowerCase().includes(term) ||
          (owner && owner.name.toLowerCase().includes(term)) ||
          (owner && U.matchesLocation(term, owner.block, owner.apartment))
        );
      });
    }

    if (!vehicles.length) {
      els.body.innerHTML = ui.emptyRow(5, "Nenhum veículo encontrado.");
      return;
    }

    els.body.innerHTML = vehicles
      .map((vehicle) => {
        const owner = residentsById[vehicle.residentId];
        const ownerCell = owner
          ? `<div class="cell-main">${U.escapeHtml(owner.name)}</div>
             <div class="cell-sub">Bl ${U.escapeHtml(owner.block)} / Apto ${U.escapeHtml(owner.apartment)}</div>`
          : `<div class="cell-sub">Morador removido</div>`;

        return `
          <tr>
            <td><span class="plate">${U.escapeHtml(U.formatPlate(vehicle.plate))}</span></td>
            <td>
              <div class="cell-main">${U.escapeHtml(vehicle.model)}</div>
              <div class="cell-sub">${U.escapeHtml(vehicle.color || "")}${vehicle.notes ? " · " + U.escapeHtml(vehicle.notes) : ""}</div>
            </td>
            <td>${U.escapeHtml(vehicle.type)}</td>
            <td>${ownerCell}</td>
            <td>
              <div class="table-actions">
                <button type="button" class="btn tiny secondary icon-only" data-action="edit" data-id="${vehicle.id}" title="Editar" aria-label="Editar">${ui.icon("edit")}</button>
                <button type="button" class="btn tiny danger icon-only" data-action="delete" data-id="${vehicle.id}" title="Excluir" aria-label="Excluir">${ui.icon("trash")}</button>
              </div>
            </td>
          </tr>`;
      })
      .join("");
  }

  return { init, render, openForm, focusResident };
})();
