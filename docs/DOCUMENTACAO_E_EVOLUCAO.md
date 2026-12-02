# Finance Hub — documentação e evolução

Atualizado em: 16/11/2026.

Este documento é o ponto central para entender o sistema e acompanhar sua evolução. Para instruções de uso passo a passo, consulte o [Guia do Usuário](GUIA_USUARIO.md). Para detalhes das alterações anteriores, consulte os registros em [alterações](alteracoes/).

## Visão geral

O Finance Hub é um sistema de controle financeiro pessoal. Permite registrar contas, receitas, despesas, transferências e cartões, além de acompanhar orçamentos e metas. As contas públicas são independentes; o administrador pode conceder a outros usuários acesso limitado aos seus dados financeiros compartilhados.

O sistema tem uma interface web em React, uma API em Python/FastAPI e um banco PostgreSQL. A interface chama a API, que valida as operações e lê ou grava os dados no banco.

## Funcionalidades

| Área | O que faz |
|---|---|
| Acesso e perfil | Cadastro, login, saída e alteração da própria senha; somente o administrador pode editar o próprio perfil. |
| Usuários | Pelo menu da engrenagem, o administrador cria contas compartilhadas, edita nome e e-mail, redefine senhas e concede ou revoga permissões por módulo e ação. |
| Painel | Mostra saldos, receitas e despesas do mês, pendências, fluxo de caixa de seis meses, categorias, cartões, orçamentos e metas. |
| Contas | Cadastro e manutenção de contas e carteiras; o saldo é calculado a partir do saldo inicial e das transações efetivadas. |
| Cartões | Cadastro com banco, bandeira, quatro últimos dígitos, limite e dias de fechamento e vencimento; apresenta limite utilizado e disponível. |
| Transações | Cadastro, edição, exclusão e filtros combináveis de texto, tipo, período, categoria e status; despesas em cartão podem ser parceladas. |
| Recorrências | Lembretes semanais, mensais ou anuais para receitas e despesas; o lançamento só é criado após confirmação e inicia como pendente. |
| Importar extrato | Prévia local de CSV/OFX, mapeamento de colunas CSV, edição de tipo/categoria e sinalização de possíveis duplicados antes de importar como pendente. |
| Relatórios | Resumo por período, evolução mensal, despesas por categoria, tabela detalhada e exportação CSV conforme filtros. |
| Categorias | Categorias de receita e despesa, classificação de despesas como fixas ou variáveis e subcategorias opcionais. |
| Planejamento | Orçamentos mensais por categoria e metas financeiras com acompanhamento manual. |
| Ajuda | Aulas de uso acessíveis pelo menu da engrenagem na barra lateral. |
| Backup | Download de um ZIP com dados financeiros e perfil do usuário autenticado. |
| Assistente Gemini | Responde perguntas sobre o sistema e os dados financeiros do usuário; não cria, altera ou exclui registros. |

### Regras financeiras importantes

- Somente transações **efetivadas** alteram os saldos das contas; pendências são exibidas separadamente.
- Transferências movem valores entre duas contas diferentes e não entram nos totais de receitas e despesas.
- Uma despesa usa uma conta ou um cartão. Despesas no cartão não alteram diretamente o saldo de uma conta.
- Parcelamentos em cartão podem ter de 1 a 36 parcelas. Cada parcela é um lançamento mensal; centavos excedentes são distribuídos entre as primeiras parcelas. Parcelas podem ser editadas ou removidas individualmente.
- O limite usado do cartão considera despesas efetivadas e pendentes. Não há geração automática de faturas.
- Recorrências não geram transações automaticamente; ao confirmar uma ocorrência, é criada uma transação pendente e a data prevista avança.
- A importação processa CSV/OFX localmente na prévia, exige seleção explícita das linhas, limita cada prévia a 500 linhas e grava todas como pendentes. Possíveis duplicados são sinalizados para decisão manual.
- A camada visual corrige nomes de categoria conhecidos com acentuação corrompida; os valores armazenados não são regravados por essa correção.
- Orçamentos comparam o limite mensal com despesas efetivadas da categoria e mostram pendências separadamente. Metas são atualizadas manualmente.
- Contas, cartões e categorias com vínculos relevantes não podem ser excluídos sem tratar os registros associados.

## Estrutura e tecnologias

| Local | Responsabilidade |
|---|---|
| [frontend/src/index.js](../frontend/src/index.js) | Entrada da interface React. |
| [frontend/src/FinanceHub.js](../frontend/src/FinanceHub.js) | Autenticação, navegação, painel, contas, cartões, transações e assistente. |
| [frontend/src/FinanceFeaturesPages.js](../frontend/src/FinanceFeaturesPages.js) | Telas de recorrências e importação de extratos CSV/OFX. |
| [frontend/src/statementImport.js](../frontend/src/statementImport.js) | Leitura e normalização de CSV, OFX, datas, valores e tipos de extrato. |
| [frontend/src/financeLabels.js](../frontend/src/financeLabels.js) | Correções de apresentação para nomes de categoria conhecidos, sem alterar dados salvos. |
| [frontend/src/FinanceManagementPages.js](../frontend/src/FinanceManagementPages.js) | Telas de categorias e planejamento. |
| [frontend/src/TrainingPage.js](../frontend/src/TrainingPage.js) | Aulas da área Ajuda. |
| [frontend/src/FinanceHub.css](../frontend/src/FinanceHub.css) e [index.css](../frontend/src/index.css) | Estilos da interface. |
| [backend/finance_server.py](../backend/finance_server.py) | API FastAPI, validações, autenticação, cálculos, backup e integração Gemini. |
| [backend/database.py](../backend/database.py) | Acesso assíncrono ao PostgreSQL usando SQLAlchemy e documentos JSONB. |
| [backend/migrate_mongodb.py](../backend/migrate_mongodb.py) | Migração dos dados antigos do MongoDB para PostgreSQL. |
| [backend/tests](../backend/tests/) | Testes da API e da camada PostgreSQL. |

As dependências são declaradas em [frontend/package.json](../frontend/package.json) e [backend/requirements.txt](../backend/requirements.txt). O frontend usa, entre outras bibliotecas, React, React Router, Axios e Recharts. O backend usa FastAPI, Uvicorn, SQLAlchemy assíncrono, asyncpg, bcrypt, JWT e o SDK Google Gen AI.

Os dados são organizados na tabela PostgreSQL `programa_financeiro_documents`, com coleção, identificador e conteúdo JSONB. Contas independentes acessam seus próprios dados; contas compartilhadas acessam os dados do administrador conforme as permissões autorizadas pela API. Senhas são armazenadas como hashes; a sessão usa JWT e cookie HTTP-only.

### API

A API usa o prefixo `/api`. As principais rotas são `/auth`, `/users`, `/accounts`, `/cards`, `/transactions`, `/recurrences`, `/categories`, `/budgets`, `/goals`, `/dashboard`, `/assistant/chat` e `/backup`. Com o backend iniciado, a documentação interativa fica em `/docs`.

## Configuração e execução local

O backend precisa de PostgreSQL e de suas configurações em `backend/.env`; consulte [backend/.env.example](../backend/.env.example) e [PostgreSQL](../backend/POSTGRESQL.md). O banco indicado em `DATABASE_URL` deve existir antes de iniciar. A inicialização prepara a tabela e os índices necessários.

Configurações relevantes, sem incluir seus valores:

- `DATABASE_URL` e `JWT_SECRET`: conexão com o banco e assinatura da sessão.
- `ADMIN_EMAIL` e `ADMIN_PASSWORD`: configuram o administrador na inicialização; ambos precisam estar presentes para conceder acesso ao cadastro administrativo de usuários. O usuário autenticado deve ter o e-mail configurado.
- `CORS_ORIGINS` e `COOKIE_SECURE`: origens adicionais e segurança do cookie, conforme o ambiente.
- `AI_ENABLED`, `GEMINI_API_KEY` e `GEMINI_MODEL`: ativação e configuração do assistente Gemini.
- `MONGO_URL` e `DB_NAME`: necessários somente para a migração de dados antigos.

Não coloque senhas, chaves ou dados financeiros neste documento ou no código. Configure segredos localmente e não compartilhe o arquivo `.env`. Alterações no `.env` exigem reiniciar o backend para serem carregadas. Para usar a IA, a chave precisa ser válida para o Gemini; o funcionamento depende também do modelo, da rede e da cota disponíveis.

### Portas usadas nesta sessão

Em 12/11/2026, o Finance Hub foi iniciado nas portas **3001** (interface) e **8002** (API), pois as portas 3000 e 8001 estavam sendo usadas por outro sistema. A interface respondeu em [http://127.0.0.1:3001](http://127.0.0.1:3001) e a API em [http://127.0.0.1:8002/docs](http://127.0.0.1:8002/docs). Isso registra uma verificação naquele momento, não garante que os processos continuarão ativos.

Para iniciar manualmente com essas portas, em dois terminais PowerShell, com as dependências já instaladas:

**Backend:**

```powershell
Set-Location 'C:\Meus Projetos\Programa Financeiro\backend'
.\.venv\Scripts\python.exe -m uvicorn finance_server:app --host 127.0.0.1 --port 8002
```

**Frontend:**

```powershell
Set-Location 'C:\Meus Projetos\Programa Financeiro\frontend'
$env:PORT = '3001'
$env:REACT_APP_API_URL = 'http://127.0.0.1:8002'
$env:BROWSER = 'none'
npm.cmd start
```

Confirme que as portas estão livres antes de iniciar. A URL da API deve corresponder à configurada no frontend: sem `REACT_APP_API_URL`, o frontend em desenvolvimento usa `http://127.0.0.1:8001`. A API permite as origens locais das portas 3000 e 3001; outras origens devem ser configuradas em `CORS_ORIGINS`.

## Testes e verificações

- Os testes existentes do backend estão em [backend/tests](../backend/tests/); sua configuração está em [backend/pytest.ini](../backend/pytest.ini). Alguns cenários podem depender do ambiente e do banco configurado.
- A compilação da interface pode ser feita com `npm.cmd run build` no diretório `frontend`.
- A página `/docs` confirma que a API está respondendo, mas não comprova, por si só, login, operações financeiras ou funcionamento do Gemini.
- O backup contém informações privadas e deve ser guardado em local seguro.

## Histórico conhecido

Este projeto não apresenta um histórico Git disponível na pasta examinada. Por isso, não é possível reconstruir todas as etapas desde a criação nem atribuir datas a mudanças sem evidências. Os registros abaixo resumem apenas o que está documentado ou foi verificado nesta sessão.

### 06–07/10/2026 — cartões, painel e assistente

O [registro de cartões, IA e painel](alteracoes/2026-10-07-cartoes-ia-e-painel.md) relata a reformulação da página de cartões, temas por banco, ajustes visuais no painel e uma alteração de modelo Gemini para resolver uma falha observada naquele momento. Também registra dados de teste e possíveis problemas de acentuação. Esses pontos históricos não comprovam que os mesmos dados ou configurações ainda existam.

### 07/10/2026 — organização do projeto

O [registro de limpeza](alteracoes/2026-10-07-limpeza-do-projeto.md) informa que arquivos do sistema anterior foram movidos para um backup, mantendo os arquivos do Finance Hub. Segundo o registro, a compilação do frontend e a importação do backend foram verificadas naquela ocasião; os testes do backend e a tela não foram verificados após a limpeza. O backend passou a ser iniciado com `finance_server:app`.

### Estado observado em 12/11/2026

- O código atual oferece edição e exclusão de transações. Um registro antigo diz que a API não permitia edição à época; não há evidência aqui da data em que isso mudou.
- Os registros antigos mostram exemplos de portas e modelo Gemini usados na época. Eles não devem ser tratados como configuração atual; use a seção de execução acima e as configurações locais.
- O Finance Hub foi iniciado em 3001/8002 para não interferir com o outro sistema. O backend foi posteriormente reiniciado e sua documentação respondeu com o título **Finance Hub API**.
- Foi orientado configurar a chave do Gemini localmente e revogar a chave anteriormente exposta. Não foi verificado nesta sessão se uma nova chave foi configurada nem se a IA respondeu com sucesso.
- Criado este documento para centralizar a visão do sistema e o histórico conhecido. Nenhuma funcionalidade do aplicativo foi alterada nesta atualização.

### 12/11/2026 — cadastro administrativo de usuários

- Antes, existia apenas o cadastro público de contas. Agora, o administrador configurado pode criar usuários na área **Usuários**, sem trocar sua própria sessão.
- O backend autoriza a operação e retorna os dados públicos, sem senha ou token do novo usuário. O cadastro público existente foi mantido. A nova conta continua com dados financeiros próprios, sem perfis ou permissões adicionais.
- Foram alterados `backend/finance_server.py`, `frontend/src/FinanceHub.js` e o guia do usuário. Testes focados foram adicionados em `backend/tests/test_admin_user_creation.py`.
- Verificações: testes focados de cadastro passaram; o frontend compilou com `npm.cmd run build`; API reiniciada em 8002 e nova rota confirmada no OpenAPI. O formulário não foi testado com uma conta real.
- Esta alteração não inclui listagem, edição, desativação ou redefinição de senha de outros usuários.

### 12/11/2026 — permissões e dados compartilhados

- Antes, o administrador apenas criava contas independentes. Agora pode selecionar usuários existentes e conceder acesso aos seus dados financeiros, com permissões de visualizar, criar, editar e excluir por módulo: contas, cartões, transações, categorias e planejamento.
- Usuários criados pelo administrador começam compartilhados e sem permissões. Cadastros públicos continuam independentes. Vincular uma conta existente não move nem apaga seus dados anteriores; desativar o compartilhamento devolve acesso aos dados próprios.
- A autorização ocorre na API a cada requisição. A interface mostra apenas módulos e ações permitidos; usuários devem atualizar a página para refletir mudanças de permissão já feitas pelo administrador.
- Ações de escrita exigem visualização do próprio módulo. Criar ou editar transações também exige visualização de contas, cartões e categorias; criar ou editar planejamento exige categorias. O painel e a IA exigem visualização de todos os módulos; backup compartilhado é bloqueado. Alguns valores e referências de um módulo são derivados de dados de outros, conforme explicado no [guia](GUIA_USUARIO.md#usuários-e-permissões).
- Alterados `backend/finance_server.py`, `frontend/src/FinanceHub.js`, `frontend/src/FinanceManagementPages.js`, `frontend/src/FinanceHub.css` e este guia. Adicionados testes em `backend/tests/test_shared_permissions.py`.
- Validação: 35 testes focados de usuários e permissões passaram com armazenamento simulado, incluindo isolamento, revogação e bloqueio das rotas; o frontend compilou. A tela administrativa carregou, mas o salvamento não foi testado com usuários reais. Não foi feita migração de dados.

### 12/11/2026 — caixas de permissões visíveis

- Antes, as caixas individuais só apareciam após selecionar um usuário e ativar o compartilhamento. Agora permanecem visíveis na área **Permissões de acesso**, desabilitadas até essas condições serem atendidas.
- As regras de concessão e o salvamento permanecem os mesmos; nenhuma permissão é concedida automaticamente por essa mudança.
- Alterados `frontend/src/FinanceHub.js`, `frontend/src/FinanceHub.css` e o guia do usuário.
- Verificação: frontend compilado e tela conferida no navegador, incluindo habilitação das caixas e seleção automática das dependências. Nenhuma alteração de usuário foi salva durante a conferência.

### 12/11/2026 — edição de usuários e redefinição de senha

- Antes, o administrador podia criar contas e modificar permissões, mas não editar dados nem redefinir a senha de outros usuários. Agora, ao selecionar uma conta em **Gerenciar usuário**, pode alterar nome e e-mail, redefinir a senha e configurar permissões.
- Conforme solicitado, a edição e a redefinição incluem contas independentes, não apenas compartilhadas. O administrador não pode modificar sua própria conta por essa área. A redefinição invalida as sessões anteriores do usuário; ele precisa entrar novamente com a nova senha. Redefinir a senha de uma conta independente permite ao administrador entrar nela; proceda apenas com autorização adequada.
- A edição preserva os registros financeiros e as permissões. Nome e e-mail são validados, e e-mails duplicados são recusados. A senha redefinida tem mínimo de 8 caracteres e máximo de 72 bytes em UTF-8.
- Alterados `backend/finance_server.py`, `frontend/src/FinanceHub.js`, `frontend/src/FinanceHub.css`, `backend/tests/test_shared_permissions.py` e o guia.
- Verificação: 38 testes focados passaram com banco simulado, incluindo validação, autorização e invalidação de sessões; frontend compilado e campos conferidos no navegador. Backend reiniciado e rotas confirmadas no OpenAPI. Nenhuma conta real foi modificada durante a conferência.

### 12/11/2026 — restrição de alterações de perfil

- Antes, qualquer usuário podia editar seu nome, data de nascimento e foto. Agora somente o administrador pode editar o próprio perfil; usuários comuns podem alterar apenas a própria senha nessa área.
- A API bloqueia alterações de perfil de usuários comuns. A gestão de usuários e permissões continua restrita ao administrador; as permissões de operações financeiras continuam válidas.
- Alterados `backend/finance_server.py`, `frontend/src/FinanceHub.js`, `frontend/src/TrainingPage.js`, testes relacionados e o guia.
- Verificação: 41 testes com banco simulado passaram e o frontend compilou. A API foi reiniciada e respondeu em `127.0.0.1:8002`; o frontend respondeu em `127.0.0.1:3001`. Nenhuma conta real foi alterada na verificação.

### 16/11/2026 — largura responsiva da tela de cartões

- A área **Meu cartão** deixou de ficar limitada a 470 px e agora pode crescer até 900 px, sem ultrapassar o espaço disponível na tela. Em telas menores, continua ocupando apenas a largura disponível e o carrossel mantém a rolagem horizontal.
- Alterado `frontend/src/FinanceHub.css`.
- Verificação: build do frontend passou; tela conferida em 390, 870 e 1440 px, com a área ajustada à largura e sem rolagem horizontal da página.

### 16/11/2026 — menu e relatórios financeiros

- Adicionado o menu **Relatórios**, visível para usuários com permissão de leitura de transações. A tela filtra por período, tipo e status; mostra totais, evolução mensal, despesas por categoria e transações detalhadas; exporta para CSV o resultado dos filtros.
- Transferências ficam fora do saldo do período. Pendências entram nos totais quando o filtro de status está em **Todos**. O acesso compartilhado respeita a permissão já existente de visualização de transações.
- Alterados `frontend/src/FinanceHub.js`, `frontend/src/FinanceHub.css`, este documento e o [guia do usuário](GUIA_USUARIO.md#relatórios).
- Verificação: `npm.cmd run build` passou; tela conferida em 320, 390, 870 e 1440 px, sem rolagem horizontal. Filtros, período inválido e exportação CSV com cabeçalho, linhas filtradas e BOM UTF-8 foram verificados no navegador.

### 16/11/2026 — acentuação dos nomes de categoria nos relatórios

- Corrigida somente a apresentação das grafias conhecidas **Alimenta??o** e **Sal?rio** para **Alimentação** e **Salário**, tanto no agrupamento por categoria quanto nos detalhes e no CSV. Os registros financeiros armazenados não são alterados.
- Alterado `frontend/src/FinanceHub.js`. Verificação: build passou; os nomes corrigidos foram conferidos no agrupamento, nos detalhes e no CSV.

### 16/11/2026 — Ajuda e usuários no menu da engrenagem

- **Ajuda** foi removida da navegação principal e adicionada ao menu da engrenagem; **Usuários** também fica nesse menu, apenas para administradores. A engrenagem fica visível para usuários compartilhados; o item de backup continua restrito ao titular dos dados. O menu se recolhe ao clicar fora.
- Alterados `frontend/src/FinanceHub.js`, `frontend/src/FinanceHub.css`, este documento e o [guia do usuário](GUIA_USUARIO.md).
- Verificação: build passou; no navegador, **Ajuda** e **Usuários** abriram pelo menu em desktop e celular, e o menu fechou após clique fora e após a navegação.

### 16/11/2026 — filtros, recorrências e importação de extratos

- A lista de transações ganhou busca por descrição/categoria e filtros combináveis de período, categoria e status. As grafias conhecidas com acento corrompido são corrigidas na apresentação em transações, painel, categorias, planejamento e relatórios; nenhum dado financeiro existente é regravado.
- Adicionadas recorrências semanais, mensais ou anuais para receitas e despesas. Não há geração automática: a pessoa confirma cada ocorrência, que é criada como Pendente; a próxima data avança e os registros anteriores permanecem se o lembrete for removido.
- Adicionada importação CSV/OFX com prévia local, mapeamento de colunas CSV, edição de tipo/categoria, seleção de conta ou cartão e sinalização de possíveis duplicados desmarcados. A gravação exige confirmação, é em lote e os lançamentos ficam Pendentes. Cada prévia aceita até 500 linhas e 5 MB.
- A área **Ajuda** foi atualizada com as aulas de Relatórios, Recorrências e Importar extrato, além das instruções atuais do menu da engrenagem.
- Alterados `backend/finance_server.py`, `backend/database.py`, `backend/tests/test_shared_permissions.py`, `frontend/src/FinanceHub.js`, `frontend/src/FinanceHub.css`, `frontend/src/FinanceManagementPages.js`, `frontend/src/FinanceFeaturesPages.js`, `frontend/src/financeLabels.js`, `frontend/src/statementImport.js`, `frontend/src/statementImport.test.js`, `frontend/src/TrainingPage.js`, este documento e o [guia do usuário](GUIA_USUARIO.md).
- Verificação: 44 testes de permissões e API passaram; os 3 testes do parser passaram; o build de produção compilou. A API ativa em 8002 confirmou as novas rotas no OpenAPI. No navegador, os formulários de recorrência e importação abriram, a prévia CSV mostrou Outros e Pendente, possíveis duplicados ficaram desmarcados, e a tela de transações não apresentou rolagem horizontal em 375 px. Nenhuma transação foi importada durante a conferência.

## Como manter este histórico

Em cada alteração futura, atualize as seções de funcionamento afetadas e acrescente uma entrada datada abaixo, ou crie um registro em [alterações](alteracoes/) e inclua o link aqui. Registre objetivo, arquivos ou áreas afetadas, comportamento anterior e novo, testes realizados e pendências. Diferencie o que foi implementado do que foi apenas planejado ou ainda não verificado; nunca registre segredos nem dados pessoais ou financeiros.
