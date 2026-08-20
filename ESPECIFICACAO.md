# 📄 Especificação do Sistema — Projeto de Vida 50+

> Atualizada em 20/08/2026 para refletir o sistema **como ele é hoje** (backend criado do zero e ligado ao site). A visão original do curso (`Documento SITE.docx`) segue como roteiro de evolução ao final.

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
| `ESPECIFICACAO.md` | Este arquivo |
| `MANUAL_DE_USO.md` | Manual para quem usa o site no dia a dia |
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

---

## 🗄️ Banco de dados (planilha)

Planilha: https://docs.google.com/spreadsheets/d/1dxmhyBUyEdnTDNLXH_LLRy1gorib8Ofpd9qLADfbj7E/edit

| Aba | Colunas |
|---|---|
| `Conteúdos` | id, tipo_item, categoria, titulo, descricao, texto_completo, imagem_url, video_url, data_publicacao, ativo |
| `Usuários` | id, nome, telefone, email, data_nascimento, interesses, data_registo, aceita_comunicacoes, ativo |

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

## 🔐 Segurança e LGPD

- A API é **pública e sem login** (`ANYONE_ANONYMOUS`) — necessário para o site estático funcionar. **Aceitável apenas com dados fictícios de aula.** Antes de divulgar para pessoas reais fora da turma, implementar alguma forma de autenticação/limite de uso.
- Todo dado vindo da planilha é escapado antes de entrar na página (`escapeHTML`/`escapeAttribute` no `index.html`) — nenhum dado é jogado direto em `onclick` ou HTML cru.

---

## 🔮 Visão de futuro (do escopo original do curso — ainda não implementado)

Painel administrativo para cadastrar conteúdo sem mexer direto na planilha · Categorias "Histórias Inspiradoras" e "Perguntas Frequentes" viradas dinâmicas (hoje são texto fixo) · Imagens reais para os conteúdos · Envio de e-mail de boas-vindas ao se cadastrar · Login para proteger dados de cadastro reais.
