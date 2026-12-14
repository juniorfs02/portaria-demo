/* Módulo de Moradores. Exposto em Portaria.residents */
window.Portaria = window.Portaria || {};

Portaria.residents = (function () {
  const U = Portaria.utils;
  const store = Portaria.store;
  const ui = Portaria.ui;
  const els = {};
  let editingId = null;

  function init() {
    els.body = document.getElementById("residents-body");
    els.search = document.getElementById("resident-search");
    els.filterBlock = document.getElementById("resident-filter-block");
    els.btnNew = document.getElementById("btn-new-resident");

    els.modalTitle = document.getElementById("resident-modal-title");
    els.form = document.getElementById("resident-form");
    els.id = document.getElementById("resident-id");
    els.name = document.getElementById("resident-name");
    els.block = document.getElementById("resident-block");
    els.apartment = document.getElementById("resident-apartment");
    els.phone = document.getElementById("resident-phone");
    els.email = document.getElementById("resident-email");
    els.notes = document.getElementById("resident-notes");
    els.submit = document.getElementById("resident-submit");
    els.delete = document.getElementById("resident-delete");
    els.type = document.getElementById("resident-type");
    els.hasVehicle = document.getElementById("resident-has-vehicle");
    els.vehicleBlock = document.getElementById("resident-vehicle-block");
    els.vehiclePlate = document.getElementById("resident-vehicle-plate");
    els.vehicleType = document.getElementById("resident-vehicle-type");
    els.vehicleModel = document.getElementById("resident-vehicle-model");
    els.vehicleColor = document.getElementById("resident-vehicle-color");
    els.vehicleHint = document.getElementById("resident-vehicle-hint");

    els.filterBlock.innerHTML =
      `<option value="">Todos os blocos</option>` +
      U.BLOCKS.map((block) => `<option value="${block}">Bloco ${block}</option>`).join("");

    els.block.innerHTML =
      `<option value="">Selecione</option>` +
      U.BLOCKS.map((block) => `<option value="${block}">${block}</option>`).join("");

    els.apartment.innerHTML =
      `<option value="">Selecione</option>` +
      U.APARTMENTS.map((apartment) => `<option value="${apartment}">${apartment}</option>`).join("");

    els.vehicleType.innerHTML =
      `<option value="">Selecione</option>` +
      U.VEHICLE_TYPES.map((type) => `<option value="${type}">${type}</option>`).join("");

    els.hasVehicle.addEventListener("change", toggleVehicleBlock);
    els.vehiclePlate.addEventListener("input", () => {
      els.vehiclePlate.value = U.formatPlate(els.vehiclePlate.value);
    });

    els.search.addEventListener("input", U.debounce(render, 150));
    els.filterBlock.addEventListener("change", render);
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
    else if (button.dataset.action === "delete") onDeleteById(id);
    else if (button.dataset.action === "vehicles") {
      Portaria.app.openTab("vehicles", { residentId: id });
    }
  }

  function openForm(id) {
    editingId = id || null;
    els.form.reset();
    els.delete.hidden = !editingId;
    els.submit.textContent = editingId ? "Salvar alterações" : "Salvar";
    els.modalTitle.textContent = editingId ? "Editar morador" : "Novo morador";
    els.id.value = "";
    resetVehicle();

    if (editingId) {
      const resident = store.find("residents", editingId);
      if (!resident) return;
      els.id.value = resident.id;
      els.name.value = resident.name || "";
      selectValue(els.block, resident.block);
      selectValue(els.apartment, resident.apartment);
      els.type.value = resident.type || "proprietario";
      els.phone.value = resident.phone || "";
      els.email.value = resident.email || "";
      els.notes.value = resident.notes || "";

      // Pré-carrega o primeiro veículo para edição no mesmo modal.
      const vehicles = store.vehiclesOfResident(resident.id);
      if (vehicles.length) loadVehicle(vehicles[0]);
    }

    ui.openModal("resident-modal");
    els.name.focus();
  }

  /**
   * Seleciona um valor em um <select>. Se o valor não estiver na lista
   * (dado antigo fora do padrão), cria uma opção extra para não perder a informação.
   */
  function selectValue(select, value) {
    Array.from(select.querySelectorAll("option[data-extra]")).forEach((option) => option.remove());

    const clean = String(value || "").trim();
    if (clean && !Array.from(select.options).some((option) => option.value === clean)) {
      const extra = document.createElement("option");
      extra.value = clean;
      extra.textContent = clean;
      extra.dataset.extra = "true";
      select.appendChild(extra);
    }

    select.value = clean;
  }

  // ------------------------------------------------------------------ veículo inline
  function resetVehicle() {
    els.hasVehicle.checked = false;
    els.vehicleBlock.hidden = true;
    els.vehicleBlock.dataset.vehicleId = "";
    els.vehiclePlate.value = "";
    els.vehicleType.value = "";
    els.vehicleModel.value = "";
    els.vehicleColor.value = "";
    els.vehicleHint.textContent = "";
  }

  function loadVehicle(vehicle) {
    els.hasVehicle.checked = true;
    els.vehicleBlock.hidden = false;
    els.vehicleBlock.dataset.vehicleId = vehicle.id;
    els.vehiclePlate.value = U.formatPlate(vehicle.plate || "");
    els.vehicleType.value = vehicle.type || "";
    els.vehicleModel.value = vehicle.model || "";
    els.vehicleColor.value = vehicle.color || "";
    updateVehicleHint();
  }

  function toggleVehicleBlock() {
    els.vehicleBlock.hidden = !els.hasVehicle.checked;
    if (els.hasVehicle.checked) {
      updateVehicleHint();
      els.vehiclePlate.focus();
    }
  }

  /** Avisa quando o morador tem mais veículos do que o editado aqui. */
  function updateVehicleHint() {
    const residentId = els.id.value || editingId;
    const total = residentId ? store.vehiclesOfResident(residentId).length : 0;
    els.vehicleHint.textContent =
      total > 1
        ? `Este morador tem ${total} veículos. Gerencie os demais na aba Veículos.`
        : "";
  }

  async function onSubmit(event) {
    event.preventDefault();

    const data = {
      name: els.name.value.trim(),
      block: els.block.value,
      apartment: els.apartment.value.trim(),
      type: els.type.value || "proprietario",
      phone: els.phone.value.trim(),
      email: els.email.value.trim(),
      notes: els.notes.value.trim(),
    };

    if (!data.name || !data.block || !data.apartment) {
      ui.toast("Preencha nome, bloco e apartamento.", "error");
      return;
    }

    const wantsVehicle = els.hasVehicle.checked;
    const vehicleId = els.vehicleBlock.dataset.vehicleId || "";
    let vehicleData = null;

    if (wantsVehicle) {
      vehicleData = {
        plate: U.normalizePlate(els.vehiclePlate.value),
        type: els.vehicleType.value,
        model: els.vehicleModel.value.trim(),
        color: els.vehicleColor.value.trim(),
      };
      if (!vehicleData.plate || !vehicleData.type || !vehicleData.model || !vehicleData.color) {
        ui.toast("Preencha placa, tipo, modelo e cor do veículo.", "error");
        return;
      }
      if (store.hasPlaca(vehicleData.plate, vehicleId)) {
        ui.toast("Já existe um veículo com esta placa.", "error");
        return;
      }
    }

    const resident = editingId
      ? store.update("residents", editingId, data)
      : store.add("residents", data);

    if (wantsVehicle && resident) {
      if (vehicleId) {
        store.update("vehicles", vehicleId, vehicleData);
      } else {
        store.add("vehicles", {
          ...vehicleData,
          residentId: resident.id,
          notes: "",
        });
      }
    } else if (!wantsVehicle && vehicleId) {
      // Desmarcou "possui veículo": confirma a remoção do veículo editado.
      const vehicle = store.find("vehicles", vehicleId);
      if (vehicle) {
        const confirmed = await ui.confirmDialog(
          `Remover o veículo ${U.formatPlate(vehicle.plate)} deste morador?`,
          { title: "Remover veículo", confirmLabel: "Remover", danger: true },
        );
        if (confirmed) store.remove("vehicles", vehicleId);
      }
    }

    ui.toast(editingId ? "Morador atualizado." : "Morador cadastrado.", "success");
    ui.closeModal("resident-modal");
  }

  async function onDeleteById(id) {
    const resident = store.find("residents", id);
    if (!resident) return;

    const vehicles = store.vehiclesOfResident(id).length;
    const detail = vehicles
      ? ` Os ${vehicles} veículo(s) vinculado(s) também serão removidos.`
      : "";

    const confirmed = await ui.confirmDialog(
      `Excluir o morador ${resident.name}?${detail}`,
      { title: "Excluir morador", confirmLabel: "Excluir", danger: true },
    );
    if (!confirmed) return;

    store.removeResident(id);
    ui.toast("Morador excluído.", "success");
  }

  function onDeleteCurrent() {
    if (!editingId) return;
    const id = editingId;
    ui.closeModal("resident-modal");
    onDeleteById(id);
  }

  function render() {
    const term = els.search.value.trim().toLowerCase();
    const blockFilter = els.filterBlock.value;
    const digits = U.onlyDigits(term);

    let residents = store.list("residents").sort(U.sortResidents);

    if (blockFilter) {
      residents = residents.filter((r) => String(r.block) === blockFilter);
    }

    if (term) {
      residents = residents.filter((r) => {
        return (
          r.name.toLowerCase().includes(term) ||
          String(r.apartment).toLowerCase().includes(term) ||
          (r.email || "").toLowerCase().includes(term) ||
          (r.notes || "").toLowerCase().includes(term) ||
          (digits && U.onlyDigits(r.phone).includes(digits)) ||
          U.matchesLocation(term, r.block, r.apartment)
        );
      });
    }

    if (!residents.length) {
      els.body.innerHTML = ui.emptyRow(7, "Nenhum morador encontrado.");
      return;
    }

    els.body.innerHTML = residents
      .map((resident) => {
        const count = store.vehiclesOfResident(resident.id).length;
        const vehicleCell = count
          ? `<span class="count-text">${count}</span>`
          : `<span class="muted-text">—</span>`;

        const typeLabel =
          resident.type === "inquilino"
            ? "Inquilino"
            : resident.type === "proprietario"
              ? "Proprietário"
              : "";
        const sub = [typeLabel, resident.email].filter(Boolean).join(" · ");

        return `
          <tr>
            <td>
              <div class="cell-main">${U.escapeHtml(resident.name)}</div>
              <div class="cell-sub">${U.escapeHtml(sub)}</div>
            </td>
            <td>${U.escapeHtml(resident.block)}</td>
            <td>${U.escapeHtml(resident.apartment)}</td>
            <td>${U.escapeHtml(U.formatPhone(resident.phone) || "-")}</td>
            <td>${vehicleCell}</td>
            <td>${U.escapeHtml(resident.notes || "-")}</td>
            <td>
              <div class="table-actions">
                <button type="button" class="btn tiny soft icon-only" data-action="vehicles" data-id="${resident.id}" title="Veículos" aria-label="Veículos">${ui.icon("car")}</button>
                <button type="button" class="btn tiny secondary icon-only" data-action="edit" data-id="${resident.id}" title="Editar" aria-label="Editar">${ui.icon("edit")}</button>
                <button type="button" class="btn tiny danger icon-only" data-action="delete" data-id="${resident.id}" title="Excluir" aria-label="Excluir">${ui.icon("trash")}</button>
              </div>
            </td>
          </tr>`;
      })
      .join("");
  }

  return { init, render, openForm };
})();
