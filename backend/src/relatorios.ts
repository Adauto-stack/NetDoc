import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import pool from "./db";

export const RELATORIOS = {
  "inventario-pontos": {
    titulo: "Inventário de pontos de rede",
    extensao: "xlsx",
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  },
  "laudos-certificacao": {
    titulo: "Laudos de certificação consolidados",
    extensao: "pdf",
    mime: "application/pdf",
  },
  "mapa-portas-switches": {
    titulo: "Mapa de portas dos switches",
    extensao: "pdf",
    mime: "application/pdf",
  },
  "memorial-descritivo": {
    titulo: "Memorial descritivo do projeto",
    extensao: "pdf",
    mime: "application/pdf",
  },
} as const;

export type TipoRelatorio = keyof typeof RELATORIOS;

interface Local {
  id: string;
  nome: string;
  andar: string;
  descricao: string | null;
}

interface Rack {
  id: string;
  nome: string;
  localId: string | null;
  local: string;
  andar: string;
  tamanhoU: number;
  temperatura: string | null;
}

interface Switch {
  id: string;
  nome: string;
  modelo: string;
  rackId: string;
  rack: string;
  local: string;
  andar: string;
  ip: string;
  uplink: string;
  portasTotal: number;
  status: string;
}

interface PatchPanel {
  id: string;
  nome: string;
  rackId: string;
  rack: string;
  local: string;
  andar: string;
  portasTotal: number;
  categoria: string;
}

interface Ponto {
  id: string;
  nome: string;
  localId: string | null;
  local: string;
  andar: string;
  patchPanelId: string | null;
  patchPanel: string | null;
  rackPatchPanel: string | null;
  portaPP: number | null;
  switchId: string | null;
  switch: string | null;
  rackSwitch: string | null;
  portaSW: number | null;
  categoria: string;
  status: string;
}

interface Teste {
  id: string;
  pontoId: string;
  norma: string;
  next: string;
  atenuacao: string;
  data: string;
  tecnico: string;
  resultado: "PASS" | "FAIL";
  local: string;
  andar: string;
  categoria: string;
}

interface DadosRelatorio {
  locais: Local[];
  racks: Rack[];
  switches: Switch[];
  patchPanels: PatchPanel[];
  pontos: Ponto[];
  testes: Teste[];
}

export interface ArquivoRelatorio {
  nomeArquivo: string;
  mime: string;
  conteudo: Buffer;
}

export async function carregarDadosRelatorios(): Promise<DadosRelatorio> {
  const [locais, racks, switches, patchPanels, pontos, testes] = await Promise.all([
    pool.query<Local>(
      "SELECT id::text, nome, andar, descricao FROM locais WHERE ativo = true ORDER BY andar, nome",
    ),
    pool.query<Rack>(
      `SELECT r.id::text, r.nome,
        CASE WHEN l.ativo THEN r.local_id::text END AS "localId",
        COALESCE(l.nome, 'Não Atribuído') AS local, COALESCE(l.andar, '—') AS andar,
        r.tamanho_u AS "tamanhoU", r.temperatura::text
       FROM racks r LEFT JOIN locais l ON l.id = r.local_id AND l.ativo = true
       ORDER BY l.andar NULLS LAST, l.nome NULLS LAST, r.nome`,
    ),
    pool.query<Switch>(
      `SELECT s.id::text, s.nome, s.modelo, s.rack_id::text AS "rackId", r.nome AS rack,
        COALESCE(l.nome, 'Não Atribuído') AS local, COALESCE(l.andar, '—') AS andar,
        host(s.ip) AS ip, s.uplink,
        s.portas_total AS "portasTotal", s.status
       FROM switches s JOIN racks r ON r.id = s.rack_id
       LEFT JOIN locais l ON l.id = r.local_id AND l.ativo = true
       ORDER BY l.andar NULLS LAST, l.nome NULLS LAST, r.nome, s.nome`,
    ),
    pool.query<PatchPanel>(
      `SELECT p.id::text, p.nome, p.rack_id::text AS "rackId", r.nome AS rack,
        COALESCE(l.nome, 'Não Atribuído') AS local, COALESCE(l.andar, '—') AS andar,
        p.portas_total AS "portasTotal", p.categoria
       FROM patch_panels p JOIN racks r ON r.id = p.rack_id
       LEFT JOIN locais l ON l.id = r.local_id AND l.ativo = true
       ORDER BY l.andar NULLS LAST, l.nome NULLS LAST, r.nome, p.nome`,
    ),
    pool.query<Ponto>(
      `SELECT p.id::text, p.nome,
        CASE WHEN l.ativo THEN p.local_id::text END AS "localId",
        COALESCE(l.nome, 'Não Atribuído') AS local, COALESCE(l.andar, '—') AS andar,
        p.patch_panel_id::text AS "patchPanelId", pp.nome AS "patchPanel",
        rpp.nome AS "rackPatchPanel", p.porta_pp AS "portaPP",
        p.switch_id::text AS "switchId", s.nome AS switch, rs.nome AS "rackSwitch",
        p.porta_sw AS "portaSW", p.categoria, p.status
       FROM pontos_rede p
       LEFT JOIN locais l ON l.id = p.local_id AND l.ativo = true
       LEFT JOIN patch_panels pp ON pp.id = p.patch_panel_id
       LEFT JOIN racks rpp ON rpp.id = pp.rack_id
       LEFT JOIN switches s ON s.id = p.switch_id
       LEFT JOIN racks rs ON rs.id = s.rack_id
       ORDER BY l.andar, l.nome, p.nome`,
    ),
    pool.query<Teste>(
      `SELECT t.laudo AS id, p.nome AS "pontoId", t.norma, t.next_db::text AS next,
        t.atenuacao_db::text AS atenuacao, t.data_teste::text AS data, t.tecnico,
        t.resultado, COALESCE(l.nome, 'Não Atribuído') AS local,
        COALESCE(l.andar, '—') AS andar, p.categoria
       FROM testes_certificacao t
       JOIN pontos_rede p ON p.id = t.ponto_id
       LEFT JOIN locais l ON l.id = p.local_id AND l.ativo = true
       ORDER BY t.data_teste DESC, t.laudo`,
    ),
  ]);
  return {
    locais: locais.rows,
    racks: racks.rows,
    switches: switches.rows,
    patchPanels: patchPanels.rows,
    pontos: pontos.rows,
    testes: testes.rows,
  };
}

function dataAtual() {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "long",
    timeZone: "America/Fortaleza",
  }).format(new Date());
}

function dataFormatada(value: string) {
  if (!value) return "Não informado";
  const parts = value.slice(0, 10).split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
}

function rotulo<T extends string>(value: T | null | undefined) {
  return value?.trim() || "Não informado";
}

function ultimoTestePorPonto(testes: Teste[]) {
  const mapa = new Map<string, Teste>();
  for (const teste of testes) {
    const atual = mapa.get(teste.pontoId);
    if (!atual || teste.data > atual.data) mapa.set(teste.pontoId, teste);
  }
  return mapa;
}

function workbookHeader(sheet: ExcelJS.Worksheet, width: number) {
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = `A1:${String.fromCharCode(64 + width)}1`;
  const header = sheet.getRow(1);
  header.height = 28;
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF10213D" } };
  header.alignment = { vertical: "middle", wrapText: true };
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber > 1) {
      row.alignment = { vertical: "top", wrapText: true };
      if (rowNumber % 2 === 0) {
        row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
      }
    }
  });
}

function fitColumns(sheet: ExcelJS.Worksheet, minimum = 12, maximum = 42) {
  sheet.columns.forEach((column) => {
    let longest = minimum;
    column.eachCell?.({ includeEmpty: false }, (cell) => {
      longest = Math.max(longest, String(cell.value ?? "").length + 2);
    });
    column.width = Math.min(maximum, longest);
  });
}

async function inventarioXlsx(data: DadosRelatorio): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "NetDocs";
  workbook.created = new Date();
  const latest = ultimoTestePorPonto(data.testes);
  const geral = workbook.addWorksheet("Inventário geral");
  geral.addRow([
    "Código do ponto", "Nome ou identificação", "Local", "Andar", "Rack associado",
    "Patch Panel", "Porta do Patch Panel", "Switch associado", "Porta do Switch",
    "Categoria do cabo", "Status do ponto", "Resultado da certificação",
    "Data da última certificação", "Observações",
  ]);
  for (const point of data.pontos) {
    const test = latest.get(point.nome);
    geral.addRow([
      point.nome,
      point.nome,
      point.local,
      point.andar,
      point.rackPatchPanel && point.rackSwitch && point.rackPatchPanel === point.rackSwitch
        ? point.rackPatchPanel
        : `Patch panel: ${point.rackPatchPanel ?? "Não informado"}; switch: ${point.rackSwitch ?? "Não informado"}`,
      point.patchPanel ?? "Não informado",
      point.portaPP ?? "Não informada",
      point.switch ?? "Não informado",
      point.portaSW ?? "Não informada",
      point.categoria,
      point.status,
      test?.resultado ?? "Não testado",
      test ? dataFormatada(test.data) : "Não informado",
      "Não informado",
    ]);
  }
  workbookHeader(geral, 14);
  fitColumns(geral);

  const resumo = workbook.addWorksheet("Resumo");
  const pass = [...latest.values()].filter((test) => test.resultado === "PASS").length;
  const fail = [...latest.values()].filter((test) => test.resultado === "FAIL").length;
  const associacoes = data.pontos.filter((point) => point.patchPanelId && point.switchId).length;
  const summaryRows: [string, string | number][] = [
    ["Indicador", "Quantidade"],
    ["Total de pontos cadastrados", data.pontos.length],
    ["Pontos com conexão documentada", associacoes],
    ["Pontos sem conexão documentada", data.pontos.length - associacoes],
    ["Pontos ativos", data.pontos.filter((point) => point.status === "Ativo").length],
    ["Pontos inativos", data.pontos.filter((point) => point.status === "Inativo").length],
    ["Pontos certificados (último resultado PASS)", pass],
    ["Pontos reprovados (último resultado FAIL)", fail],
    ["Pontos ainda não testados", data.pontos.filter((point) => !latest.has(point.nome)).length],
  ];
  summaryRows.forEach((row) => resumo.addRow(row));
  workbookHeader(resumo, 2);
  fitColumns(resumo);

  const distribuicao = workbook.addWorksheet("Distribuição por local");
  distribuicao.addRow(["Local", "Andar", "Quantidade de pontos"]);
  const grupos = new Map<string, { local: string; andar: string; total: number }>();
  for (const point of data.pontos) {
    const key = `${point.localId}:${point.andar}`;
    const group = grupos.get(key) ?? { local: point.local, andar: point.andar, total: 0 };
    group.total += 1;
    grupos.set(key, group);
  }
  [...grupos.values()]
    .sort((a, b) => a.andar.localeCompare(b.andar) || a.local.localeCompare(b.local))
    .forEach((group) => distribuicao.addRow([group.local, group.andar, group.total]));
  workbookHeader(distribuicao, 3);
  fitColumns(distribuicao);

  return Buffer.from(await workbook.xlsx.writeBuffer());
}

function addPdfPageNumbering(doc: PDFKit.PDFDocument) {
  const range = doc.bufferedPageRange();
  for (let index = range.start; index < range.start + range.count; index += 1) {
    doc.switchToPage(index);
    const page = doc.page;
    doc.fontSize(8).fillColor("#64748b")
      .text(`NetDocs · E.E.E.P. Rita Aguiar Barbosa · ${index + 1}/${range.count}`,
        page.margins.left, page.height - page.margins.bottom + 12,
        { width: page.width - page.margins.left - page.margins.right, align: "center", lineBreak: false });
  }
}

async function criarPdf(
  layout: "portrait" | "landscape",
  construir: (doc: PDFKit.PDFDocument) => void,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      layout,
      margins: { top: 48, bottom: 52, left: 48, right: 48 },
      bufferPages: true,
      info: { Title: "NetDocs - documentação técnica", Author: "NetDocs" },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("error", reject);
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    try {
      construir(doc);
      addPdfPageNumbering(doc);
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

function tituloSecao(doc: PDFKit.PDFDocument, titulo: string) {
  if (doc.y > doc.page.height - doc.page.margins.bottom - 58) doc.addPage();
  doc.moveDown(0.7);
  doc.font("Helvetica-Bold").fontSize(13).fillColor("#10213d").text(titulo);
  doc.moveDown(0.25);
  doc.strokeColor("#2563eb").lineWidth(1).moveTo(doc.page.margins.left, doc.y)
    .lineTo(doc.page.width - doc.page.margins.right, doc.y).stroke();
  doc.moveDown(0.55);
  doc.font("Helvetica").fontSize(9).fillColor("#1e293b");
}

function paragrafo(doc: PDFKit.PDFDocument, text: string) {
  doc.font("Helvetica").fontSize(9).fillColor("#1e293b").text(text, { lineGap: 3 });
  doc.moveDown(0.4);
}

function item(doc: PDFKit.PDFDocument, label: string, value: string | number) {
  doc.font("Helvetica-Bold").fontSize(9).fillColor("#10213d").text(`${label}: `, { continued: true });
  doc.font("Helvetica").fillColor("#1e293b").text(String(value));
}

function capa(doc: PDFKit.PDFDocument, titulo: string, responsavel: string) {
  doc.moveDown(5);
  doc.font("Helvetica-Bold").fontSize(16).fillColor("#2563eb")
    .text("E.E.E.P. RITA AGUIAR BARBOSA", { align: "center" });
  doc.moveDown(2);
  doc.fontSize(23).fillColor("#10213d").text(titulo, { align: "center" });
  doc.moveDown(1.5);
  doc.font("Helvetica").fontSize(11).fillColor("#475569")
    .text("Documentação da infraestrutura de cabeamento estruturado", { align: "center" });
  doc.moveDown(4);
  item(doc, "Projeto", "Não informado no cadastro");
  item(doc, "Gerado em", dataAtual());
  item(doc, "Responsável pela geração", rotulo(responsavel));
  doc.addPage();
}

function laudosPdf(data: DadosRelatorio, responsavel: string) {
  return criarPdf("portrait", (doc) => {
    capa(doc, "Laudos de Certificação de Cabeamento Estruturado", responsavel);
    tituloSecao(doc, "1. Apresentação");
    paragrafo(doc, "Este documento consolida exclusivamente os registros de certificação cadastrados no NetDocs. Não são criados resultados, medições ou evidências que não estejam registrados no banco.");
    paragrafo(doc, "Os dados disponíveis representam registros inseridos no sistema. A existência de um registro não substitui a apresentação do laudo original nem comprova, por si só, a execução física do teste.");

    tituloSecao(doc, "2. Resumo dos resultados");
    const pass = data.testes.filter((test) => test.resultado === "PASS").length;
    const fail = data.testes.filter((test) => test.resultado === "FAIL").length;
    const tested = pass + fail;
    const untested = data.pontos.filter((point) => !data.testes.some((test) => test.pontoId === point.nome)).length;
    item(doc, "Quantidade total de testes", data.testes.length);
    item(doc, "Testes aprovados", pass);
    item(doc, "Testes reprovados", fail);
    item(doc, "Pontos sem teste registrado", untested);
    item(doc, "Percentual de aprovação nos testes realizados", tested ? `${((pass / tested) * 100).toFixed(1)}%` : "Não disponível (nenhum teste registrado)");

    tituloSecao(doc, "3. Resultados detalhados");
    if (!data.testes.length) {
      paragrafo(doc, "Nenhum teste de certificação está cadastrado. Os campos técnicos permanecem sem informação; não há resultados a consolidar.");
    }
    for (const test of data.testes) {
      if (doc.y > doc.page.height - doc.page.margins.bottom - 135) doc.addPage();
      doc.font("Helvetica-Bold").fontSize(10).fillColor("#10213d").text(test.id);
      item(doc, "Ponto / local / andar", `${test.pontoId} · ${test.local} · ${test.andar}`);
      item(doc, "Data / norma / categoria", `${dataFormatada(test.data)} · ${test.norma} · ${test.categoria}`);
      item(doc, "NEXT / atenuação", `${test.next} dB / ${test.atenuacao} dB`);
      item(doc, "Técnico / resultado", `${test.tecnico} / ${test.resultado}`);
      item(doc, "Observações / referência ao laudo original", "Não cadastradas");
      doc.moveDown(0.45);
    }

    tituloSecao(doc, "4. Conclusão");
    if (!data.testes.length) {
      paragrafo(doc, "A infraestrutura ainda não possui testes registrados no sistema. A certificação dos pontos permanece pendente.");
    } else {
      paragrafo(doc, `${fail} teste(s) possuem resultado FAIL registrado e requerem análise técnica. ${untested} ponto(s) não possuem teste registrado.`);
      paragrafo(doc, "O NetDocs não armazena referência a anexos de laudos nem comprovação de certificação física; esses itens não podem ser afirmados neste documento.");
    }
  });
}

function switchMapPdf(data: DadosRelatorio, responsavel: string) {
  return criarPdf("landscape", (doc) => {
    capa(doc, "Mapa de Portas dos Switches", responsavel);
    const totalPorts = data.switches.reduce((sum, device) => sum + device.portasTotal, 0);
    const documentedPorts = data.pontos.length;
    tituloSecao(doc, "1. Resumo da infraestrutura");
    item(doc, "Switches cadastrados", data.switches.length);
    item(doc, "Portas totais cadastradas", totalPorts);
    item(doc, "Portas com associação documentada", documentedPorts);
    item(doc, "Portas sem associação registrada", Math.max(0, totalPorts - documentedPorts));
    paragrafo(doc, "Ausência de associação não significa que uma porta esteja fisicamente livre ou funcionando.");

    if (!data.switches.length) {
      tituloSecao(doc, "2. Mapeamento individual");
      paragrafo(doc, "Nenhum switch está cadastrado.");
    }
    for (const device of data.switches) {
      doc.addPage();
      tituloSecao(doc, `2. Mapeamento · ${device.nome}`);
      item(doc, "Fabricante", "Não informado");
      item(doc, "Modelo", device.modelo);
      item(doc, "Local / andar / rack", `${device.local} / ${device.andar} / ${device.rack}`);
      item(doc, "IP / uplink / status", `${device.ip} / ${device.uplink} / ${device.status}`);
      item(doc, "Portas totais", device.portasTotal);
      doc.moveDown(0.5);

      const byPort = new Map<number, Ponto>();
      for (const point of data.pontos) {
        if (point.switchId === device.id && point.portaSW !== null) byPort.set(point.portaSW, point);
      }
      doc.font("Helvetica-Bold").fontSize(9).fillColor("#10213d").text("Painel frontal — associação documentada");
      doc.moveDown(0.35);
      const columns = 12;
      const cellWidth = 48;
      const cellHeight = 24;
      for (let start = 1; start <= device.portasTotal; start += columns) {
        if (doc.y + cellHeight > doc.page.height - doc.page.margins.bottom - 20) doc.addPage();
        const rowY = doc.y;
        for (let offset = 0; offset < columns && start + offset <= device.portasTotal; offset += 1) {
          const portNumber = start + offset;
          const point = byPort.get(portNumber);
          const color = point?.status === "Defeito" ? "#dc2626" : point ? "#2563eb" : "#64748b";
          const x = doc.page.margins.left + offset * (cellWidth + 3);
          doc.roundedRect(x, rowY, cellWidth, cellHeight, 3).fill(color);
          doc.fillColor("#ffffff").fontSize(8).text(String(portNumber), x, rowY + 7, { width: cellWidth, align: "center" });
        }
        doc.y = rowY + cellHeight + 5;
      }
      doc.moveDown(0.45);
      doc.font("Helvetica").fontSize(8).fillColor("#1e293b")
        .text("Azul: ponto associado · Cinza: sem associação · Vermelho: ponto com status Defeito registrado.");
      doc.moveDown(0.5);

      const rows = [...Array(device.portasTotal).keys()].map((zero) => {
        const portNumber = zero + 1;
        const point = byPort.get(portNumber);
        const patch = point?.patchPanelId
          ? data.patchPanels.find((entry) => entry.id === point.patchPanelId)
          : undefined;
        return [
          String(portNumber),
          point ? (point.status === "Defeito" ? "Atenção: defeito registrado" : "Associação documentada") : "Sem associação registrada",
          point?.nome ?? "Não informado",
          patch ? `${patch.nome} · porta ${point?.portaPP ?? "não informada"}` : "Não informado",
          "Não informado",
        ];
      });
      doc.font("Helvetica-Bold").fontSize(8).fillColor("#10213d")
        .text("Porta     Estado da documentação                     Ponto                 Patch panel / porta                    Observações");
      doc.moveDown(0.25);
      for (const row of rows) {
        if (doc.y > doc.page.height - doc.page.margins.bottom - 18) doc.addPage();
        doc.font("Helvetica").fontSize(7.5).fillColor("#1e293b")
          .text(`${(row[0] ?? "").padStart(3, " ")}      ${row[1]}      ${row[2]}      ${row[3]}      ${row[4]}`, { lineBreak: false });
      }
    }

    doc.addPage();
    tituloSecao(doc, "3. Resumo por local");
    const byLocal = new Map<string, Switch[]>();
    for (const device of data.switches) {
      const key = `${device.local} · ${device.andar}`;
      const rows = byLocal.get(key) ?? [];
      rows.push(device);
      byLocal.set(key, rows);
    }
    if (!byLocal.size) paragrafo(doc, "Não há switches cadastrados por local.");
    for (const [location, devices] of byLocal) {
      doc.font("Helvetica-Bold").fontSize(10).fillColor("#10213d").text(location);
      for (const device of devices) {
        const documented = data.pontos.filter((point) => point.switchId === device.id).length;
        item(doc, device.nome, `${documented}/${device.portasTotal} portas com associação documentada; ${device.portasTotal - documented} sem associação`);
      }
    }
  });
}

function desenharNo(
  doc: PDFKit.PDFDocument,
  texto: string,
  x: number,
  y: number,
  largura: number,
  fundo: string,
  textoCor = "#10213d",
) {
  doc.font("Helvetica").fontSize(8);
  const altura = alturaNo(doc, texto, largura);
  doc.save();
  doc.roundedRect(x, y, largura, altura, 5).fillAndStroke(fundo, "#2563eb");
  doc.fillColor(textoCor).text(texto, x + 8, y + 6, { width: largura - 16, align: "center" });
  doc.restore();
  return altura;
}

function alturaNo(doc: PDFKit.PDFDocument, texto: string, largura: number) {
  doc.font("Helvetica").fontSize(8);
  return Math.max(32, doc.heightOfString(texto, { width: largura - 16, align: "center" }) + 12);
}

function desenharLigacao(doc: PDFKit.PDFDocument, x1: number, y1: number, x2: number, y2: number) {
  doc.save();
  doc.strokeColor("#60a5fa").lineWidth(1.2).moveTo(x1, y1).lineTo(x2, y2).stroke();
  doc.restore();
}

function separarEquipamentos(doc: PDFKit.PDFDocument, local: Local, rack: Rack, equipamentos: string[]) {
  const largura = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const localLargura = Math.min(330, largura - 20);
  const rackLargura = Math.min(270, largura - 30);
  const larguraNo = (largura - 18) / 2;
  const yEscola = 88;
  const alturaEscola = alturaNo(doc, "E.E.E.P. Rita Aguiar Barbosa", 190);
  const alturaLocal = alturaNo(doc, `${local.nome} · ${local.andar}`, localLargura);
  const alturaRack = alturaNo(doc, `Rack ${rack.nome} · ${rack.tamanhoU} U`, rackLargura);
  const inicio = yEscola + alturaEscola + 28 + alturaLocal + 28 + alturaRack + 38;
  const limite = doc.page.height - doc.page.margins.bottom - 34;
  const linhas: string[][] = [];
  for (let index = 0; index < equipamentos.length; index += 2) {
    linhas.push(equipamentos.slice(index, index + 2));
  }
  const paginas: string[][] = [];
  let pagina: string[] = [];
  let y = inicio;
  for (const linha of linhas) {
    const altura = Math.max(38, ...linha.map((texto) => alturaNo(doc, texto, larguraNo)));
    if (pagina.length && y + altura > limite) {
      paginas.push(pagina);
      pagina = [];
      y = inicio;
    }
    pagina.push(...linha);
    y += altura + 14;
  }
  if (pagina.length) paginas.push(pagina);
  return paginas.length ? paginas : [[]];
}

function diagramaLocal(doc: PDFKit.PDFDocument, local: Local, rack?: Rack, equipamentos: string[] = []) {
  const x = doc.page.margins.left;
  const largura = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const centro = x + largura / 2;
  const escolaLargura = 190;
  const localLargura = Math.min(330, largura - 20);
  const rackLargura = Math.min(270, largura - 30);
  const yEscola = 88;
  const alturaEscola = desenharNo(doc, "E.E.E.P. Rita Aguiar Barbosa", centro - escolaLargura / 2, yEscola, escolaLargura, "#10213d", "#ffffff");
  const yLocal = yEscola + alturaEscola + 28;
  const alturaLocal = desenharNo(doc, `${local.nome} · ${local.andar}`, centro - localLargura / 2, yLocal, localLargura, "#dbeafe");
  desenharLigacao(doc, centro, yEscola + alturaEscola, centro, yLocal);

  if (!rack) {
    doc.font("Helvetica").fontSize(9).fillColor("#475569")
      .text("Nenhum rack cadastrado neste local; não há dados para detalhar equipamentos.", x, yLocal + alturaLocal + 24, { width: largura, align: "center" });
    return;
  }

  const yRack = yLocal + alturaLocal + 30;
  const alturaRack = desenharNo(doc, `Rack ${rack.nome} · ${rack.tamanhoU} U`, centro - rackLargura / 2, yRack, rackLargura, "#bfdbfe");
  desenharLigacao(doc, centro, yLocal + alturaLocal, centro, yRack);

  const larguraNo = (largura - 18) / 2;
  const alturaNo = 38;
  const alturaLinha = 14;
  const yEquipamentos = yRack + alturaRack + 38;
  if (!equipamentos.length) {
    doc.font("Helvetica").fontSize(9).fillColor("#475569")
      .text("Nenhum equipamento cadastrado neste rack.", x, yEquipamentos, { width: largura, align: "center" });
    return;
  }

  const centroEsquerda = x + larguraNo / 2;
  const centroDireita = x + larguraNo + 18 + larguraNo / 2;
  const alturasLinhas: number[] = [];
  for (let index = 0; index < equipamentos.length; index += 2) {
    const linha = equipamentos.slice(index, index + 2);
    doc.font("Helvetica").fontSize(8);
    alturasLinhas.push(Math.max(alturaNo, ...linha.map((texto) =>
      doc.heightOfString(texto, { width: larguraNo - 16, align: "center" }) + 12,
    )));
  }
  desenharLigacao(doc, centro, yRack + alturaRack, centro, yEquipamentos - 14);
  if (equipamentos.length > 1) {
    desenharLigacao(doc, centroEsquerda, yEquipamentos - 14, centroDireita, yEquipamentos - 14);
  }
  let y = yEquipamentos;
  for (let index = 0; index < equipamentos.length; index += 2) {
    const linha = equipamentos.slice(index, index + 2);
    const altura = alturasLinhas[index / 2] ?? alturaNo;
    for (let coluna = 0; coluna < linha.length; coluna += 1) {
      const noX = coluna === 0 ? x : x + larguraNo + 18;
      const noCentro = noX + larguraNo / 2;
      desenharLigacao(doc, noCentro, y - alturaLinha, noCentro, y);
      desenharNo(doc, linha[coluna] ?? "", noX, y, larguraNo, "#eff6ff");
    }
    y += altura + alturaLinha;
  }
}

function memorialPdf(data: DadosRelatorio, responsavel: string) {
  return criarPdf("portrait", (doc) => {
    capa(doc, "Memorial Descritivo do Projeto de Cabeamento Estruturado", responsavel);
    tituloSecao(doc, "1. Introdução");
    paragrafo(doc, "Este memorial descreve os registros de infraestrutura atualmente mantidos no NetDocs, ferramenta de documentação da E.E.E.P. Rita Aguiar Barbosa.");
    paragrafo(doc, "A organização e identificação dos pontos, racks e equipamentos facilita a consulta e a manutenção dos registros existentes.");

    tituloSecao(doc, "2. Objetivos");
    paragrafo(doc, "Documentar pontos de rede, racks, switches e patch panels; registrar os relacionamentos cadastrados; manter os resultados de teste informados no sistema; apoiar a consulta técnica da infraestrutura.");

    tituloSecao(doc, "3. Caracterização da infraestrutura");
    item(doc, "Locais", data.locais.length);
    item(doc, "Racks", data.racks.length);
    item(doc, "Switches", data.switches.length);
    item(doc, "Patch panels", data.patchPanels.length);
    item(doc, "Pontos de rede", data.pontos.length);
    for (const local of data.locais) {
      const racks = data.racks.filter((rack) => rack.localId === local.id);
      const points = data.pontos.filter((point) => point.localId === local.id);
      doc.moveDown(0.2);
      item(doc, `${local.nome} · ${local.andar}`, `${racks.length} rack(s), ${points.length} ponto(s); ${rotulo(local.descricao)}`);
    }

    tituloSecao(doc, "4. Organização do cabeamento");
    const categories = [...new Set(data.pontos.map((point) => point.categoria))];
    item(doc, "Categorias cadastradas", categories.length ? categories.join(", ") : "Não informado");
    paragrafo(doc, "Pontos e portas de patch panel/switch são relacionados conforme os registros do banco. A ausência de associação cadastrada não comprova estado físico da instalação.");
    for (const point of data.pontos) {
      paragrafo(doc, `${point.nome}: ${point.local} (${point.andar}) · ${point.patchPanel ?? "Patch Panel não informado"}, porta ${point.portaPP ?? "não informada"} → ${point.switch ?? "Switch não informado"}, porta ${point.portaSW ?? "não informada"}.`);
    }

    tituloSecao(doc, "5. Normas e referências técnicas");
    const standards = [...new Set(data.testes.map((test) => test.norma))];
    item(doc, "Normas registradas em testes", standards.length ? standards.join(", ") : "Nenhuma");
    paragrafo(doc, "As versões das normas não estão registradas nos cadastros. A existência de uma norma em um laudo não comprova conformidade geral com ANSI/TIA-568, ANSI/TIA-606, ANSI/TIA-569 ou ABNT NBR 14565.");

    tituloSecao(doc, "6. Topologia da rede");
    paragrafo(doc, "As linhas representam apenas a hierarquia de local e rack cadastrada; não indicam conexões físicas entre equipamentos. As ligações documentadas entre portas são listadas na seção de organização do cabeamento.");
    if (!data.locais.length) paragrafo(doc, "Não há locais cadastrados para compor a topologia.");
    for (const local of data.locais) {
      const racks = data.racks.filter((rack) => rack.localId === local.id);
      if (!racks.length) {
        doc.addPage();
        doc.font("Helvetica-Bold").fontSize(11).fillColor("#10213d")
          .text(`Topologia documentada · ${local.nome}`);
        diagramaLocal(doc, local);
      }
      for (const rack of racks) {
        const devices = [
          ...data.switches.filter((device) => device.rackId === rack.id).map((device) => `Switch ${device.nome}`),
          ...data.patchPanels.filter((device) => device.rackId === rack.id).map((device) => `Patch panel ${device.nome}`),
        ];
        const paginas = separarEquipamentos(doc, local, rack, devices);
        paginas.forEach((equipamentos, index) => {
          doc.addPage();
          doc.font("Helvetica-Bold").fontSize(11).fillColor("#10213d")
            .text(`Topologia documentada · ${local.nome}${paginas.length > 1 ? ` · parte ${index + 1}` : ""}`);
          diagramaLocal(doc, local, rack, equipamentos);
        });
      }
    }

    tituloSecao(doc, "7. Certificação e testes");
    item(doc, "Testes registrados", data.testes.length);
    item(doc, "Pontos sem teste registrado", data.pontos.filter((point) => !data.testes.some((test) => test.pontoId === point.nome)).length);
    paragrafo(doc, "O banco guarda registros de resultados identificados como PASS/FAIL. O NetDocs não armazena anexos nem distingue testes lógicos/simulações de medições físicas; nenhuma simulação é tratada como certificação física.");

    tituloSecao(doc, "8. Considerações finais");
    paragrafo(doc, "Este documento reflete somente os dados cadastrados na data de geração. Campos sem origem no banco permanecem identificados como não informados; recomenda-se manter os cadastros e registros de teste atualizados.");

    tituloSecao(doc, "9. Anexos");
    item(doc, "Inventário de pontos", "Disponível na versão XLSX do relatório");
    item(doc, "Mapa de portas", "Disponível no relatório específico de switches");
    item(doc, "Diagramas e registros complementares", "Não há anexos adicionais cadastrados");
  });
}

export async function gerarRelatorio(
  tipo: TipoRelatorio,
  responsavel: string,
): Promise<ArquivoRelatorio> {
  const data = await carregarDadosRelatorios();
  const definition = RELATORIOS[tipo];
  const timestamp = new Date().toISOString().slice(0, 10);
  const fileName = `${tipo}-${timestamp}.${definition.extensao}`;
  let conteudo: Buffer;
  switch (tipo) {
    case "inventario-pontos":
      conteudo = await inventarioXlsx(data);
      break;
    case "laudos-certificacao":
      conteudo = await laudosPdf(data, responsavel);
      break;
    case "mapa-portas-switches":
      conteudo = await switchMapPdf(data, responsavel);
      break;
    case "memorial-descritivo":
      conteudo = await memorialPdf(data, responsavel);
      break;
  }
  return { nomeArquivo: fileName, mime: definition.mime, conteudo };
}

export function validarTipoRelatorio(value: string): value is TipoRelatorio {
  return Object.prototype.hasOwnProperty.call(RELATORIOS, value);
}

export async function resumoRelatorios() {
  const result = await pool.query(
    `SELECT
      (SELECT count(*)::int FROM pontos_rede) AS pontos,
      (SELECT count(*)::int FROM switches) AS switches,
      (SELECT count(*)::int FROM testes_certificacao) AS testes,
      (SELECT count(*)::int FROM racks) AS racks`,
  );
  return result.rows[0] as { pontos: number; switches: number; testes: number; racks: number };
}
