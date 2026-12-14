/* Utilitários compartilhados — helpers puros, sem dependências.
   Expostos em Portaria.utils */
window.Portaria = window.Portaria || {};

export const utils = (function () {
  const BLOCKS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

  /** Apartamentos por bloco: 11-14 (térreo), 21-24, 31-34, 41-44, 51-54. */
  const APARTMENTS = (function buildApartments() {
    const list = [];
    for (let floor = 1; floor <= 5; floor += 1) {
      for (let unit = 1; unit <= 4; unit += 1) {
        list.push(`${floor}${unit}`);
      }
    }
    return list;
  })();

  const VEHICLE_TYPES = [
    "Carro",
    "Moto",
    "Caminhonete",
    "Van",
    "Caminhão",
    "Outro",
  ];

  const VISIT_PURPOSES = [
    "Visita",
    "Entrega",
    "Serviço",
    "Manutenção",
    "Outro",
  ];

  /** Gera um identificador único simples. */
  function createId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  /** Escapa texto para uso seguro em HTML. */
  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  /** Minúsculas e sem acentos — usado para buscas e comparações. */
  function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  /** Remove tudo que não for letra/número da placa. */
  function normalizePlate(value) {
    return String(value || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
  }

  /** Formata placa para exibição: ABC-1D23. */
  function formatPlate(value) {
    const n = normalizePlate(value);
    if (n.length <= 3) return n;
    return `${n.slice(0, 3)}-${n.slice(3)}`;
  }

  /** Mantém apenas dígitos. */
  function onlyDigits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  /** Formata telefone brasileiro quando possível. */
  function formatPhone(value) {
    const d = onlyDigits(value);
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return String(value || "");
  }

  function formatDateTime(ts) {
    if (!ts) return "-";
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ts));
  }

  function formatDate(ts) {
    if (!ts) return "-";
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(ts));
  }

  function formatTime(ts) {
    if (!ts) return "-";
    return new Intl.DateTimeFormat("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ts));
  }

  /** Texto relativo simples ("há 5 min"). */
  function timeAgo(ts) {
    if (!ts) return "-";
    const diff = Date.now() - ts;
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "agora";
    if (minutes < 60) return `há ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `há ${hours} h`;
    const days = Math.floor(hours / 24);
    return `há ${days} d`;
  }

  /** Evita executar a função a cada tecla digitada. */
  function debounce(fn, wait = 200) {
    let timer;
    return function debounced(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  /** Dispara o download de um arquivo de texto. */
  function download(filename, text, type = "application/json") {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  /** Rótulo amigável de um morador. */
  function residentLabel(resident) {
    if (!resident) return "-";
    return `${resident.name} — Bl ${resident.block} / Apto ${resident.apartment}`;
  }

  /** Rótulo amigável de um visitante (nome + documento, se houver). */
  function visitorLabel(visitor) {
    if (!visitor) return "-";
    return visitor.document ? `${visitor.name} — ${visitor.document}` : visitor.name;
  }

  /** Ordena por bloco e depois apartamento. */
  function sortResidents(a, b) {
    if (String(a.block) !== String(b.block)) {
      return String(a.block).localeCompare(String(b.block), "pt-BR", {
        numeric: true,
      });
    }
    return String(a.apartment).localeCompare(String(b.apartment), "pt-BR", {
      numeric: true,
    });
  }

  /** Ordena pessoas por nome. */
  function sortByName(a, b) {
    return String(a.name).localeCompare(String(b.name), "pt-BR", {
      sensitivity: "base",
    });
  }

  /**
   * Interpreta um termo de busca de localização (bloco + apartamento).
   * Aceita "8 14", "8-14", "8/14", "8.14", "8,14", "814" e "bl 8 apto 14".
   * Devolve { block, apartment } (em dígitos) ou null se não for localização.
   */
  function parseLocation(value) {
    const cleaned = normalizeText(value).replace(
      /\b(bloco|bl|apto|apt|apartamento|ap|casa|torre|unidade|unid)\b\.?/g,
      " ",
    );
    const compact = cleaned.replace(/[^0-9a-z]+/g, " ").trim();
    const tokens = compact.split(/\s+/).filter(Boolean);

    if (tokens.length === 2 && tokens.every((t) => /^\d+$/.test(t))) {
      return {
        block: String(Number(tokens[0])),
        apartment: String(Number(tokens[1])),
      };
    }

    const joined = compact.replace(/\D/g, "");
    if (tokens.length === 1 && /^\d{3}$/.test(joined)) {
      return {
        block: String(Number(joined.slice(0, 1))),
        apartment: String(Number(joined.slice(1))),
      };
    }

    return null;
  }

  /** True quando o termo digitado corresponde a este bloco/apartamento. */
  function matchesLocation(value, block, apartment) {
    const parsed = parseLocation(value);
    if (!parsed) return false;
    if (block == null || apartment == null || block === "" || apartment === "") {
      return false;
    }
    return (
      String(Number(block)) === parsed.block &&
      String(Number(apartment)) === parsed.apartment
    );
  }

  return {
    BLOCKS,
    APARTMENTS,
    VEHICLE_TYPES,
    VISIT_PURPOSES,
    createId,
    escapeHtml,
    normalizeText,
    normalizePlate,
    formatPlate,
    onlyDigits,
    formatPhone,
    formatDateTime,
    formatDate,
    formatTime,
    timeAgo,
    debounce,
    download,
    residentLabel,
    visitorLabel,
    sortResidents,
    sortByName,
    parseLocation,
    matchesLocation,
  };
})();

window.Portaria.utils = utils;
