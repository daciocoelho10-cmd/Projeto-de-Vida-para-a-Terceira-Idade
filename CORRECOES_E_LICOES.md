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

## 5. Painel Administrativo: mesma "pegadinha do checkbox", disfarçada diferente

**O que era:** para testar as funções do painel sem depender do login Google (que só um navegador de verdade consegue fazer), escrevi um script de teste que reproduzia, célula por célula, as mesmas operações que o painel faz na planilha. Ao tentar achar a "primeira linha vazia" para adicionar um conteúdo de teste, o script varreu a planilha inteira (1000 linhas) sem achar nenhuma — e travou tentando escrever na linha 1001, que não existe.

**Causa:** a coluna `ativo` é checkbox. Quando o **Apps Script** lê essa coluna (`getValues()`), uma célula desmarcada vem como booleano `false` de verdade. Mas quando se lê a **mesma planilha pela API REST do Google Sheets** (o jeito que o script de teste lê), a célula desmarcada vem como **texto** `"FALSE"` — parecido, mas não é a mesma coisa para o computador (`false !== "FALSE"`). O script de teste só sabia reconhecer `false` (booleano), então nunca reconhecia uma linha como "vazia de verdade".

**Correção:** ajustei o script de teste para aceitar as duas formas (`false` booleano OU texto `"FALSE"`) como "célula vazia". Isso não exigiu mudar o `Code.js` do painel — ele já roda dentro do Apps Script, onde a leitura sempre vem como booleano de verdade, então a lógica dele já estava certa desde o início.

**Como evitar no futuro:** se algum dia você (ou alguém ajudando) escrever um teste ou uma ferramenta que lê a planilha **por fora do Apps Script** (por exemplo, direto pela API do Google, ou por uma automação em outra linguagem), lembre que colunas de checkbox podem aparecer como texto `"TRUE"`/`"FALSE"` em vez de booleano `true`/`false`. Sempre aceite as duas formas ao verificar se algo está "ligado", "vazio" ou "ativo".

## 6. Painel: por que virou um projeto Apps Script separado

**Contexto (não é bem um "erro", é uma decisão de arquitetura importante de entender):** o site já tinha um backend publicado (a API pública que faz a grade de conteúdos e os cadastros funcionarem). Cada planilha Google só pode ter **um** projeto de Apps Script "vinculado" a ela (o que aparece em Extensões → Apps Script). Se eu tivesse colocado o código do painel dentro desse mesmo projeto vinculado, qualquer erro ou reconfiguração no painel poderia arriscar derrubar a API pública que o site já usa em produção.

**Solução:** criei um segundo projeto Apps Script, **sem vínculo** com a planilha (um projeto "avulso"), que simplesmente abre a mesma planilha por ID (`SpreadsheetApp.openById(...)`). Os dois projetos são publicados separadamente, com URLs diferentes, e nunca interferem um no outro.

**Como evitar problema no futuro:** se for criar uma terceira ferramenta que também mexe nessa planilha (por exemplo, um app para os voluntários responderem perguntas), o caminho é o mesmo: criar mais um projeto Apps Script avulso, sempre acessando a planilha por ID. Nunca é necessário (nem possível) ter dois projetos vinculados na mesma planilha.

## 7. Login com conta Google não funcionou para o Dácio — trocado por login próprio

**O que era:** a primeira versão do painel exigia login com conta Google (o Google pedia pra pessoa escolher a conta dela, como entrar no Gmail). Funcionou certinho para o Luciano, mas o Dácio recebeu um erro **404** no navegador dele ao tentar entrar. O servidor estava funcionando normalmente (confirmado testando sem estar logado, que mostrava a tela de login do Google certinha) — o problema era específico do navegador/conta dele, e não valia a pena investigar caso a caso.

**Decisão:** trocar para um login **próprio do painel** — e-mail e senha, independente de conta Google. Isso significa que o Web App do painel virou público de novo (qualquer um pode abrir a página), mas agora **nada de dado real aparece sem digitar e-mail e senha corretos** — a proteção passou a ser inteiramente responsabilidade do código do painel, não mais do Google.

**Cuidados tomados para isso ser seguro:**
- Senha nunca é gravada em texto puro — só um "hash" (uma espécie de impressão digital irreversível da senha, calculada com `SHA-256` mais um código aleatório único por pessoa chamado "salt") fica guardado na planilha.
- Depois de 5 senhas erradas seguidas para o mesmo e-mail, o sistema bloqueia novas tentativas por 15 minutos — mesmo que a próxima tentativa use a senha certa. Isso dificulta um ataque de "tentar todas as senhas possíveis".
- Toda pessoa nova recebe uma senha **provisória** (gerada por fora, tipo `sol-flor-rio42`) e é **obrigada** a trocar por uma senha definitiva (mínimo 8 caracteres) no primeiro acesso — assim a senha temporária não fica valendo para sempre.

**Como evitar no futuro:** se em outro projeto o login com conta Google apresentar erro estranho para uma pessoa específica (404, "app não encontrado" etc.), não vale a pena insistir tentando adivinhar a causa — geralmente é alguma configuração da conta Google dela (workspace corporativo, política de organização, navegador). Um login próprio (e-mail/senha) dá mais trabalho de implementar com segurança, mas funciona igual para todo mundo, independente da conta Google de cada um.

**Detalhe técnico interessante (para quem for mexer no código depois):** o pedido original era manter a pessoa logada por até 12 horas. Só que o "CacheService" do Apps Script (o jeito mais simples de guardar a sessão) tem um limite **da própria plataforma do Google** de 6 horas — não é possível configurar mais que isso. A solução foi guardar a sessão em dois lugares: no CacheService (rápido) e também no "PropertiesService" (mais lento, mas sem limite de tempo), anotando a hora exata do login. Se o CacheService "esquecer" depois de 6h mas ainda não tiver passado das 12h desde o login, o sistema confere no PropertiesService e deixa a pessoa continuar logada. Isso é uma solução de contorno para uma limitação real da plataforma — não um erro.

---

## ✅ O que foi testado e confirmado

- **Leitura (GET):** a URL pública devolve `{"status":"success","data":[...]}` com os conteúdos publicados (15 no total: 1 de exemplo original + 14 novos, cobrindo as 7 categorias do site).
- **Gravação (POST):** enviei um cadastro de teste marcado `TESTE-E2E-VIDA50`, confirmei que a linha apareceu na aba `Usuários` da planilha, e depois **removi essa linha de teste** — a planilha ficou como estava antes, só com o conteúdo novo de verdade.
- **Painel Administrativo (adicionado depois):** allowlist de admins (Luciano e Dácio autorizados, e-mail estranho bloqueado), criação de conteúdo de teste marcado `TESTE-PAINEL-ADMIN-VIDA50`, edição do título, despublicação (`ativo = false`) e exclusão definitiva — todos os 10 testes automatizados passaram, e a planilha voltou exatamente ao número de linhas de antes. A API pública do site foi conferida de novo depois desses testes e continua devolvendo os 15 conteúdos certos, sem nenhum resquício do teste.
- **Login próprio do painel (depois da troca de conta Google para e-mail/senha):** testado num navegador de verdade (Playwright), com duas contas de administrador **descartáveis** (nunca as contas reais do Luciano/Dácio) — senha errada → mensagem educada; senha provisória correta → tela de trocar senha obrigatória; senha nova (8+ caracteres) → libera o painel com os 15 conteúdos e as estatísticas reais; sair e entrar de novo com a senha definitiva → funciona direto, sem pedir troca de novo (prova que a senha nova foi salva); 5 senhas erradas seguidas → a 6ª tentativa é bloqueada mesmo com a senha certa. As duas contas de teste foram apagadas da aba `Admins` ao final; as contas reais do Luciano e do Dácio nunca foram tocadas durante esse teste.
