# 🔧 Correções e Lições — Projeto de Vida 50+

> Este arquivo existe para você (Dácio) entender exatamente o que estava faltando/quebrado no projeto, o que foi feito para consertar, e — principalmente — **como não cair na mesma pegadinha da próxima vez**. Escrito em 20/08/2026.

---

## 1. Não existia backend nenhum

**O que era:** o site (`index.html`) já estava pronto e publicado no GitHub Pages, mas ele espera conversar com um "Google Apps Script" (um programinha do Google que lê e escreve na planilha). Esse programinha nunca tinha sido criado. No código do site havia só um espaço reservado:

```js
const SCRIPT_URL = 'COLOQUE_A_URL_DO_SEU_WEBAPP_AQUI';
```

**Sintoma:** a grade de conteúdos ficava vazia (ou mostrava um aviso de erro), e nenhum formulário (cadastro ou newsletter) gravava nada em lugar nenhum, mesmo que a tela não mostrasse erro nenhum na hora de enviar.

**Correção:** criei um projeto Apps Script novo, vinculado à sua planilha "Banco de dados" (não criei planilha nenhuma separada — o script mora dentro dela mesma, em Extensões → Apps Script). O código está em `apps-script/backend.js` e já está publicado como "Web App". Troquei o `SCRIPT_URL` no `index.html` pela URL desse Web App.

**Como evitar no futuro:** todo site desta turma que usa planilha como banco de dados **precisa de duas peças**: o site (HTML) e o backend (Apps Script). Ter só o HTML pronto é "a metade do caminho" — sem o backend publicado, o site nunca vai conseguir ler nem gravar nada, não importa quão bonito ele esteja. Sempre confira se o `SCRIPT_URL` tem uma URL de verdade (começando com `https://script.google.com/macros/s/`) antes de considerar o projeto pronto.

---

## 2. O nome da coluna da planilha não batia com o que o site procurava

**O que era:** a aba `Conteúdos` tem uma coluna chamada `texto_completo` (o texto do artigo inteiro). Só que o JavaScript do site, na hora de mostrar o conteúdo completo no botão "Ver Conteúdo", procura por colunas chamadas `conteudo`, `texto` ou `corpo` — `texto_completo` não estava na lista dele.

**Sintoma:** o cartão do conteúdo apareceria certinho (categoria, título, resumo), mas ao clicar em "Ver Conteúdo" o texto completo apareceria vazio ou com uma frase genérica de "conteúdo em breve", mesmo com o texto certinho escrito na planilha.

**Correção:** no backend (`apps-script/backend.js`), toda vez que ele monta a resposta para o site, ele copia o valor de `texto_completo` também para um campo extra chamado `conteudo` — assim os dois nomes funcionam.

**Como evitar no futuro:** quando o nome de uma coluna da planilha parecer "quase certo" mas não idêntico ao que o programa espera, é preciso conferir os dois lados (o nome da coluna e o nome que o JavaScript procura) antes de dar como resolvido. Nomes parecidos ("texto_completo" vs "texto") não são o mesmo nome para o computador — ele precisa da grafia exata, ou de alguém "traduzindo" no meio do caminho (foi o que o backend passou a fazer).

---

## 3. Linha de exemplo antiga com categoria "crua"

**O que era:** já existia uma linha de exemplo na aba `Conteúdos` (id 2, "Guia de Alongamento") com a categoria escrita como `saude_fisica`, num formato de código (minúsculo, com underline), diferente do padrão usado no resto do site, que é o nome bonito com acento e maiúscula, tipo `Exercícios Físicos`.

**Sintoma:** essa linha específica faz aparecer um botão de filtro estranho no site, escrito `saude_fisica` em vez de um nome de categoria "normal".

**O que fiz:** **não mexi nessa linha** — a instrução era preservar dados já existentes na planilha sem necessidade comprovada de mudar, e essa mudança é só estética, não é um erro que impede o sistema de funcionar. Fica registrado aqui para você decidir se quer corrigir.

**Como corrigir, se quiser:** abra a planilha, aba `Conteúdos`, célula da coluna "categoria" da linha do "Guia de Alongamento", e troque `saude_fisica` por um dos nomes usados no menu "Principal Interesse" do formulário de cadastro (ex.: `Exercícios Físicos`).

**Como evitar no futuro:** ao adicionar um conteúdo novo direto na planilha (sem passar pelo site), sempre escreva a categoria **exatamente** igual aos nomes que aparecem no menu suspenso do formulário — com acento, maiúscula certa e sem abreviar. Categorias "quase iguais" (com letra diferente ou sem acento) o site enxerga como categorias diferentes.

---

## 4. Detalhe técnico: conflito de arquivo no `clasp`

**O que era:** ao publicar o backend, criei primeiro um arquivo `backend.gs` e depois também um `backend.js` com o mesmo conteúdo (querendo ter as duas extensões). A ferramenta de publicação (`clasp`) trata os dois como se fossem o mesmo arquivo remoto e recusou publicar ("Conflicting files found").

**Correção:** mantive só o `apps-script/backend.js` (removi o `.gs` duplicado).

**Como evitar no futuro:** na pasta `apps-script/`, cada arquivo de código deve existir com **uma única extensão** (`.js` ou `.gs`, nunca as duas com o mesmo nome). Isso só importa para quem for mexer na publicação técnica do backend — não afeta o funcionamento do site para o usuário final.

---

## ✅ O que foi testado e confirmado

- **Leitura (GET):** a URL pública devolve `{"status":"success","data":[...]}` com os conteúdos publicados (15 no total: 1 de exemplo original + 14 novos, cobrindo as 7 categorias do site).
- **Gravação (POST):** enviei um cadastro de teste marcado `TESTE-E2E-VIDA50`, confirmei que a linha apareceu na aba `Usuários` da planilha, e depois **removi essa linha de teste** — a planilha ficou como estava antes, só com o conteúdo novo de verdade.
