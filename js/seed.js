/* Dados fictícios da demo.
   Nomes, telefones, documentos e placas são inventados.
   As datas são relativas ao momento em que a demo é aberta, então o painel
   sempre mostra movimento "de hoje". */

let counter = 0;
function id(prefix) {
  counter += 1;
  return `demo-${prefix}-${counter}`;
}

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const RESIDENTS = [
  ["Mariana Alves Costa", "1", "11", "proprietario"],
  ["Rafael Nogueira", "1", "23", "inquilino"],
  ["Beatriz Fontes", "1", "42", "proprietario"],
  ["Carlos Eduardo Lima", "2", "12", "proprietario"],
  ["Juliana Prado", "2", "31", "inquilino"],
  ["Thiago Moreira", "2", "54", "proprietario"],
  ["Ana Clara Ribeiro", "3", "14", "proprietario"],
  ["Pedro Henrique Duarte", "3", "22", "inquilino"],
  ["Luíza Barbosa", "3", "33", "proprietario"],
  ["Fernando Siqueira", "4", "21", "proprietario"],
  ["Camila Teixeira", "4", "44", "inquilino"],
  ["Gustavo Rezende", "5", "13", "proprietario"],
  ["Patrícia Monteiro", "5", "32", "proprietario"],
  ["Lucas Ferraz", "5", "51", "inquilino"],
  ["Renata Carvalho", "6", "24", "proprietario"],
  ["Bruno Tavares", "6", "41", "proprietario"],
  ["Helena Vasconcelos", "7", "11", "proprietario"],
  ["Diego Antunes", "7", "34", "inquilino"],
  ["Sofia Mendes", "8", "23", "proprietario"],
  ["Marcelo Pinheiro", "8", "52", "proprietario"],
  ["Larissa Campos", "9", "12", "inquilino"],
  ["Otávio Brandão", "9", "43", "proprietario"],
];

// [índice do morador, placa, modelo, cor, tipo]
const VEHICLES = [
  [0, "FRT2B41", "Onix", "Prata", "Carro"],
  [1, "GKD7C19", "CG 160", "Vermelha", "Moto"],
  [3, "EQP4H72", "Corolla", "Preto", "Carro"],
  [5, "HBA1J08", "HB20", "Branco", "Carro"],
  [6, "DMS9F35", "Compass", "Cinza", "Carro"],
  [9, "FWL3A66", "Hilux", "Branca", "Caminhonete"],
  [11, "GTZ8E24", "Kwid", "Laranja", "Carro"],
  [12, "CXN5D90", "T-Cross", "Azul", "Carro"],
  [14, "JRM2G13", "Fazer 250", "Preta", "Moto"],
  [15, "ELV6K57", "Gol", "Branco", "Carro"],
  [16, "FPA7B82", "Renegade", "Verde", "Carro"],
  [18, "HQS4C31", "Fiorino", "Branca", "Van"],
  [19, "GBN9H46", "Civic", "Grafite", "Carro"],
];

// [nome, documento, telefone, placa]
const VISITORS = [
  ["Roberto Cunha", "41.882.305-7", "11987650011", "FXT1A23"],
  ["Elaine Soares", "38.104.772-1", "11976540022", ""],
  ["Técnico Netlar (Vinícius)", "52.330.918-4", "11965430033", "GHM3D58"],
  ["Daniela Freitas", "29.667.140-X", "11954320044", ""],
  ["Entregador iFood (Kauã)", "", "11943210055", "JKP7E91"],
  ["Márcio Gentil", "47.221.059-3", "11932100066", "EWR2C44"],
  ["Priscila Amaral", "33.908.416-2", "11921090077", ""],
  ["Eletricista Jorge", "45.716.283-0", "11910980088", "FDS8B17"],
  ["Viviane Castro", "36.540.127-6", "11998870099", ""],
  ["Leandro Bastos", "50.193.664-8", "11987760100", "GRN5F02"],
];

// [visitante, morador, finalidade, horas atrás, status]
const VISITS = [
  [0, 0, "Visita", 0.4, "inside"],
  [2, 5, "Serviço", 1.2, "inside"],
  [4, 10, "Entrega", 0.1, "authorized"],
  [7, 13, "Manutenção", 2.5, "inside"],
  [1, 3, "Visita", 3.1, "left"],
  [3, 8, "Visita", 5.6, "left"],
  [6, 16, "Visita", 0.05, "authorized"],
  [9, 19, "Visita", 7.8, "left"],
  [5, 11, "Serviço", 26, "left"],
  [0, 0, "Visita", 30, "left"],
  [8, 20, "Visita", 49, "left"],
  [4, 2, "Entrega", 52, "left"],
  [2, 14, "Serviço", 74, "left"],
  [1, 3, "Visita", 98, "left"],
  [7, 6, "Manutenção", 121, "left"],
  [3, 8, "Visita", 145, "left"],
];

// [morador, transportadora, rastreio, descrição, horas atrás, entregue?]
const PACKAGES = [
  [2, "Correios", "QB482915730BR", "Caixa pequena", 0.6, false],
  [4, "Mercado Livre", "MEL4471029", "Envelope", 1.8, false],
  [7, "Amazon", "TBA30922817", "Caixa média", 3.3, false],
  [12, "Shopee", "BR2398471652", "Pacote plástico", 4.9, false],
  [17, "Loggi", "LG8812043", "Caixa grande", 6.2, false],
  [0, "Correios", "QH119033487BR", "Envelope", 20, true],
  [9, "Amazon", "TBA30877120", "Caixa pequena", 28, true],
  [15, "Mercado Livre", "MEL4409915", "Caixa média", 50, true],
  [20, "Jadlog", "JD77104398", "Caixa grande", 73, true],
];

export function createSeed() {
  counter = 0;
  const now = Date.now();
  const ago = (hours) => Math.round(now - hours * HOUR);

  const residents = RESIDENTS.map(([name, block, apartment, type], index) => {
    const first = name.split(" ")[0].toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");
    const created = now - (90 - index * 3) * DAY;
    return {
      id: id("res"),
      name,
      block,
      apartment,
      type,
      phone: `119${String(81000000 + index * 137731).slice(0, 8)}`,
      email: index % 3 === 0 ? "" : `${first}.bl${block}@exemplo.com`,
      notes: index === 6 ? "Prefere contato por WhatsApp." : "",
      createdAt: created,
      updatedAt: created,
    };
  });

  const vehicles = VEHICLES.map(([residentIndex, plate, model, color, type]) => {
    const created = residents[residentIndex].createdAt + HOUR;
    return {
      id: id("veh"),
      residentId: residents[residentIndex].id,
      plate,
      model,
      color,
      type,
      notes: "",
      createdAt: created,
      updatedAt: created,
    };
  });

  const visitors = VISITORS.map(([name, document, phone, plate], index) => {
    const created = now - (30 - index * 2) * DAY;
    return {
      id: id("vis"),
      name,
      document,
      phone,
      plate,
      notes: "",
      createdAt: created,
      updatedAt: created,
    };
  });

  const visits = VISITS.map(([visitorIndex, residentIndex, purpose, hours, status]) => {
    const visitor = visitors[visitorIndex];
    const resident = residents[residentIndex];
    const authorizedAt = ago(hours);
    const enteredAt = status === "authorized" ? null : authorizedAt + 4 * MIN;
    const leftAt = status === "left" ? enteredAt + (40 + (hours % 5) * 25) * MIN : null;
    return {
      id: id("vst"),
      visitorId: visitor.id,
      visitorName: visitor.name,
      visitorPlate: visitor.plate,
      residentId: resident.id,
      residentName: resident.name,
      block: resident.block,
      apartment: resident.apartment,
      purpose,
      notes: "",
      status,
      authorizedAt,
      enteredAt,
      leftAt,
      createdAt: authorizedAt,
      updatedAt: leftAt || enteredAt || authorizedAt,
    };
  });

  const packages = PACKAGES.map(
    ([residentIndex, carrier, tracking, description, hours, delivered]) => {
      const resident = residents[residentIndex];
      const receivedAt = ago(hours);
      const deliveredAt = delivered ? receivedAt + 5 * HOUR : null;
      return {
        id: id("pkg"),
        carrier,
        tracking,
        description,
        notes: "",
        residentId: resident.id,
        residentName: resident.name,
        block: resident.block,
        apartment: resident.apartment,
        status: delivered ? "delivered" : "pending",
        receivedAt,
        deliveredAt,
        deliveredTo: delivered ? resident.name : "",
        createdAt: receivedAt,
        updatedAt: deliveredAt || receivedAt,
      };
    },
  );

  return { version: 3, residents, vehicles, visitors, visits, packages };
}
