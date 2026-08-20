/**
 * Projeto de Vida 50+ — Backend (Google Apps Script)
 * Banco de dados: Google Sheets ("Banco de dados")
 * Planilha: https://docs.google.com/spreadsheets/d/1dxmhyBUyEdnTDNLXH_LLRy1gorib8Ofpd9qLADfbj7E/edit
 *
 * Contrato usado pelo index.html (não mudar sem atualizar o front também):
 *   GET  <SCRIPT_URL>                 -> { status:'success', data:[ {conteudo...}, ... ] }
 *   POST <SCRIPT_URL> (text/plain, body = JSON)
 *        { acao:'cadastrar_usuario', nome, contato, data_nascimento, interesses, aceita_comunic }
 *        -> { status:'success' } ou { status:'error', message }
 */

// ==================== CONFIGURAÇÕES ====================
const SPREADSHEET_ID = "1dxmhyBUyEdnTDNLXH_LLRy1gorib8Ofpd9qLADfbj7E";
const SHEET_CONTEUDOS = "Conteúdos";
const SHEET_USUARIOS = "Usuários";

// ==================== UTILS & HELPERS ====================
// (Padrão testado no projeto de referência OdontoSys — resolve as pegadinhas
// clássicas do Sheets: checkbox preenchendo a grade, datas viradas em Date, etc.)

function getSpreadsheet() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function getSheet(sheetName) {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  return sheet;
}

/**
 * Linha "vazia de verdade": só células em branco ou checkbox desmarcado.
 * (Coluna "ativo" é checkbox e preenche a grade inteira com FALSE até a
 * linha 1000, então não dá para confiar só no getDataRange.)
 */
function isRowEmpty(row) {
  return row.every(function (cell) { return cell === "" || cell === false; });
}

/**
 * Converte os dados de uma aba em lista de objetos {cabecalho: valor}.
 */
function sheetToJson(sheetName) {
  const sheet = getSheet(sheetName);
  const range = sheet.getDataRange();
  const values = range.getValues();

  if (values.length === 0) return [];

  const headers = values[0];
  const data = [];

  for (let i = 1; i < values.length; i++) {
    if (isRowEmpty(values[i])) continue;
    const row = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = normalizarCelula(values[i][j]);
    }
    data.push(row);
  }

  return data;
}

/**
 * Normaliza uma célula vinda do Sheets: objeto Date vira texto no formato
 * certo (o JSON serializaria em ISO, o que quebraria a exibição). Célula de
 * "só hora" o Sheets grava como Date ancorado em 30/12/1899 (ano <= 1900).
 */
function normalizarCelula(v) {
  if (!(v instanceof Date)) return v;
  if (v.getFullYear() <= 1900) {
    return Utilities.formatDate(v, "America/Manaus", "HH:mm");
  }
  return Utilities.formatDate(v, "America/Manaus", "dd/MM/yyyy");
}

/**
 * Adiciona uma linha na primeira posição realmente livre da aba
 * (não usa appendRow porque a coluna de checkbox "ativo" faz o Sheets achar
 * que a grade toda até a linha 1000 já tem conteúdo).
 */
function addRow(sheetName, data) {
  const sheet = getSheet(sheetName);
  const range = sheet.getDataRange();
  const values = range.getValues();
  const keys = Object.keys(data);

  if (values.length === 0 || isRowEmpty(values[0])) {
    sheet.getRange(1, 1, 1, keys.length).setValues([keys]);
    sheet.getRange(2, 1, 1, keys.length).setValues([keys.map(function (k) { return data[k]; })]);
    return { status: "success" };
  }

  const headers = values[0];
  const row = headers.map(function (h) {
    return data[h] !== undefined ? data[h] : "";
  });

  let lastRow = 1;
  for (let i = 1; i < values.length; i++) {
    if (!isRowEmpty(values[i])) lastRow = i + 1;
  }

  sheet.getRange(lastRow + 1, 1, 1, row.length).setValues([row]);
  return { status: "success" };
}

/**
 * Próximo id numérico sequencial (coluna "id") de uma aba.
 */
function proximoIdNumerico(sheetName) {
  const registros = sheetToJson(sheetName);
  let maior = 0;
  registros.forEach(function (r) {
    const n = parseInt(r.id, 10);
    if (!isNaN(n) && n > maior) maior = n;
  });
  return maior + 1;
}

/**
 * Data de hoje no formato dd/mm/aaaa (fuso America/Manaus).
 */
function hojeBR() {
  return Utilities.formatDate(new Date(), "America/Manaus", "dd/MM/yyyy");
}

/**
 * Interpreta o valor da coluna "ativo" (pode vir como booleano do checkbox
 * ou como texto "TRUE"/"FALSE").
 */
function isAtivo(v) {
  return v === true || String(v).toUpperCase() === "TRUE";
}

function jsonOutput(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ==================== ENDPOINTS HTTP ====================

/**
 * GET: devolve os conteúdos publicados (tipo_item = conteudo_informativo,
 * ativo = true) para a grade da página inicial.
 */
function doGet(e) {
  try {
    const conteudos = sheetToJson(SHEET_CONTEUDOS);

    const publicados = conteudos
      .filter(function (item) {
        return String(item.tipo_item) === "conteudo_informativo" && isAtivo(item.ativo);
      })
      .map(function (item) {
        // Alias: a coluna na planilha se chama "texto_completo", mas o
        // front (obterConteudo) procura por "conteudo"/"texto"/"corpo".
        item.conteudo = item.texto_completo || item.conteudo || "";
        return item;
      });

    return jsonOutput({ status: "success", data: publicados });
  } catch (error) {
    return jsonOutput({ status: "error", message: error.toString() });
  }
}

/**
 * POST: cadastro de usuário (formulário completo ou newsletter — o front
 * usa a mesma ação "cadastrar_usuario" para os dois).
 */
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const acao = data.acao || "";

    if (acao === "cadastrar_usuario") {
      return jsonOutput(handleCadastrarUsuario(data));
    }

    return jsonOutput({ status: "error", message: "Ação não reconhecida." });
  } catch (error) {
    return jsonOutput({ status: "error", message: error.toString() });
  }
}

function handleCadastrarUsuario(data) {
  const nome = String(data.nome || "").trim();
  const contato = String(data.contato || "").trim();

  if (!nome || !contato) {
    return { status: "error", message: "Nome e contato (e-mail ou WhatsApp) são obrigatórios." };
  }

  // A aba "Usuários" tem colunas separadas de telefone/email; o front manda
  // um único campo "contato" (o usuário escolhe email ou WhatsApp).
  const ehEmail = contato.indexOf("@") !== -1;

  const usuario = {
    id: proximoIdNumerico(SHEET_USUARIOS),
    nome: nome,
    telefone: ehEmail ? "" : contato,
    email: ehEmail ? contato : "",
    data_nascimento: data.data_nascimento || "",
    interesses: data.interesses || "Geral",
    data_registo: hojeBR(),
    aceita_comunicacoes: data.aceita_comunic === true || data.aceita_comunic === "true",
    ativo: true,
  };

  addRow(SHEET_USUARIOS, usuario);
  return { status: "success", message: "Cadastro realizado com sucesso." };
}

// ==================== TESTE (rodar manualmente no editor) ====================

function testarAPI() {
  Logger.log("=== Teste Projeto de Vida 50+ ===");
  try {
    const ss = getSpreadsheet();
    Logger.log("Conexão OK. Nome da planilha: " + ss.getName());
    const conteudos = sheetToJson(SHEET_CONTEUDOS);
    Logger.log("Conteúdos lidos: " + conteudos.length);
    const usuarios = sheetToJson(SHEET_USUARIOS);
    Logger.log("Usuários lidos: " + usuarios.length);
  } catch (e) {
    Logger.log("Erro: " + e.toString());
  }
}
