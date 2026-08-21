# 📄 Especificação do Sistema — Projeto de Vida 50+

> Atualizada em 20/08/2026 para refletir o sistema **como ele é hoje** (backend criado do zero, ligado ao site, e Painel Administrativo adicionado). A visão original do curso (`Documento SITE.docx`) segue como roteiro de evolução ao final.

**Nome do projeto:** Projeto de Vida 50+

**Problema que resolve:** Oferecer, num único site, conteúdos educativos organizados por tema para o público 50+ (alimentação, exercícios, saúde mental, prevenção, qualidade de vida, vida social, empreendedorismo) e permitir que o visitante se cadastre / assine uma newsletter — com os dados gravados numa planilha Google.

**Público:** Pessoas com 50 anos ou mais e seus familiares — projeto didático da Turma 2 IA na Prática. Dono do repositório: Dácio Coelho. Direção/apoio: Luciano Cabral (Instituto Lótus).

**O sistema em uma frase:** Um site estático hospedado no GitHub Pages que lê e grava, em tempo real, numa planilha Google, através de uma API Google Apps Script.

---

## 🏗️ Arquitetura (como funciona)

```
Navegador (GitHub Pages)                 Google
┌───────────────────┐   HTTPS / JSON   ┌──────────────────┐   ┌──────────────────┐
│ index.html         │ ───────────────► │ Apps Script       │ ► │ Planilha Google  │
│ (site + client em  │                   │ (backend.js,      │   │ "Banco de dados" │
│  linha, sem arquivo │ ◄──────────────── │  Web App /exec)  │ ◄ │  2 abas          │
│  JS separado)       │                   └──────────────────┘   └──────────────────┘
└───────────────────┘
```

- **Site:** https://daciocoelho10-cmd.github.io/Projeto-de-Vida-para-a-Terceira-Idade/ (publicado pelo GitHub Pages a cada push na branch `main`, controlado pela conta do Dácio)
- **Backend:** Google Apps Script publicado como Web App, vinculado diretamente à planilha do projeto (não é uma planilha separada — o script "mora dentro" da planilha)
- **Banco de dados:** planilha "Banco de dados" (ID `1dxmhyBUyEdnTDNLXH_LLRy1gorib8Ofpd9qLADfbj7E`)

### Arquivos do repositório

| Arquivo | Papel |
|---|---|
| `index.html` | Site inteiro: página, estilos e todo o JavaScript (inclusive o cliente que fala com a API) |
| `Documento SITE.docx` | Escopo original do curso (9 categorias previstas, identidade visual) |
| `apps-script/backend.js` | Código do backend (Apps Script) — fonte da verdade, versionado no repo |
| `apps-script/appsscript.json` | Manifesto do projeto Apps Script (fuso horário, permissões, configuração do Web App) |
| `apps-script/.clasp.json` | Aponta o projeto local para o script publicado no Google (usado pelo `clasp`) |
| `apps-script-admin/Code.js` | Código do Painel Administrativo — projeto Apps Script **separado** do backend público |
| `apps-script-admin/Index.html` | Painel inteiro (login por e-mail/senha, troca de senha obrigatória e telas do painel, tudo num arquivo só) |
| `apps-script-admin/appsscript.json` | Manifesto do painel (Web App público; login é controlado pelo próprio `Code.js`, não pelo Google) |
| `ESPECIFICACAO.md` | Este arquivo |
| `MANUAL_DE_USO.md` | Manual para quem usa o site e o painel no dia a dia |
| `CORRECOES_E_LICOES.md` | O que estava quebrado, como foi corrigido e como evitar de novo |

---

## ✅ Módulos implementados (funcionando hoje)

### 1. Grade de conteúdos
- Busca os conteúdos publicados na planilha (categoria, título, resumo, texto completo)
- Filtro por categoria (botões gerados automaticamente a partir dos dados) e busca por palavra
- Modal "Ver Conteúdo" com o texto completo do artigo

### 2. Cadastro de usuário
- Formulário completo (nome, e-mail ou WhatsApp, data de nascimento, interesse principal, aceite de comunicação)
- Grava na aba `Usuários` da planilha

### 3. Newsletter (assinatura rápida)
- Formulário reduzido (nome, contato, interesse) na seção de boletim
- Usa o **mesmo endpoint e a mesma aba** `Usuários` do cadastro completo — a diferença é só quais campos vêm preenchidos

### 4. Seções estáticas (não usam a API)
- Histórias Inspiradoras, Perguntas Frequentes (FAQ) e Contato — texto fixo já escrito diretamente no `index.html`

### 5. Painel Administrativo
- Login próprio (e-mail + senha, com senha provisória trocada no primeiro acesso); só quem estiver ativo na aba `Admins` da planilha entra (ver seção própria abaixo)
- Aba "Conteúdos": listar, criar, editar, publicar/despublicar e excluir conteúdos
- Aba "Estatísticas": números agregados (conteúdos publicados por categoria, total de cadastros, cadastros por mês, total de assinantes da newsletter) — nunca lista nomes, e-mails ou telefones

---

## 🗄️ Banco de dados (planilha)

Planilha: https://docs.google.com/spreadsheets/d/1dxmhyBUyEdnTDNLXH_LLRy1gorib8Ofpd9qLADfbj7E/edit

| Aba | Colunas |
|---|---|
| `Conteúdos` | id, tipo_item, categoria, titulo, descricao, texto_completo, imagem_url, video_url, data_publicacao, ativo |
| `Usuários` | id, nome, telefone, email, data_nascimento, interesses, data_registo, aceita_comunicacoes, ativo |
| `Admins` | email, nome, status (`ativo`/qualquer outra coisa = bloqueado), hash_senha, salt, senha_provisoria (`TRUE` = precisa trocar no próximo login) — controla quem entra no Painel Administrativo. **Nunca contém senha em texto puro.** |

### Regras de dados
- **IDs:** numéricos sequenciais gerados pelo backend
- **"Excluir" = desativar:** o backend nunca apaga linha nenhuma; a coluna `ativo` controla o que aparece
- **`tipo_item`** na aba Conteúdos distingue conteúdo de verdade (`conteudo_informativo`, aparece no site) de outros tipos de registro que possam existir na planilha (ex.: `formulario_cadastro`, que é só um marcador antigo e **não** é exibido como artigo)
- **Categoria:** use exatamente os nomes do menu "Principal Interesse" do formulário (ex.: `Exercícios Físicos`, `Saúde Mental`) para o filtro do site ficar bonito — veja detalhe em `CORRECOES_E_LICOES.md`
- **Contato:** o formulário manda um único campo `contato` (e-mail OU WhatsApp); o backend decide sozinho se grava em `email` ou `telefone` (se tiver "@", é e-mail)

---

## 🔌 API (Apps Script Web App)

Endpoint único: `https://script.google.com/macros/s/AKfycbyoUQBccbZAEHz12Yzxxq2a9P2Z-xHZKDrS0ENKuI0W1VEQajKAMR7e1yqS-Ed6YQF1Gw/exec`

| Método | O que faz | Corpo / retorno |
|---|---|---|
| GET (sem parâmetros) | Lista os conteúdos publicados | `{status:'success', data:[...]}` |
| POST (`text/plain`, corpo JSON) | Cadastra usuário/newsletter | Envia `{acao:'cadastrar_usuario', nome, contato, data_nascimento, interesses, aceita_comunic}` → recebe `{status:'success'}` ou `{status:'error', message}` |

### Como atualizar o backend (deploy via clasp)

```
cd apps-script
clasp push -f
clasp create-version "descrição da mudança"
clasp update-deployment AKfycbyoUQBccbZAEHz12Yzxxq2a9P2Z-xHZKDrS0ENKuI0W1VEQajKAMR7e1yqS-Ed6YQF1Gw -V <nº da versão>
```

A URL pública (`SCRIPT_URL` no `index.html`) não muda entre versões.

---

## 🛠️ Painel Administrativo (projeto Apps Script separado)

**Por quê um projeto separado?** O Web App público (API do site) já está em produção e não pode arriscar mudar de URL ou de configuração de acesso. Um Apps Script vinculado (container-bound) a uma planilha só permite **um** projeto por planilha — então o painel é um projeto **standalone**, independente, que abre a mesma planilha por ID (`SpreadsheetApp.openById`). Os dois projetos nunca se tocam: se um quebrar, o outro continua funcionando.

- **Editor:** https://script.google.com/d/12QlRGF-Ra2Nmq6V--diPloJyDJJ6Dva3ZGyaFmpqiujywGj--FeM8USM/edit
- **Web App:** https://script.google.com/macros/s/AKfycby8CZUzBc5wkPH4XUm2YFVI_1BgS6SaaB-9ofxeHKon-co2ufYfEjSgX3soi-q3LdPsNg/exec (mesma URL desde a primeira publicação — só o conteúdo do deployment foi atualizado, nunca a URL)
- **Deployment:** `executeAs: USER_DEPLOYING` (roda com a conta do Luciano — quem acessa não precisa ter permissão na planilha), `access: ANYONE_ANONYMOUS` (público, sem exigir conta Google)

### Login (v2 — e-mail e senha próprios, não mais conta Google)

A primeira versão exigia login com conta Google (`access: ANYONE`), mas isso deu **erro 404** no navegador do Dácio — provavelmente alguma particularidade da conta dele com o fluxo de login do Apps Script. Em vez de investigar caso a caso, a decisão foi trocar para um login **próprio do painel** (e-mail + senha), independente do Google:

- O deployment virou público (`ANYONE_ANONYMOUS`) — mas isso só abre a *porta de entrada* (a página com o formulário de login). Nada de dado real aparece sem autenticar.
- Aba `Admins` da planilha ganhou 3 colunas: `hash_senha`, `salt`, `senha_provisoria` (além das já existentes `email`, `nome`, `status`).
- **Senha nunca fica em texto puro:** só o hash SHA-256 (`Utilities.computeDigest`) de `senha + "|" + salt` é gravado, com um `salt` (UUID) único por pessoa.
- **Sessão:** login bem-sucedido gera um token aleatório (`Utilities.getUuid()`), guardado pelo navegador (`localStorage`) e, do lado do servidor, num mapa token→e-mail no `CacheService` (rápido, mas limitado a 6h pela própria plataforma do Apps Script) reforçado por uma cópia no `PropertiesService` com a data de emissão, para a sessão durar de fato até ~12h mesmo depois do cache "esquecer". Toda função sensível do servidor (`listarConteudos`, `adicionarConteudo` etc.) exige um token válido — assim como antes, a tela mostrada não é, sozinha, proteção suficiente, porque `google.script.run` deixa chamar qualquer função do projeto pelo console do navegador.
- **Bloqueio por tentativas:** 5 senhas erradas seguidas para o mesmo e-mail bloqueiam novas tentativas por 15 minutos (`CacheService`), mesmo que a próxima tentativa use a senha certa.
- **Senha provisória:** todo administrador novo recebe uma senha provisória gerada à parte (3 palavras + número, ex.: `sol-flor-rio42`) — nunca fica salva em nenhum arquivo do repositório, só o hash na planilha. No primeiro login com ela, o painel **obriga** a pessoa a definir uma senha definitiva (mínimo 8 caracteres) antes de liberar qualquer função.

### Funções do servidor (`Code.js`)

| Função | O que faz |
|---|---|
| `login(email, senha)` | Confere e-mail/senha contra a aba `Admins`; devolve token de sessão e se precisa trocar a senha |
| `validarToken(token)` | Confere se um token salvo no navegador ainda é válido (usado ao recarregar a página) |
| `trocarSenha(token, novaSenha)` | Define senha nova (mínimo 8 caracteres) — usada na troca obrigatória e, no futuro, por vontade própria |
| `logout(token)` | Encerra a sessão |
| `listarConteudos(token)` | Lista todos os conteúdos (`tipo_item = conteudo_informativo`) |
| `adicionarConteudo(token, dados)` | Cria um conteúdo novo (`ativo = true` por padrão) |
| `atualizarConteudo(token, dados)` | Edita categoria/título/resumo/texto de um conteúdo existente |
| `alternarPublicado(token, linha, ativo)` | Liga/desliga a coluna `ativo` (soft delete — nada é apagado) |
| `excluirConteudo(token, linha)` | Remove a linha **de verdade** da planilha (ação distinta de despublicar, com confirmação no painel) |
| `obterEstatisticas(token)` | Só números agregados: conteúdos publicados por categoria, total de cadastros, cadastros por mês, total de assinantes — nunca nomes/contatos |

### Testes

Sem um projeto GCP customizado vinculado, `clasp run` não funciona neste ambiente para chamar as funções remotamente. Duas rodadas de teste foram feitas:

1. **CRUD de conteúdos** (antes da troca de login): reproduzindo as mesmas operações de planilha (mesmo schema, mesma lógica de "primeira linha livre") diretamente contra a planilha de produção, com registro marcado `TESTE-PAINEL-ADMIN-VIDA50` criado e removido ao final.
2. **Login/sessão/lockout** (depois da troca): teste de ponta a ponta num navegador de verdade (Playwright), usando duas contas de administrador **descartáveis** criadas só para o teste (nunca as contas reais do Luciano/Dácio) — senha errada rejeitada com mensagem genérica; senha provisória correta força a tela de nova senha; nova senha (8+ caracteres) libera o painel com dados reais; logout e novo login com a senha definitiva confirmam que a troca persistiu; 5 tentativas erradas seguidas bloqueiam a 6ª mesmo com a senha certa. As duas contas de teste foram apagadas da aba `Admins` ao final — ver `CORRECOES_E_LICOES.md` para o detalhe e as pegadinhas encontradas nesse processo.

---

## 🔐 Segurança e LGPD

- A API é **pública e sem login** (`ANYONE_ANONYMOUS`) — necessário para o site estático funcionar. **Aceitável apenas com dados fictícios de aula.** Antes de divulgar para pessoas reais fora da turma, implementar alguma forma de autenticação/limite de uso.
- Todo dado vindo da planilha é escapado antes de entrar na página (`escapeHTML`/`escapeAttribute` no `index.html`) — nenhum dado é jogado direto em `onclick` ou HTML cru.

---

## 🔮 Visão de futuro (do escopo original do curso — ainda não implementado)

Painel administrativo para cadastrar conteúdo sem mexer direto na planilha · Categorias "Histórias Inspiradoras" e "Perguntas Frequentes" viradas dinâmicas (hoje são texto fixo) · Imagens reais para os conteúdos · Envio de e-mail de boas-vindas ao se cadastrar · Login para proteger dados de cadastro reais.
