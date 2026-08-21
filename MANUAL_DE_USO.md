# 📖 Manual de Uso — Projeto de Vida 50+

> Manual para quem vai **usar** o site no dia a dia. Não é preciso saber nada de tecnologia. Atualizado em 20/08/2026 (agora com o Painel Administrativo).

## 🚪 Como acessar o site

Abra no navegador (computador, tablet ou celular):

**👉 https://daciocoelho10-cmd.github.io/Projeto-de-Vida-para-a-Terceira-Idade/**

Não precisa instalar nada nem fazer login. Os conteúdos e os cadastros ficam guardados numa planilha Google — tudo o que aparece no site vem de lá, e todo cadastro feito no site cai lá na hora.

---

## 📚 Conteúdos

Na página inicial aparecem cartões com os textos publicados (alimentação, exercícios, saúde mental, prevenção de doenças, qualidade de vida, vida social e empreendedorismo).

- **Filtrar por categoria:** clique num dos botões acima da grade de conteúdos (ex.: "Saúde Mental")
- **Buscar:** digite uma palavra na caixa de busca — a lista filtra na hora
- **Ler o texto completo:** clique em **"Ver Conteúdo"** dentro do cartão

---

## 📝 Cadastro

1. Vá até a seção de cadastro e preencha **Nome** e **E-mail ou WhatsApp** (obrigatórios)
2. Data de nascimento e interesse principal são opcionais
3. Marque a caixinha de concordância e clique em **"Concluir Meu Cadastro"**
4. Aparece uma mensagem verde de confirmação

## 📬 Newsletter (assinatura rápida)

Na seção de boletim, preencha nome e contato e clique em assinar — é a versão rápida do cadastro, e usa o mesmo cadastro de usuários por trás.

---

## ❓ Problemas comuns

| Sintoma | O que fazer |
|---|---|
| A grade de conteúdos aparece vazia ou com aviso de erro | Recarregue a página (F5). Se persistir, avise o responsável técnico — a conexão com a planilha pode estar fora do ar |
| Cadastrei e não vi confirmação | Confira sua internet e tente de novo; se o erro continuar, o link técnico (SCRIPT_URL) pode ter mudado e precisa ser atualizado no `index.html` |
| Um conteúdo aparece com nome de categoria estranho (ex.: "saude_fisica" em vez de "Saúde Mental") | É uma linha de exemplo antiga da planilha — pode ser corrigida editando a célula da coluna "categoria" na aba `Conteúdos` |

### ⚠️ Regras de ouro

1. **Não mexa nos cabeçalhos da planilha** (linha 1 de cada aba) nem renomeie as abas — o sistema depende exatamente desses nomes
2. Para publicar um conteúdo novo, adicione uma linha na aba `Conteúdos` com `tipo_item = conteudo_informativo`, `ativo = TRUE` e a categoria escrita exatamente como no menu do site (com acento e maiúscula certa)
3. **Este sistema é um projeto de aula: use apenas dados fictícios nos testes.** A API é pública para quem tiver o link — não cadastre dados pessoais reais em massa antes de o sistema ganhar login

---

## 🔐 Painel Administrativo (para o Luciano e o Dácio)

O painel é a forma fácil de publicar conteúdo novo e acompanhar números **sem precisar mexer direto na planilha**.

**👉 https://script.google.com/macros/s/AKfycby8CZUzBc5wkPH4XUm2YFVI_1BgS6SaaB-9ofxeHKon-co2ufYfEjSgX3soi-q3LdPsNg/exec**

### Como entrar

O painel tem login próprio (e-mail e senha) — **não é mais preciso ter conta Google** para entrar (isso mudou porque o login com o Google não funcionou para um dos administradores).

1. Abra o link acima
2. Digite seu e-mail e a senha
3. **Na primeira vez**, você recebeu uma senha **provisória** (peça ao Luciano se não a tiver). Ao entrar com ela, o painel vai pedir para você **criar uma senha definitiva** (mínimo 8 caracteres) antes de liberar o resto — é só digitar a senha nova duas vezes e salvar
4. Depois disso, use sempre a senha definitiva que você escolheu

Se errar a senha, aparece um aviso educado ("E-mail ou senha incorretos"). Depois de **5 erros seguidos**, o sistema bloqueia novas tentativas por 15 minutos, como proteção — é só esperar e tentar de novo com calma.

Hoje estão liberados: `diretoriaadmlotus@gmail.com` (Luciano) e `coelhodacio007@gmail.com` (Dácio). O botão **"Sair"** no canto superior direito encerra a sessão com segurança.

**Para liberar alguém novo:** é preciso mexer na planilha (aba **Admins**) para gerar o hash da senha — não é só digitar o e-mail como antes. Peça para quem administra o técnico do projeto (o agente/assistente que cuidou dessa parte) fazer essa inclusão, ou siga o mesmo processo descrito em `ESPECIFICACAO.md`.

### Aba "Conteúdos" do painel

- **➕ Novo Conteúdo:** escolha a categoria, escreva o título, um resumo curto e o texto completo — e salve
- **✏️ Editar:** corrige qualquer conteúdo já publicado
- **⏸️ Despublicar / ▶️ Publicar:** tira ou coloca o conteúdo de volta no site, sem apagar nada (pode publicar de novo quando quiser)
- **🗑️ Excluir:** apaga o conteúdo **de vez** da planilha (pede confirmação antes) — use só quando tiver certeza; se for só tirar do ar por enquanto, use "Despublicar"

### Aba "Estatísticas" do painel

Mostra só números — nunca nomes, e-mails ou telefones de ninguém:
- Quantos conteúdos estão publicados, por categoria
- Total de pessoas cadastradas
- Quantas aceitaram receber a newsletter
- Cadastros por mês

---

## 🔗 Links úteis

- **Site:** https://daciocoelho10-cmd.github.io/Projeto-de-Vida-para-a-Terceira-Idade/
- **Painel Administrativo:** https://script.google.com/macros/s/AKfycby8CZUzBc5wkPH4XUm2YFVI_1BgS6SaaB-9ofxeHKon-co2ufYfEjSgX3soi-q3LdPsNg/exec
- **Planilha (banco de dados):** https://docs.google.com/spreadsheets/d/1dxmhyBUyEdnTDNLXH_LLRy1gorib8Ofpd9qLADfbj7E/edit
- **Editor do backend do site (Apps Script):** https://script.google.com/d/1ITC3AWtdm9zG0FbJWEhsx-r78gnHga1k27twPe4vI-f19_bi8plUxhoo/edit
- **Editor do painel admin (Apps Script):** https://script.google.com/d/12QlRGF-Ra2Nmq6V--diPloJyDJJ6Dva3ZGyaFmpqiujywGj--FeM8USM/edit
- **Documentação técnica:** [ESPECIFICACAO.md](ESPECIFICACAO.md) · **Lições da correção:** [CORRECOES_E_LICOES.md](CORRECOES_E_LICOES.md)
