/* Chá Rifa André Luiz — lógica da página */
(function () {
  "use strict";

  const CFG = window.RIFA_CONFIG || {};
  const URL_API = (CFG.SCRIPT_URL || "").trim();
  const MODO_DEMO = !URL_API;
  const TOTAL = 100;

  // Posição das casinhas no cartaz (pixels da imagem original 1024 x 1536)
  const IMG_W = 1024, IMG_H = 1536;
  const COLS = [[37,133],[139,232],[236,330],[336,427],[432,523],[529,618],[623,712],[717,805],[810,897],[902,988]];
  const ROWS = [[720,770],[775,825],[830,879],[885,934],[940,989],[994,1043],[1049,1096],[1101,1148],[1153,1199],[1204,1251]];

  const $ = (s) => document.querySelector(s);
  const pad = (n) => String(n).padStart(2, "0");

  const estado = {
    ocupados: {},                                  // { "7": "Maria S." }
    meus: new Set(JSON.parse(localStorage.getItem("rifa-meus") || "[]")),
    numeroAtual: null,
    carregando: false
  };

  // ---------------- Montagem da grade ----------------
  const grade = $("#grade");
  const celulas = [];
  for (let i = 0; i < TOTAL; i++) {
    const n = i + 1;
    const [x0, x1] = COLS[i % 10];
    const [y0, y1] = ROWS[Math.floor(i / 10)];
    const b = document.createElement("button");
    b.type = "button";
    b.className = "cel livre";
    b.dataset.n = n;
    b.style.left = (x0 / IMG_W * 100) + "%";
    b.style.top = (y0 / IMG_H * 100) + "%";
    b.style.width = ((x1 - x0) / IMG_W * 100) + "%";
    b.style.height = ((y1 - y0) / IMG_H * 100) + "%";
    b.setAttribute("aria-label", "Número " + pad(n) + " — livre");
    b.addEventListener("click", () => aoClicar(n));
    grade.appendChild(b);
    celulas[n] = b;
  }

  function desenhar() {
    let qtd = 0;
    for (let n = 1; n <= TOTAL; n++) {
      const b = celulas[n];
      const nome = estado.ocupados[n];
      if (nome !== undefined) {
        qtd++;
        b.className = "cel ocupado" + (estado.meus.has(n) ? " meu" : "");
        b.innerHTML = '<span class="n">' + pad(n) + '</span><span class="nm"></span>';
        b.querySelector(".nm").textContent = nome || "";
        b.setAttribute("aria-label", "Número " + pad(n) + " — escolhido" + (nome ? " por " + nome : ""));
      } else if (b.classList.contains("pendente")) {
        // mantém a animação enquanto envia
      } else {
        b.className = "cel livre";
        b.textContent = "";
        b.setAttribute("aria-label", "Número " + pad(n) + " — livre");
      }
    }
    $("#qtd-escolhidos").textContent = qtd;
    $("#qtd-livres").textContent = TOTAL - qtd;
    $("#barra").style.width = (qtd / TOTAL * 100) + "%";
  }

  // ---------------- Comunicação com o Google ----------------
  function demoLer() { return JSON.parse(localStorage.getItem("rifa-demo") || "{}"); }
  function demoGravar(d) { localStorage.setItem("rifa-demo", JSON.stringify(d)); }
  function nomePublico(nome) {
    const p = String(nome).trim().split(/\s+/);
    return p.length > 1 ? p[0] + " " + p[p.length - 1][0].toUpperCase() + "." : p[0];
  }

  async function listar() {
    if (MODO_DEMO) {
      const d = demoLer(), r = {};
      Object.keys(d).forEach((k) => (r[k] = nomePublico(d[k].nome)));
      return { ok: true, numeros: r };
    }
    const resp = await fetch(URL_API + "?acao=listar&t=" + Date.now(), { cache: "no-store" });
    return resp.json();
  }

  async function reservar(dados) {
    if (MODO_DEMO) {
      await new Promise((r) => setTimeout(r, 500));
      const d = demoLer();
      if (d[dados.numero]) return { ok: false, erro: "Esse número acabou de ser escolhido por outra pessoa." };
      d[dados.numero] = { nome: dados.nome, contato: dados.contato, data: new Date().toISOString() };
      demoGravar(d);
      return { ok: true, nomePublico: nomePublico(dados.nome) };
    }
    // text/plain evita a verificação CORS "preflight", que o Apps Script não aceita
    const resp = await fetch(URL_API, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(Object.assign({ acao: "reservar" }, dados))
    });
    return resp.json();
  }

  async function atualizar(silencioso) {
    if (estado.carregando) return;
    estado.carregando = true;
    if (!silencioso) status("Atualizando…");
    try {
      const r = await listar();
      if (!r.ok) throw new Error(r.erro || "Falha ao carregar");
      estado.ocupados = r.numeros || {};
      // esquece números "meus" que foram liberados pelo organizador
      estado.meus.forEach((n) => { if (estado.ocupados[n] === undefined) estado.meus.delete(n); });
      localStorage.setItem("rifa-meus", JSON.stringify([...estado.meus]));
      localStorage.setItem("rifa-cache", JSON.stringify(estado.ocupados));
      desenhar();
      status("Atualizado às " + new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    } catch (e) {
      status("Sem conexão — mostrando a última versão salva.");
    } finally {
      estado.carregando = false;
    }
  }

  // ---------------- Interação ----------------
  const dlg = $("#dlg-reserva");
  const form = $("#form-reserva");
  const erroEl = $("#dlg-erro");

  function aoClicar(n) {
    const nome = estado.ocupados[n];
    if (nome !== undefined) {
      toast(estado.meus.has(n)
        ? "🦁 O número " + pad(n) + " é seu! Boa sorte!"
        : "🐾 O número " + pad(n) + " já foi escolhido" + (nome ? " por " + nome : "") + ".");
      return;
    }
    estado.numeroAtual = n;
    $("#dlg-numero").textContent = pad(n);
    erroEl.hidden = true;
    const salvo = JSON.parse(localStorage.getItem("rifa-eu") || "{}");
    $("#f-nome").value = salvo.nome || "";
    $("#f-contato").value = salvo.contato || "";
    abrir(dlg);
    setTimeout(() => (salvo.nome ? $("#btn-confirmar") : $("#f-nome")).focus(), 50);
  }

  $("#btn-cancelar").addEventListener("click", () => dlg.close());

  // máscara simples de telefone brasileiro
  $("#f-contato").addEventListener("input", (e) => {
    const d = e.target.value.replace(/\D/g, "");
    if (/^[\d\s()+-]*$/.test(e.target.value) && d.length >= 10 && d.length <= 11) {
      e.target.value = "(" + d.slice(0, 2) + ") " + (d.length === 11
        ? d.slice(2, 3) + " " + d.slice(3, 7) + "-" + d.slice(7)
        : d.slice(2, 6) + "-" + d.slice(6));
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const n = estado.numeroAtual;
    const nome = $("#f-nome").value.trim().replace(/\s+/g, " ");
    const contato = $("#f-contato").value.trim();
    if (nome.length < 2) return mostrarErro("Digite seu nome.");
    if (contato.replace(/\D/g, "").length < 8) return mostrarErro("Digite um WhatsApp ou telefone válido.");

    const btn = $("#btn-confirmar");
    btn.disabled = true;
    btn.textContent = "Reservando…";
    celulas[n].className = "cel pendente";
    try {
      const r = await reservar({ numero: n, nome, contato, site: $("#f-site").value });
      if (!r.ok) {
        celulas[n].className = "cel livre";
        await atualizar(true);
        return mostrarErro(r.erro || "Não foi possível reservar. Tente novamente.");
      }
      localStorage.setItem("rifa-eu", JSON.stringify({ nome, contato }));
      estado.meus.add(n);
      localStorage.setItem("rifa-meus", JSON.stringify([...estado.meus]));
      estado.ocupados[n] = r.nomePublico || nomePublico(nome);
      celulas[n].className = "cel";
      desenhar();
      dlg.close();
      $("#ok-numero").textContent = pad(n);
      $("#ok-msg").textContent = CFG.MENSAGEM_SUCESSO || "";
      if (CFG.ENDERECO_ENTREGA) {
        $("#ok-entrega").hidden = false;
        $("#ok-endereco").textContent = CFG.ENDERECO_ENTREGA;
        $("#ok-obs").textContent = CFG.OBS_ENTREGA || "";
        $("#ok-mapa").hidden = !CFG.LINK_MAPA;
        if (CFG.LINK_MAPA) $("#ok-mapa").href = CFG.LINK_MAPA;
      }
      abrir($("#dlg-sucesso"));
      soltarConfete();
    } catch (err) {
      celulas[n].className = "cel livre";
      mostrarErro("Sem conexão com a internet. Verifique e tente de novo.");
    } finally {
      btn.disabled = false;
      btn.textContent = "Quero este número! 🦁";
    }
  });

  function mostrarErro(msg) {
    erroEl.textContent = msg;
    erroEl.hidden = false;
  }

  $("#btn-ok").addEventListener("click", () => $("#dlg-sucesso").close());
  $("#btn-ios-ok").addEventListener("click", () => $("#dlg-ios").close());
  $("#btn-atualizar").addEventListener("click", () => atualizar(false));

  // fechar janelas clicando fora
  document.querySelectorAll("dialog").forEach((d) =>
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));

  function abrir(d) {
    if (typeof d.showModal === "function") d.showModal();
    else d.setAttribute("open", "");
  }

  // ---------------- Compartilhar / instalar ----------------
  $("#btn-compartilhar").addEventListener("click", async () => {
    const dados = {
      title: "Chá Rifa André Luiz 🦁",
      text: "Escolha seu número no Chá Rifa do André Luiz! Cada número: 1 pacote de fralda M ou G + 1 mimo. Prêmio: R$ 200,00 via PIX.",
      url: location.href.split("#")[0]
    };
    if (navigator.share) {
      try { await navigator.share(dados); } catch (_) {}
    } else {
      window.open("https://wa.me/?text=" + encodeURIComponent(dados.text + " " + dados.url), "_blank");
    }
  });

  let promptInstalar = null;
  const btnInstalar = $("#btn-instalar");
  const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const jaInstalado = matchMedia("(display-mode: standalone)").matches || navigator.standalone;

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    promptInstalar = e;
    btnInstalar.hidden = false;
  });
  if (ehIOS && !jaInstalado) btnInstalar.hidden = false;
  btnInstalar.addEventListener("click", async () => {
    if (promptInstalar) {
      promptInstalar.prompt();
      await promptInstalar.userChoice;
      promptInstalar = null;
      btnInstalar.hidden = true;
    } else if (ehIOS) {
      abrir($("#dlg-ios"));
    }
  });
  window.addEventListener("appinstalled", () => (btnInstalar.hidden = true));

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }

  // ---------------- Utilidades ----------------
  let tTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(tTimer);
    tTimer = setTimeout(() => t.classList.remove("show"), 2800);
  }
  function status(msg) { $("#status").textContent = msg; }

  function soltarConfete() {
    const emojis = ["🍃", "🐾", "🌿", "💚", "⭐"];
    for (let i = 0; i < 26; i++) {
      const s = document.createElement("span");
      s.textContent = emojis[i % emojis.length];
      s.style.cssText = "position:fixed;top:-30px;z-index:100;pointer-events:none;font-size:" +
        (16 + Math.random() * 16) + "px;left:" + Math.random() * 100 + "vw;transition:transform " +
        (1.6 + Math.random()) + "s ease-in, opacity 2.6s;";
      document.body.appendChild(s);
      requestAnimationFrame(() => {
        s.style.transform = "translateY(" + (innerHeight + 60) + "px) rotate(" + (Math.random() * 540 - 270) + "deg)";
        s.style.opacity = "0";
      });
      setTimeout(() => s.remove(), 3000);
    }
  }

  // ---------------- Início ----------------
  if (MODO_DEMO) $("#demo-banner").hidden = false;
  try { estado.ocupados = JSON.parse(localStorage.getItem("rifa-cache") || "{}"); } catch (_) {}
  desenhar();
  atualizar(false);

  const intervalo = Math.max(10, Number(CFG.ATUALIZAR_A_CADA) || 20) * 1000;
  setInterval(() => { if (!document.hidden && !dlg.open) atualizar(true); }, intervalo);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) atualizar(true); });
})();
