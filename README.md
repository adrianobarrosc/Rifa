# 🦁 Chá Rifa André Luiz

Página do chá-rifa, instalável como app (PWA), com os números guardados numa **Planilha Google**.

- **Página pública:** `index.html` (todos veem quais números já foram escolhidos e o primeiro nome de quem escolheu)
- **Área do organizador:** `admin.html` (lista completa com contatos, protegida por senha)
- **Banco de dados:** Planilha Google + Google Apps Script (`google-apps-script/Codigo.gs`)

> Enquanto o `config.js` não tiver a URL do Google, o site funciona em **modo demonstração** (as escolhas ficam salvas só no aparelho de quem está testando).

---

## 1. Publicar o site (GitHub Pages)

1. No repositório, vá em **Settings → Pages**.
2. Em *Build and deployment*, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`, e salve.
3. Em 1–2 minutos o site estará em `https://adrianobarrosc.github.io/Rifa/`.

## 2. Ligar ao Google (planilha)

1. Crie uma **Planilha Google** nova (ex.: “Chá Rifa André Luiz”). Ela fica **só na sua conta**; não a compartilhe.
2. Na planilha: **Extensões → Apps Script**.
3. Apague o código de exemplo e cole todo o conteúdo de [`google-apps-script/Codigo.gs`](google-apps-script/Codigo.gs). Salve (💾).
4. Selecione a função **`configurarPlanilha`** no topo e clique **Executar** (ela também gera a senha `CHAVE_ADMIN` e mostra o link da planilha no Registro de execução). O Google vai pedir autorização: aceite com a sua conta. *(Pode aparecer “O Google não verificou este app” → **Avançado** → **Acessar (não seguro)**; é o seu próprio script.)* Uma aba **Reservas** será criada.
5. Defina a senha do organizador: ⚙️ **Configurações do projeto** → **Propriedades do script** → **Adicionar** → nome `CHAVE_ADMIN`, valor = uma senha forte.
6. **Implantar → Nova implantação** → ⚙️ tipo **App da Web**:
   - *Executar como:* **Eu**
   - *Quem pode acessar:* **Qualquer pessoa**
   - Clique **Implantar** e copie a **URL do app da Web** (termina em `/exec`).
7. No GitHub, edite o arquivo [`config.js`](config.js) e cole a URL em `SCRIPT_URL: "..."`. Salve (commit).

Pronto: o banner de “modo demonstração” some e todos passam a ver os mesmos números.

> ⚠️ Se alterar o código do Apps Script depois, use **Implantar → Gerenciar implantações → ✏️ → Versão: Nova versão**, para manter a mesma URL.

## 3. Como os contatos ficam privados

| Onde | O que aparece |
|---|---|
| Página pública | Número + primeiro nome e inicial (ex.: “Maria S.”) |
| Planilha Google (só sua) | Número, nome completo, contato, data/hora, coluna “entregue” |
| `admin.html` (com a senha) | Tudo da planilha, com link direto para o WhatsApp e botão para liberar número |

O contato **nunca** é enviado para a página pública: o script do Google só devolve o número e o primeiro nome. Para mudar o que aparece, altere `EXIBIR_NOME` no `Codigo.gs` (`"primeiro_inicial"`, `"primeiro"` ou `"nenhum"`).

## 4. Ajustes rápidos

- **Encerrar reservas:** `ENCERRA_EM` no `Codigo.gs` (padrão: 20/01/2027 00:00).
- **Liberar um número** (desistência): pela `admin.html`, ou apagando a linha na planilha.
- **Marcar fralda/mimo entregue:** marque a caixinha na coluna E da planilha.
- **Trocar a arte:** substitua `img/poster.jpg` e `img/poster.webp` (1024 × 1536). Se a grade mudar de lugar, ajuste `COLS`/`ROWS` no `app.js`.
- Ao mudar arquivos do site, aumente a versão em `sw.js` (`rifa-v1` → `rifa-v2`) para os apps instalados atualizarem.

## 5. Instalar como app

- **Android (Chrome):** botão **📲 Instalar app** na página, ou menu ⋮ → *Instalar app*.
- **iPhone (Safari):** Compartilhar ⬆️ → *Adicionar à Tela de Início*.
