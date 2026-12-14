/* Camada de interface: modais, toasts, confirmação, ícones e combobox.
   Exposto em Portaria.ui */
window.Portaria = window.Portaria || {};

Portaria.ui = (function () {
  const U = Portaria.utils;

  const comboRegistry = [];

  function $(selector, root = document) {
    return root.querySelector(selector);
  }

  function $$(selector, root = document) {
    return Array.from(root.querySelectorAll(selector));
  }

  // ------------------------------------------------------------------ ícones

  const ICON_PATHS = {
    user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5.5 20c0-3.4 2.9-5.6 6.5-5.6s6.5 2.2 6.5 5.6"/>',
    car: '<path d="M4 16v-3.2c0-.5.2-1 .5-1.4l1.4-1.9c.4-.5.9-.8 1.5-.8h9.2c.6 0 1.2.3 1.5.8l1.4 1.9c.3.4.5.9.5 1.4V16"/><path d="M4 16h16"/><circle cx="7.8" cy="16.6" r="1.6"/><circle cx="16.2" cy="16.6" r="1.6"/>',
    key: '<circle cx="8.5" cy="12" r="3.5"/><path d="M12 12h8"/><path d="M17.5 12v3"/><path d="M20 12v2"/>',
    box: '<path d="M12 3.8l7.2 3.9v8.6L12 20.2 4.8 16.3V7.7L12 3.8z"/><path d="M4.8 7.7L12 11.6l7.2-3.9"/><path d="M12 11.6v8.6"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5L20 20"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    edit: '<path d="M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    trash:
      '<path d="M4 7h16"/><path d="M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7"/><path d="M6.5 7l.8 11.2A2 2 0 0 0 9.3 20h5.4a2 2 0 0 0 2-1.8L17.5 7"/><path d="M10 11v5"/><path d="M14 11v5"/>',
    history:
      '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5V10h5.5"/><path d="M12 8.5V13l3 1.8"/>',
    userPlus:
      '<circle cx="9.5" cy="8.5" r="3.5"/><path d="M3 20c0-3.4 2.9-5.6 6.5-5.6.9 0 1.8.2 2.6.5"/><path d="M17.5 14.5v6"/><path d="M14.5 17.5h6"/>',
    enter: '<path d="M5 12h11"/><path d="M12 8l4 4-4 4"/><path d="M19 5v14"/>',
    exit: '<path d="M19 12H8"/><path d="M12 8l-4 4 4 4"/><path d="M5 5v14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  };

  /** Retorna um SVG inline, no mesmo estilo dos demais ícones. */
  function icon(name) {
    const paths = ICON_PATHS[name] || "";
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  }

  // ------------------------------------------------------------------ combobox

  /**
   * Transforma um <select> em um campo com busca.
   * O <select> continua sendo a fonte de valor (fica oculto), então o restante
   * do código segue lendo select.value normalmente.
   */
  function ensureCombo(select) {
    if (select._combo) return select._combo;

    const wrap = document.createElement("div");
    wrap.className = "combo";

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "combo-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.innerHTML = `<span class="combo-value"></span><span class="combo-caret" aria-hidden="true"></span>`;
    wrap.appendChild(trigger);

    select.parentNode.insertBefore(wrap, select.nextSibling);
    select.classList.add("combo-native");

    // O painel fica no <body> para não ser cortado pelo overflow do modal.
    const pop = document.createElement("div");
    pop.className = "combo-pop";
    pop.hidden = true;
    pop.innerHTML = `
      <div class="combo-search">
        <span class="combo-search-icon" aria-hidden="true">${icon("search")}</span>
        <input type="text" autocomplete="off" placeholder="Buscar..." aria-label="Buscar" />
      </div>
      <ul class="combo-list" role="listbox"></ul>
      <p class="combo-empty" hidden>Nenhum resultado.</p>`;
    document.body.appendChild(pop);

    const valueEl = trigger.querySelector(".combo-value");
    const searchEl = pop.querySelector("input");
    const listEl = pop.querySelector(".combo-list");
    const emptyEl = pop.querySelector(".combo-empty");

    let activeIndex = -1;
    let matches = [];

    function options() {
      return Array.from(select.options).filter((option) => option.value !== "");
    }

    function placeholderText() {
      const first = select.options[0];
      return first && first.value === "" ? first.textContent.trim() : "Selecione";
    }

    function sync() {
      const current = options().find((option) => option.value === select.value);
      valueEl.textContent = current ? current.textContent.trim() : placeholderText();
      valueEl.classList.toggle("is-placeholder", !current);
    }

    function highlight() {
      Array.from(listEl.children).forEach((element, index) => {
        element.classList.toggle("is-active", index === activeIndex);
      });
      const active = listEl.children[activeIndex];
      if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest" });
    }

    function renderList(term) {
      const query = U.normalizeText(term);
      matches = options().filter(
        (option) =>
          !query ||
          U.normalizeText(option.textContent).includes(query) ||
          U.matchesLocation(term, option.dataset.block, option.dataset.apartment),
      );

      listEl.innerHTML = matches
        .map((option, index) => {
          const isSelected = option.value === select.value;
          return `<li role="option" aria-selected="${isSelected}" class="combo-option${isSelected ? " is-selected" : ""}" data-index="${index}">${U.escapeHtml(option.textContent.trim())}</li>`;
        })
        .join("");

      emptyEl.hidden = matches.length > 0;
      listEl.hidden = matches.length === 0;
      activeIndex = matches.length ? 0 : -1;
      highlight();
    }

    function choose(index) {
      const option = matches[index];
      if (!option) return;
      select.value = option.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      sync();
      close();
      trigger.focus();
    }

    function position() {
      const rect = trigger.getBoundingClientRect();
      const gap = 8;
      const spaceBelow = window.innerHeight - rect.bottom - gap;
      const spaceAbove = rect.top - gap;

      pop.style.width = `${Math.round(rect.width)}px`;
      pop.style.left = `${Math.round(rect.left)}px`;

      if (spaceBelow < 200 && spaceAbove > spaceBelow) {
        pop.style.top = "auto";
        pop.style.bottom = `${Math.round(window.innerHeight - rect.top + gap)}px`;
        pop.style.maxHeight = `${Math.min(300, Math.max(140, spaceAbove))}px`;
      } else {
        pop.style.bottom = "auto";
        pop.style.top = `${Math.round(rect.bottom + gap)}px`;
        pop.style.maxHeight = `${Math.min(300, Math.max(140, spaceBelow))}px`;
      }
    }

    function onPointerDown(event) {
      if (pop.contains(event.target) || wrap.contains(event.target)) return;
      close();
    }

    function open() {
      if (!pop.hidden) return;
      searchEl.value = "";
      renderList("");
      pop.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      position();
      searchEl.focus();
      window.addEventListener("scroll", position, true);
      window.addEventListener("resize", position);
      document.addEventListener("pointerdown", onPointerDown, true);
    }

    function close() {
      if (pop.hidden) return;
      pop.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
      document.removeEventListener("pointerdown", onPointerDown, true);
    }

    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (pop.hidden) open();
      else close();
    });

    // Mantém o rótulo em sincronia mesmo se o valor mudar por código.
    select.addEventListener("change", sync);

    searchEl.addEventListener("input", () => renderList(searchEl.value));

    searchEl.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (matches.length) {
          activeIndex = (activeIndex + 1) % matches.length;
          highlight();
        }
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (matches.length) {
          activeIndex = (activeIndex - 1 + matches.length) % matches.length;
          highlight();
        }
      } else if (event.key === "Enter") {
        event.preventDefault();
        choose(activeIndex);
      } else if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close();
        trigger.focus();
      }
    });

    listEl.addEventListener("click", (event) => {
      const item = event.target.closest("[data-index]");
      if (item) choose(Number(item.dataset.index));
    });

    const combo = { open, close, sync };
    select._combo = combo;
    comboRegistry.push(combo);
    sync();
    return combo;
  }

  /** Atualiza o rótulo do combobox após alterar select.value por código. */
  function syncCombo(select) {
    if (select && select._combo) select._combo.sync();
  }

  // ------------------------------------------------------------------ modais

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add("modal-open");
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = true;
    comboRegistry.forEach((combo) => combo.close());
    if (!$$(".modal").some((m) => !m.hidden)) {
      document.body.classList.remove("modal-open");
    }
  }

  /** Fecha ao clicar fora, no botão × ou com a tecla Esc. */
  function bindModalDismiss() {
    $$(".modal").forEach((modal) => {
      modal.addEventListener("click", (event) => {
        if (event.target === modal) closeModal(modal.id);
      });
    });

    $$("[data-close]").forEach((button) => {
      button.addEventListener("click", () => closeModal(button.dataset.close));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const opened = $$(".modal").filter((m) => !m.hidden).pop();
      if (opened) closeModal(opened.id);
    });
  }

  // ------------------------------------------------------------------ toast

  function toast(message, type = "info") {
    const container = document.getElementById("toasts");
    if (!container) return;

    const element = document.createElement("div");
    element.className = `toast toast-${type}`;
    element.textContent = message;
    container.appendChild(element);

    setTimeout(() => {
      element.classList.add("toast-out");
      setTimeout(() => element.remove(), 220);
    }, 2800);
  }

  // ------------------------------------------------------------------ confirmação

  /** Modal de confirmação que retorna uma Promise<boolean>. */
  function confirmDialog(message, options = {}) {
    const { title = "Confirmação", confirmLabel = "Confirmar", danger = false } = options;

    return new Promise((resolve) => {
      const titleEl = document.getElementById("confirm-title");
      const messageEl = document.getElementById("confirm-message");
      const okBtn = document.getElementById("confirm-ok");
      const cancelBtn = document.getElementById("confirm-cancel");

      titleEl.textContent = title;
      messageEl.textContent = message;
      okBtn.textContent = confirmLabel;
      okBtn.className = danger ? "btn danger" : "btn";

      function cleanup(result) {
        okBtn.removeEventListener("click", onOk);
        cancelBtn.removeEventListener("click", onCancel);
        closeModal("confirm-modal");
        resolve(result);
      }

      function onOk() {
        cleanup(true);
      }
      function onCancel() {
        cleanup(false);
      }

      okBtn.addEventListener("click", onOk);
      cancelBtn.addEventListener("click", onCancel);
      openModal("confirm-modal");
    });
  }

  // ------------------------------------------------------------------ render helpers

  function badge(text, tone = "muted") {
    return `<span class="badge badge-${tone}">${U.escapeHtml(text)}</span>`;
  }

  function emptyRow(colspan, text) {
    return `<tr><td colspan="${colspan}" class="empty">${U.escapeHtml(text)}</td></tr>`;
  }

  function emptyInline(text) {
    return `<li class="empty-inline">${U.escapeHtml(text)}</li>`;
  }

  /** Preenche o <select> com uma lista { value, label } e mantém o combobox em sincronia. */
  function fillSelect(select, items, options = {}) {
    const { emptyLabel = "Selecione", selected = "" } = options;

    const html = [`<option value="">${U.escapeHtml(emptyLabel)}</option>`];
    items.forEach((item) => {
      const extra =
        item.block != null && item.apartment != null
          ? ` data-block="${U.escapeHtml(item.block)}" data-apartment="${U.escapeHtml(item.apartment)}"`
          : "";
      html.push(
        `<option value="${item.value}"${extra}>${U.escapeHtml(item.label)}</option>`,
      );
    });

    select.innerHTML = html.join("");
    if (selected) select.value = selected;

    ensureCombo(select).sync();
  }

  /** Moradores cadastrados (ordenados por bloco/apartamento). */
  function fillResidentSelect(select, options = {}) {
    const { emptyLabel = "Selecione um morador", selected = "" } = options;
    const items = Portaria.store
      .list("residents")
      .sort(U.sortResidents)
      .map((resident) => ({
        value: resident.id,
        label: U.residentLabel(resident),
        block: resident.block,
        apartment: resident.apartment,
      }));

    fillSelect(select, items, { emptyLabel, selected });
  }

  /** Visitantes cadastrados (ordenados por nome). */
  function fillVisitorSelect(select, options = {}) {
    const { emptyLabel = "Selecione um visitante", selected = "" } = options;
    const items = Portaria.store
      .list("visitors")
      .sort(U.sortByName)
      .map((visitor) => ({ value: visitor.id, label: U.visitorLabel(visitor) }));

    fillSelect(select, items, { emptyLabel, selected });
  }

  return {
    $,
    $$,
    icon,
    syncCombo,
    openModal,
    closeModal,
    bindModalDismiss,
    toast,
    confirmDialog,
    badge,
    emptyRow,
    emptyInline,
    fillSelect,
    fillResidentSelect,
    fillVisitorSelect,
  };
})();
