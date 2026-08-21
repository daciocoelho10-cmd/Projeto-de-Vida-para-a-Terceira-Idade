/**
 * Projeto de Vida 50+ — Painel Administrativo (Google Apps Script)
 *
 * Projeto SEPARADO do backend público do site (apps-script/backend.js).
 * Não é vinculado (container-bound) à planilha — abre a planilha por ID.
 * Isso existe para não arriscar mexer nas configurações do Web App público
 * (que o site já usa em produção e não pode mudar de URL).
 *
 * LOGIN (v2 — e-mail + senha próprios do painel):
 * A primeira versão exigia login com conta Google, mas isso não funcionou
 * para um dos dois administradores (erro 404 no navegador dele). Por isso
 * o deployment agora é público (ANYONE_ANONYMOUS, sem exigir conta Google)
 * e o controle de acesso é feito inteiramente aqui dentro: e-mail + senha
 * próprios, conferidos contra a aba "Admins" da planilha.
 *
 * - Senha nunca é gravada em texto puro: só o hash SHA-256 (com salt único
 *   por pessoa) fica na planilha, nas colunas hash_senha/salt.
 * - Sessão: um token aleatório (Utilities.getUuid()) é devolvido no login
 *   e guardado pelo NAVEGADOR (localStorage) — o servidor guarda o mapa
 *   token → e-mail no CacheService (rápido, mas o limite da plataforma é
 *   6h) com um reforço no PropertiesService para durar até ~12h de verdade
 *   (ver validarSessao_).
 * - Bloqueio simples: 5 senhas erradas seguidas para o mesmo e-mail
 *   bloqueiam novas tentativas por 15 minutos.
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

const SESSAO_MAX_MS = 12 * 60 * 60 * 1000; // ~12h pedidas
const CACHE_MAX_S = 21600; // 6h — limite máximo do CacheService do Apps Script
const LOCKOUT_S = 15 * 60; // 15 minutos
const MAX_TENTATIVAS = 5;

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

function normalizarEmail_(email) {
  return String(email || "").trim().toLowerCase();
}

// ==================== SENHA (hash + salt) ====================

/**
 * sha256(senha + "|" + salt) em hexadecimal minúsculo. Precisa bater
 * exatamente com o algoritmo usado para gerar as senhas provisórias
 * iniciais (script fora do Apps Script, mesmo formato de entrada).
 */
function calcularHash_(senha, salt) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, senha + "|" + salt, Utilities.Charset.UTF_8);
  return bytes.map(function (b) {
    const v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? "0" + v : v;
  }).join("");
}

function gerarSalt_() {
  return Utilities.getUuid();
}

// ==================== ADMINS (allowlist + credenciais) ====================

function buscarAdminAtivo_(email) {
  const alvo = normalizarEmail_(email);
  if (!alvo) return null;
  const admins = sheetToJson(SHEET_ADMINS);
  const encontrado = admins.find(function (a) {
    return normalizarEmail_(a.email) === alvo && isAdminAtivo(a.status);
  });
  return encontrado || null;
}

// ==================== TENTATIVAS / BLOQUEIO ====================

function estaBloqueado_(email) {
  const cache = CacheService.getScriptCache();
  return !!cache.get("bloqueado:" + normalizarEmail_(email));
}

function registrarTentativaFalha_(email) {
  const cache = CacheService.getScriptCache();
  const chave = "tentativas:" + normalizarEmail_(email);
  const atual = (parseInt(cache.get(chave), 10) || 0) + 1;
  cache.put(chave, String(atual), LOCKOUT_S);
  if (atual >= MAX_TENTATIVAS) {
    cache.put("bloqueado:" + normalizarEmail_(email), "1", LOCKOUT_S);
  }
}

function limparTentativas_(email) {
  const cache = CacheService.getScriptCache();
  const alvo = normalizarEmail_(email);
  cache.remove("tentativas:" + alvo);
  cache.remove("bloqueado:" + alvo);
}

// ==================== SESSÃO (token) ====================
// CacheService é rápido mas tem limite de 6h (é o máximo permitido pela
// plataforma). Para durar até ~12h como pedido, guardamos também a data de
// emissão no PropertiesService (sem expiração automática) e conferimos a
// idade manualmente — se o cache "esqueceu" mas ainda não passou de 12h,
// a sessão é revalidada e recolocada no cache.

function criarSessao_(email) {
  const token = Utilities.getUuid();
  const agora = Date.now();
  CacheService.getScriptCache().put("sessao:" + token, email, CACHE_MAX_S);
  PropertiesService.getScriptProperties().setProperty("sessao:" + token, JSON.stringify({ email: email, emitidoEm: agora }));
  return token;
}

function validarSessao_(token) {
  if (!token) return null;

  const cache = CacheService.getScriptCache();
  const doCache = cache.get("sessao:" + token);
  if (doCache) return doCache;

  const props = PropertiesService.getScriptProperties();
  const bruto = props.getProperty("sessao:" + token);
  if (!bruto) return null;

  let dados;
  try {
    dados = JSON.parse(bruto);
  } catch (e) {
    props.deleteProperty("sessao:" + token);
    return null;
  }

  if (Date.now() - dados.emitidoEm > SESSAO_MAX_MS) {
    props.deleteProperty("sessao:" + token);
    return null;
  }

  // Cache expirou (>6h) mas sessão ainda vale — repõe para acelerar as
  // próximas checagens.
  cache.put("sessao:" + token, dados.email, CACHE_MAX_S);
  return dados.email;
}

function encerrarSessao_(token) {
  if (!token) return;
  CacheService.getScriptCache().remove("sessao:" + token);
  PropertiesService.getScriptProperties().deleteProperty("sessao:" + token);
}

/**
 * Toda função chamada pelo cliente (google.script.run) que mexe ou lê dado
 * sensível PRECISA passar por aqui primeiro — a tela mostrada no navegador
 * não impede, por si só, que alguém chame uma função do servidor
 * diretamente pelo console.
 */
function exigirSessaoValida_(token) {
  const email = validarSessao_(token);
  if (!email) throw new Error("Sessão expirada. Faça login novamente.");

  const admin = buscarAdminAtivo_(email);
  if (!admin) throw new Error("Acesso não autorizado.");

  return admin;
}

// ==================== PÁGINA (doGet) ====================
// Sempre serve a mesma página; o JavaScript do lado do navegador decide se
// mostra a tela de login, a tela de trocar senha ou o painel, com base no
// token guardado no localStorage (ver Index.html).

function doGet(e) {
  return HtmlService.createHtmlOutputFromFile("Index")
    .setTitle("Painel Admin — Projeto de Vida 50+")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

// ==================== API — LOGIN / SESSÃO ====================

const MENSAGEM_LOGIN_INVALIDO = "E-mail ou senha incorretos.";

function login(email, senha) {
  const alvo = normalizarEmail_(email);

  if (!alvo || !senha) {
    return { sucesso: false, mensagem: MENSAGEM_LOGIN_INVALIDO };
  }

  if (estaBloqueado_(alvo)) {
    return { sucesso: false, mensagem: "Muitas tentativas erradas. Tente novamente em 15 minutos." };
  }

  const admin = buscarAdminAtivo_(alvo);
  if (!admin || !admin.hash_senha || !admin.salt) {
    registrarTentativaFalha_(alvo);
    return { sucesso: false, mensagem: MENSAGEM_LOGIN_INVALIDO };
  }

  const hashCalculado = calcularHash_(String(senha), admin.salt);
  if (hashCalculado !== admin.hash_senha) {
    registrarTentativaFalha_(alvo);
    return { sucesso: false, mensagem: MENSAGEM_LOGIN_INVALIDO };
  }

  limparTentativas_(alvo);
  const token = criarSessao_(admin.email);

  return {
    sucesso: true,
    token: token,
    nome: admin.nome || admin.email,
    precisaTrocarSenha: isAtivo(admin.senha_provisoria),
  };
}

function validarToken(token) {
  const email = validarSessao_(token);
  if (!email) return { valido: false };

  const admin = buscarAdminAtivo_(email);
  if (!admin) return { valido: false };

  return {
    valido: true,
    nome: admin.nome || admin.email,
    precisaTrocarSenha: isAtivo(admin.senha_provisoria),
  };
}

function logout(token) {
  encerrarSessao_(token);
  return { status: "success" };
}

/**
 * Define uma senha nova (mínimo 8 caracteres) — usada tanto para cumprir a
 * troca obrigatória da senha provisória quanto, no futuro, se algum admin
 * quiser trocar a própria senha por vontade própria.
 */
function trocarSenha(token, novaSenha) {
  const admin = exigirSessaoValida_(token);

  const senha = String(novaSenha || "");
  if (senha.length < 8) {
    throw new Error("A nova senha precisa ter pelo menos 8 caracteres.");
  }

  const novoSalt = gerarSalt_();
  const novoHash = calcularHash_(senha, novoSalt);

  const sheet = getSheet(SHEET_ADMINS);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const colHash = headers.indexOf("hash_senha") + 1;
  const colSalt = headers.indexOf("salt") + 1;
  const colProv = headers.indexOf("senha_provisoria") + 1;

  if (!colHash || !colSalt || !colProv) {
    throw new Error('Colunas de senha não encontradas na aba "Admins".');
  }

  sheet.getRange(admin.__linha, colHash).setValue(novoHash);
  sheet.getRange(admin.__linha, colSalt).setValue(novoSalt);
  sheet.getRange(admin.__linha, colProv).setValue(false);

  return { status: "success" };
}

// ==================== API — CONTEÚDOS ====================

function listarConteudos(token) {
  exigirSessaoValida_(token);
  const conteudos = sheetToJson(SHEET_CONTEUDOS);
  return conteudos.filter(function (item) {
    return String(item.tipo_item) === "conteudo_informativo";
  });
}

function adicionarConteudo(token, dados) {
  exigirSessaoValida_(token);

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

function atualizarConteudo(token, dados) {
  exigirSessaoValida_(token);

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
function alternarPublicado(token, linha, ativo) {
  exigirSessaoValida_(token);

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
function excluirConteudo(token, linha) {
  exigirSessaoValida_(token);

  const l = parseInt(linha, 10);
  if (!l) throw new Error("Linha inválida.");

  const sheet = getSheet(SHEET_CONTEUDOS);
  sheet.deleteRow(l);
  return { status: "success" };
}

// ==================== API — ESTATÍSTICAS ====================
// Só números agregados — nunca nome, e-mail ou telefone de ninguém.

function obterEstatisticas(token) {
  exigirSessaoValida_(token);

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
  Logger.log("=== Teste Painel Admin — Projeto de Vida 50+ (login próprio) ===");
  try {
    const ss = getSpreadsheet();
    Logger.log("Conexão OK. Nome da planilha: " + ss.getName());

    const admins = sheetToJson(SHEET_ADMINS);
    Logger.log("Admins cadastrados: " + admins.length);

    const luciano = buscarAdminAtivo_("diretoriaadmlotus@gmail.com");
    Logger.log("Luciano encontrado e ativo? " + !!luciano + " | tem hash/salt? " + !!(luciano && luciano.hash_senha && luciano.salt));

    const dacio = buscarAdminAtivo_("coelhodacio007@gmail.com");
    Logger.log("Dácio encontrado e ativo? " + !!dacio + " | tem hash/salt? " + !!(dacio && dacio.hash_senha && dacio.salt));

    const estranho = buscarAdminAtivo_("alguem-de-fora@gmail.com");
    Logger.log("Estranho encontrado? " + !!estranho + " (esperado: false)");

    const conteudos = sheetToJson(SHEET_CONTEUDOS);
    Logger.log("Conteúdos na planilha: " + conteudos.length);
  } catch (e) {
    Logger.log("Erro: " + e.toString());
  }
}
