/**
 * CHÁ RIFA ANDRÉ LUIZ — "banco de dados" na Planilha Google
 *
 * Como usar (detalhes no README.md do repositório):
 *  1. Crie uma Planilha Google (ex.: "Chá Rifa André Luiz").
 *  2. Menu Extensões > Apps Script. Apague o conteúdo e cole este arquivo.
 *  3. Configurações do projeto (engrenagem) > Propriedades do script >
 *     adicione CHAVE_ADMIN = uma senha forte (para a página admin.html).
 *  4. Implantar > Nova implantação > Tipo "App da Web":
 *       Executar como: Eu
 *       Quem pode acessar: Qualquer pessoa
 *  5. Copie a URL (termina em /exec) e cole em config.js (SCRIPT_URL).
 *
 * PRIVACIDADE: a planilha é só sua. A página pública recebe apenas
 * o número e o primeiro nome. O contato NUNCA sai deste script,
 * exceto para quem informar a CHAVE_ADMIN na página admin.html.
 */

const ABA = "Reservas";
const TOTAL_NUMEROS = 100;
// Depois desta data/hora, ninguém mais consegue reservar pelo site
const ENCERRA_EM = new Date("2027-01-20T00:00:00-03:00");
// Como o nome aparece na página: "primeiro" (Maria), "primeiro_inicial" (Maria S.) ou "nenhum"
const EXIBIR_NOME = "primeiro_inicial";

// ------------------------------------------------------------------

function doGet(e) {
  const acao = (e && e.parameter && e.parameter.acao) || "listar";
  if (acao === "listar") return json_({ ok: true, numeros: listarPublico_() });
  return json_({ ok: false, erro: "Ação inválida." });
}

function doPost(e) {
  let dados;
  try {
    dados = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, erro: "Requisição inválida." });
  }

  switch (dados.acao) {
    case "reservar": return json_(reservar_(dados));
    case "admin":    return json_(admin_(dados));
    case "liberar":  return json_(liberar_(dados));
    default:         return json_({ ok: false, erro: "Ação inválida." });
  }
}

// ------------------------------------------------------------------

function reservar_(d) {
  if (d.site) return { ok: false, erro: "Erro de validação." }; // robô preencheu o campo oculto
  if (new Date() >= ENCERRA_EM) return { ok: false, erro: "As reservas foram encerradas." };

  const numero = parseInt(d.numero, 10);
  const nome = limpar_(d.nome, 60);
  const contato = limpar_(d.contato, 40);

  if (!(numero >= 1 && numero <= TOTAL_NUMEROS)) return { ok: false, erro: "Número inválido." };
  if (nome.length < 2) return { ok: false, erro: "Digite seu nome." };
  if (contato.replace(/\D/g, "").length < 8) return { ok: false, erro: "Digite um WhatsApp ou telefone válido." };

  // Trava para duas pessoas não pegarem o mesmo número ao mesmo tempo
  const trava = LockService.getScriptLock();
  if (!trava.tryLock(15000)) return { ok: false, erro: "Muita gente escolhendo agora. Tente de novo em instantes." };
  try {
    const aba = aba_();
    if (mapaReservas_(aba)[numero]) {
      return { ok: false, erro: "Poxa! O número " + doisDigitos_(numero) + " acabou de ser escolhido por outra pessoa. Escolha outro 🐾" };
    }
    aba.appendRow([numero, nome, contato, new Date(), false]);
    const ultima = aba.getLastRow();
    aba.getRange(ultima, 5).insertCheckboxes();
    SpreadsheetApp.flush();
    return { ok: true, nomePublico: nomePublico_(nome) };
  } finally {
    trava.releaseLock();
  }
}

function admin_(d) {
  if (!chaveOk_(d.chave)) return { ok: false, erro: "Senha incorreta." };
  const aba = aba_();
  const linhas = aba.getLastRow() > 1 ? aba.getRange(2, 1, aba.getLastRow() - 1, 5).getValues() : [];
  const registros = linhas
    .filter(function (l) { return l[0] !== "" && l[0] !== null; })
    .map(function (l) {
      return {
        numero: Number(l[0]),
        nome: String(l[1]),
        contato: String(l[2]).replace(/^'/, ""),
        data: l[3] instanceof Date ? l[3].toISOString() : String(l[3]),
        entregue: l[4] === true
      };
    })
    .sort(function (a, b) { return a.numero - b.numero; });
  return { ok: true, registros: registros };
}

function liberar_(d) {
  if (!chaveOk_(d.chave)) return { ok: false, erro: "Senha incorreta." };
  const numero = parseInt(d.numero, 10);
  const trava = LockService.getScriptLock();
  trava.waitLock(15000);
  try {
    const aba = aba_();
    const valores = aba.getRange(1, 1, aba.getLastRow(), 1).getValues();
    for (let i = valores.length - 1; i >= 1; i--) {
      if (Number(valores[i][0]) === numero) aba.deleteRow(i + 1);
    }
    return { ok: true };
  } finally {
    trava.releaseLock();
  }
}

// ------------------------------------------------------------------

function listarPublico_() {
  const mapa = mapaReservas_(aba_());
  const saida = {};
  Object.keys(mapa).forEach(function (n) { saida[n] = nomePublico_(mapa[n]); });
  return saida; // { "7": "Maria S.", ... } — sem contato!
}

function mapaReservas_(aba) {
  const mapa = {};
  if (aba.getLastRow() < 2) return mapa;
  aba.getRange(2, 1, aba.getLastRow() - 1, 2).getValues().forEach(function (l) {
    const n = Number(l[0]);
    if (n >= 1 && n <= TOTAL_NUMEROS && !mapa[n]) mapa[n] = String(l[1]);
  });
  return mapa;
}

function aba_() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  let aba = planilha.getSheetByName(ABA);
  if (!aba) {
    aba = planilha.insertSheet(ABA);
    aba.appendRow(["Número", "Nome", "Contato", "Data/hora", "Fralda + mimo entregue?"]);
    aba.setFrozenRows(1);
    aba.getRange("A1:E1").setFontWeight("bold").setBackground("#4c8c3a").setFontColor("#ffffff");
    aba.getRange("C:C").setNumberFormat("@"); // contato como texto
    aba.setColumnWidths(1, 5, 160);
  }
  return aba;
}

function nomePublico_(nome) {
  if (EXIBIR_NOME === "nenhum") return "";
  const p = String(nome).trim().split(/\s+/);
  if (EXIBIR_NOME === "primeiro" || p.length < 2) return p[0];
  return p[0] + " " + p[p.length - 1].charAt(0).toUpperCase() + ".";
}

function limpar_(v, max) {
  let s = String(v || "").replace(/[\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // impede fórmulas na planilha
  return s;
}

function chaveOk_(chave) {
  const certa = PropertiesService.getScriptProperties().getProperty("CHAVE_ADMIN");
  return !!certa && String(chave || "") === certa;
}

function doisDigitos_(n) { return n < 10 ? "0" + n : String(n); }

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Rode esta função uma vez pelo editor para criar a aba e autorizar o script. */
function configurarPlanilha() {
  aba_();
}
