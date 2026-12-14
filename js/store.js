/* Camada de dados — versão DEMO.
   Mesma API pública da store do app (Firestore), mas tudo fica no
   localStorage do navegador de quem visita. Nenhum dado sai da máquina.

   Na primeira visita (ou ao restaurar), carrega dados fictícios de `seed.js`.
   Exposto em Portaria.store */

import { utils } from "./utils.js";
import { createSeed } from "./seed.js";

window.Portaria = window.Portaria || {};

export const store = (function () {
  const COLLECTIONS = ["residents", "vehicles", "visitors", "visits", "packages"];
  const STORAGE_KEY = "portaria-demo:data:v1";

  const listeners = new Set();
  let errorHandler = null;
  let started = false;
  let state = emptyState();

  // ------------------------------------------------------------------ estado

  function emptyState() {
    const base = { version: 3 };
    COLLECTIONS.forEach((name) => {
      base[name] = [];
    });
    return base;
  }

  function normalize(data) {
    const base = emptyState();
    COLLECTIONS.forEach((name) => {
      base[name] = Array.isArray(data && data[name]) ? data[name] : [];
    });
    return base;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return normalize(JSON.parse(raw));
    } catch (error) {
      console.warn("Dados da demo corrompidos, recarregando os fictícios.", error);
    }
    return normalize(createSeed());
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      if (errorHandler) errorHandler({ code: "storage", error });
    }
  }

  function emit() {
    listeners.forEach((listener) => {
      try {
        listener(state);
      } catch (error) {
        console.error("Erro em listener da store:", error);
      }
    });
  }

  function commit() {
    persist();
    emit();
  }

  // ------------------------------------------------------------------ ciclo

  function start() {
    if (started) return;
    started = true;
    state = load();
    commit();
  }

  function stop() {
    started = false;
    state = emptyState();
    emit();
  }

  /** Apaga as alterações do visitante e volta aos dados fictícios. */
  function reset() {
    state = normalize(createSeed());
    commit();
  }

  // ------------------------------------------------------------------ API base

  function getState() {
    return state;
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function setErrorHandler(handler) {
    errorHandler = handler;
  }

  function list(name) {
    return Array.isArray(state[name]) ? state[name].slice() : [];
  }

  function find(name, id) {
    return state[name].find((item) => item.id === id) || null;
  }

  function add(name, data) {
    const now = Date.now();
    const item = { ...data, id: utils.createId(), createdAt: now, updatedAt: now };
    state[name] = [...state[name], item];
    commit();
    return item;
  }

  function update(name, id, data) {
    const index = state[name].findIndex((item) => item.id === id);
    if (index < 0) return null;

    const updated = { ...state[name][index], ...data, updatedAt: Date.now() };
    state[name] = state[name].map((item) => (item.id === id ? updated : item));
    commit();
    return updated;
  }

  function remove(name, id) {
    const before = state[name].length;
    state[name] = state[name].filter((item) => item.id !== id);
    if (state[name].length !== before) commit();
  }

  // ------------------------------------------------------------------ moradores

  function removeResident(id) {
    state.residents = state.residents.filter((item) => item.id !== id);
    state.vehicles = state.vehicles.filter((item) => item.residentId !== id);
    commit();
  }

  function snapshotResident(residentId) {
    const resident = find("residents", residentId);
    if (!resident) return null;
    return {
      residentId: resident.id,
      residentName: resident.name,
      block: resident.block,
      apartment: resident.apartment,
    };
  }

  function getResident(id) {
    return find("residents", id);
  }

  function hasPlaca(plate, ignoreVehicleId = "") {
    const normalized = utils.normalizePlate(plate);
    return state.vehicles.some(
      (vehicle) =>
        vehicle.id !== ignoreVehicleId &&
        utils.normalizePlate(vehicle.plate) === normalized,
    );
  }

  function vehiclesOfResident(residentId) {
    return state.vehicles.filter((vehicle) => vehicle.residentId === residentId);
  }

  // ------------------------------------------------------------------ visitantes

  function personKey(person) {
    const document = utils.onlyDigits(person.document);
    if (document) return `doc:${document}`;
    return `name:${utils.normalizeText(person.name)}`;
  }

  function upsertVisitor(data) {
    const key = personKey(data);
    const existing = state.visitors.find((item) => personKey(item) === key);

    if (existing) {
      const fill = {};
      ["document", "phone", "plate"].forEach((field) => {
        if (!existing[field] && data[field]) fill[field] = data[field];
      });
      if (Object.keys(fill).length) update("visitors", existing.id, fill);
      return existing;
    }

    return add("visitors", {
      name: String(data.name || "").trim() || "Sem nome",
      document: data.document || "",
      phone: data.phone || "",
      plate: data.plate || "",
      notes: data.notes || "",
    });
  }

  function removeVisitor(id) {
    state.visitors = state.visitors.filter((item) => item.id !== id);
    state.visits = state.visits.filter((visit) => visit.visitorId !== id);
    commit();
  }

  function getVisitor(id) {
    return find("visitors", id);
  }

  function visitsOfVisitor(visitorId) {
    return state.visits
      .filter((visit) => visit.visitorId === visitorId)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  function statsForVisitor(visitorId) {
    const visits = visitsOfVisitor(visitorId);
    return {
      count: visits.length,
      lastVisitAt: visits.length ? visits[0].createdAt : null,
      lastResidentId: visits.length ? visits[0].residentId : "",
      lastResidentName: visits.length ? visits[0].residentName : "",
    };
  }

  function visitsInside() {
    return state.visits
      .filter((visit) => visit.status === "inside")
      .sort((a, b) => (b.enteredAt || 0) - (a.enteredAt || 0));
  }

  // ------------------------------------------------------------------ manutenção

  async function wipe() {
    state = emptyState();
    commit();
  }

  function exportJson() {
    return JSON.stringify(
      { app: "portaria", exportedAt: new Date().toISOString(), data: state },
      null,
      2,
    );
  }

  async function importJson(text) {
    const parsed = JSON.parse(text);
    const data = normalize(parsed && parsed.data ? parsed.data : parsed);
    let count = 0;
    COLLECTIONS.forEach((name) => {
      data[name] = data[name].map((item) => ({ ...item, id: item.id || utils.createId() }));
      count += data[name].length;
    });
    state = data;
    commit();
    return count;
  }

  return {
    start,
    stop,
    reset,
    getState,
    subscribe,
    setErrorHandler,
    list,
    find,
    add,
    update,
    remove,
    removeResident,
    snapshotResident,
    getResident,
    hasPlaca,
    vehiclesOfResident,
    upsertVisitor,
    removeVisitor,
    getVisitor,
    visitsOfVisitor,
    statsForVisitor,
    visitsInside,
    wipe,
    exportJson,
    importJson,
  };
})();

window.Portaria.store = store;
