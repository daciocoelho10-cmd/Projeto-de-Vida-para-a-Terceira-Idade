/**
 * Projeto de Vida 50+ — Painel Administrativo (Google Apps Script)
 *
 * Projeto SEPARADO do backend público do site (apps-script/backend.js).
 * Não é vinculado (container-bound) à planilha — abre a planilha por ID.
 * Isso existe para não arriscar mexer nas configurações do Web App público
 * (que o site já usa em produção e não pode mudar de URL).
 *
 * Login: o deployment exige conta Google ("Qualquer pessoa com Conta do
 * Google"), executando como o dono do projeto (Luciano). A autorização de
 * quem pode ENTRAR de fato é controlada aqui dentro, pela aba "Admins" da
 * planilha (allowlist por e-mail) — não pelo Google.
 */

// ==================== CONFIGURAÇÕES ====================
const SPREADSHEET_ID = "1dxmhyBUyEdnTDNLXH_LLRy1gorib8Ofpd9qLADfbj7E";
const SHEET_CONTEUDOS = "Conteúdos";
const SHEET_USUARIOS = "Usuários";
const SHEET_ADMINS = "Admins";

const CATEGORIAS_VALIDAS = [
  "Alimentação Saudável",
  "Exercícios Físicos",
  "Saúde Mental",
  "Prevenção de Doenças",
  "Qualidade de Vida",
  "Vida Social e Bem-Estar",
  "Empreendedorismo e Investimentos Financeiros",
];

// ==================== HELPERS DE PLANILHA ====================
// (mesmo padrão usado no backend público — duplicado aqui de propósito,
// projeto separado não compartilha código com o outro)

function getSpreadsheet() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function getSheet(sheetName) {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) sheet = ss.insertSheet(sheetName);
  return sheet;
}

function isRowEmpty(row) {
  return row.every(function (cell) { return cell === "" || cell === false; });
}

function sheetToJson(sheetName) {
  const sheet = getSheet(sheetName);
  const values = sheet.getDataRange().getValues();
  if (values.length === 0) return [];

  const headers = values[0];
  const data = [];
  for (let i = 1; i < values.length; i++) {
    if (isRowEmpty(values[i])) continue;
    const row = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = normalizarCelula(values[i][j]);
    }
    row.__linha = i + 1; // linha real na planilha (1-based), útil para editar/excluir
    data.push(row);
  }
  return data;
}

function normalizarCelula(v) {
  if (!(v instanceof Date)) return v;
  if (v.getFullYear() <= 1900) return Utilities.formatDate(v, "America/Manaus", "HH:mm");
  return Utilities.formatDate(v, "America/Manaus", "dd/MM/yyyy");
}

function addRow(sheetName, data) {
  const sheet = getSheet(sheetName);
  const values = sheet.getDataRange().getValues();
  const keys = Object.keys(data);

  if (values.length === 0 || isRowEmpty(values[0])) {
    sheet.getRange(1, 1, 1, keys.length).setValues([keys]);
    sheet.getRange(2, 1, 1, keys.length).setValues([keys.map(function (k) { return data[k]; })]);
    return;
  }

  const headers = values[0];
  const row = headers.map(function (h) { return data[h] !== undefined ? data[h] : ""; });

  let lastRow = 1;
  for (let i = 1; i < values.length; i++) {
    if (!isRowEmpty(values[i])) lastRow = i + 1;
  }

  sheet.getRange(lastRow + 1, 1, 1, row.length).setValues([row]);
}

function proximoIdNumerico(sheetName) {
  const registros = sheetToJson(sheetName);
  let maior = 0;
  registros.forEach(function (r) {
    const n = parseInt(r.id, 10);
    if (!isNaN(n) && n > maior) maior = n;
  });
  return maior + 1;
}

function hojeBR() {
  return Utilities.formatDate(new Date(), "America/Manaus", "dd/MM/yyyy");
}

function isAtivo(v) {
  return v === true || String(v).toUpperCase() === "TRUE";
}

function isAdminAtivo(v) {
  return String(v || "").trim().toLowerCase() === "ativo";
}

// ==================== LOGIN / AUTORIZAÇÃO ====================

function getEmailUsuarioAtual_() {
  try {
    const email = Session.getActiveUser().getEmail();
    return email ? email.trim().toLowerCase() : "";
  } catch (e) {
    return "";
  }
}

/**
 * Confere o e-mail do usuário logado contra a aba "Admins" (colunas
 * email, nome, status). Só quem estiver com status "ativo" entra.
 */
function verificarAdmin_(email) {
  if (!email) return { autorizado: false, nome: "", email: "" };

  const admins = sheetToJson(SHEET_ADMINS);
  const encontrado = admins.find(function (a) {
    return String(a.email || "").trim().toLowerCase() === email && isAdminAtivo(a.status);
  });

  if (!encontrado) return { autorizado: false, nome: "", email: email };

  return { autorizado: true, nome: encontrado.nome || email, email: email };
}

/**
 * Toda função chamada pelo cliente (google.script.run) que mexe ou lê dado
 * sensível PRECISA passar por aqui primeiro — o HTML servido (Index vs
 * AcessoNegado) não impede, por si só, que alguém chame uma função do
 * servidor diretamente pelo console do navegador.
 */
function exigirAdmin_() {
  const email = getEmailUsuarioAtual_();
  const admin = verificarAdmin_(email);
  if (!admin.autorizado) {
    throw new Error("Acesso não autorizado. Fale com o Luciano para ser adicionado à lista de administradores.");
  }
  return admin;
}

// ==================== PÁGINA (doGet) ====================

function doGet(e) {
  const email = getEmailUsuarioAtual_();
  const admin = verificarAdmin_(email);

  const template = HtmlService.createTemplateFromFile(admin.autorizado ? "Index" : "AcessoNegado");
  template.nomeAdmin = admin.nome;
  template.emailAdmin = email;

  return template
    .evaluate()
    .setTitle("Painel Admin — Projeto de Vida 50+")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

// ==================== API — CONTEÚDOS ====================

function listarConteudos() {
  exigirAdmin_();
  const conteudos = sheetToJson(SHEET_CONTEUDOS);
  return conteudos.filter(function (item) {
    return String(item.tipo_item) === "conteudo_informativo";
  });
}

function adicionarConteudo(dados) {
  exigirAdmin_();

  const categoria = String(dados.categoria || "").trim();
  const titulo = String(dados.titulo || "").trim();

  if (!categoria || !titulo) {
    throw new Error("Categoria e título são obrigatórios.");
  }

  const conteudo = {
    id: proximoIdNumerico(SHEET_CONTEUDOS),
    tipo_item: "conteudo_informativo",
    categoria: categoria,
    titulo: titulo,
    descricao: String(dados.descricao || "").trim(),
    texto_completo: String(dados.texto_completo || "").trim(),
    imagem_url: "",
    video_url: "",
    data_publicacao: hojeBR(),
    ativo: true,
  };

  addRow(SHEET_CONTEUDOS, conteudo);
  return { status: "success" };
}

function atualizarConteudo(dados) {
  exigirAdmin_();

  const linha = parseInt(dados.__linha, 10);
  if (!linha) throw new Error("Não foi possível identificar a linha do conteúdo na planilha.");

  const sheet = getSheet(SHEET_CONTEUDOS);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

  const campos = {
    categoria: dados.categoria,
    titulo: dados.titulo,
    descricao: dados.descricao,
    texto_completo: dados.texto_completo,
  };

  Object.keys(campos).forEach(function (chave) {
    if (campos[chave] === undefined) return;
    const col = headers.indexOf(chave);
    if (col === -1) return;
    sheet.getRange(linha, col + 1).setValue(campos[chave]);
  });

  return { status: "success" };
}

/**
 * Publicar/despublicar: liga ou desliga a coluna "ativo" — o conteúdo
 * continua na planilha, só some/aparece no site.
 */
function alternarPublicado(linha, ativo) {
  exigirAdmin_();

  const l = parseInt(linha, 10);
  if (!l) throw new Error("Linha inválida.");

  const sheet = getSheet(SHEET_CONTEUDOS);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const col = headers.indexOf("ativo");
  if (col === -1) throw new Error('Coluna "ativo" não encontrada.');

  sheet.getRange(l, col + 1).setValue(ativo === true || ativo === "true");
  return { status: "success" };
}

/**
 * Excluir de verdade (diferente de despublicar): remove a linha da
 * planilha. Usado só quando o admin confirma explicitamente.
 */
function excluirConteudo(linha) {
  exigirAdmin_();

  const l = parseInt(linha, 10);
  if (!l) throw new Error("Linha inválida.");

  const sheet = getSheet(SHEET_CONTEUDOS);
  sheet.deleteRow(l);
  return { status: "success" };
}

// ==================== API — ESTATÍSTICAS ====================
// Só números agregados — nunca nome, e-mail ou telefone de ninguém.

function obterEstatisticas() {
  exigirAdmin_();

  const conteudos = sheetToJson(SHEET_CONTEUDOS).filter(function (item) {
    return String(item.tipo_item) === "conteudo_informativo";
  });

  const publicadosPorCategoria = {};
  CATEGORIAS_VALIDAS.forEach(function (c) { publicadosPorCategoria[c] = 0; });

  conteudos.forEach(function (item) {
    if (!isAtivo(item.ativo)) return;
    const cat = item.categoria || "Sem categoria";
    publicadosPorCategoria[cat] = (publicadosPorCategoria[cat] || 0) + 1;
  });

  const usuarios = sheetToJson(SHEET_USUARIOS);

  const totalCadastros = usuarios.filter(function (u) { return isAtivo(u.ativo); }).length;

  const totalAssinantesNewsletter = usuarios.filter(function (u) {
    return isAtivo(u.ativo) && isAtivo(u.aceita_comunicacoes);
  }).length;

  const cadastrosPorMes = {};
  usuarios.forEach(function (u) {
    if (!isAtivo(u.ativo)) return;
    const data = String(u.data_registo || "");
    const partes = data.split("/"); // dd/MM/yyyy
    if (partes.length !== 3) return;
    const chave = partes[1] + "/" + partes[2]; // MM/yyyy
    cadastrosPorMes[chave] = (cadastrosPorMes[chave] || 0) + 1;
  });

  return {
    publicadosPorCategoria: publicadosPorCategoria,
    totalConteudosPublicados: conteudos.filter(function (i) { return isAtivo(i.ativo); }).length,
    totalCadastros: totalCadastros,
    totalAssinantesNewsletter: totalAssinantesNewsletter,
    cadastrosPorMes: cadastrosPorMes,
  };
}

// ==================== TESTE (rodar manualmente / via clasp run) ====================

function testarPainel() {
  Logger.log("=== Teste Painel Admin — Projeto de Vida 50+ ===");
  try {
    const ss = getSpreadsheet();
    Logger.log("Conexão OK. Nome da planilha: " + ss.getName());

    const admins = sheetToJson(SHEET_ADMINS);
    Logger.log("Admins cadastrados: " + admins.length);

    const check1 = verificarAdmin_("diretoriaadmlotus@gmail.com");
    Logger.log("Luciano autorizado? " + check1.autorizado);

    const check2 = verificarAdmin_("coelhodacio007@gmail.com");
    Logger.log("Dácio autorizado? " + check2.autorizado);

    const check3 = verificarAdmin_("alguem-de-fora@gmail.com");
    Logger.log("Estranho autorizado? " + check3.autorizado + " (esperado: false)");

    const conteudos = sheetToJson(SHEET_CONTEUDOS);
    Logger.log("Conteúdos na planilha: " + conteudos.length);

    const stats = obterEstatisticasSemLogin_();
    Logger.log("Estatísticas: " + JSON.stringify(stats));
  } catch (e) {
    Logger.log("Erro: " + e.toString());
  }
}

/**
 * Versão de obterEstatisticas() sem a checagem de login, só para o teste
 * manual acima (testarPainel roda como o dono do script, sem passar pelo
 * fluxo de "usuário logado no navegador" — exigirAdmin_ ia sempre falhar).
 */
function obterEstatisticasSemLogin_() {
  const conteudos = sheetToJson(SHEET_CONTEUDOS).filter(function (item) {
    return String(item.tipo_item) === "conteudo_informativo";
  });
  return { totalConteudos: conteudos.length, publicados: conteudos.filter(function (i) { return isAtivo(i.ativo); }).length };
}
