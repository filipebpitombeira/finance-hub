# Limpeza do projeto (07/10/2026)

## Objetivo
Deixar o código limpo e fácil de entender, removendo sobras do projeto antigo (AssetGuard) que não faziam parte do Finance Hub.

## Como foi feito
Nada foi apagado. Tudo foi **movido** para `C:\Meus Projetos\Programa Financeiro_backup_limpeza`, mantendo a estrutura de pastas. Para desfazer, basta mover o item de volta.

## Verificação
- Antes de mover, conferi quais arquivos eram importados (`index.js` usa só `FinanceHub.js`; este usa `FinanceManagementPages.js` e `TrainingPage.js`).
- Depois: `craco build` compilou sem erros e `import finance_server` funcionou.
- Não rodei os testes do backend nem reabri a tela após a limpeza.

## O que saiu

| Item | Motivo |
|---|---|
| `frontend/src/App.js`, `AdminPage.js`, `AuditPage.js`, `App.css` | Telas do AssetGuard; nada importava |
| `frontend/src/components/`, `hooks/`, `constants/`, `lib/` | Só eram usados pelo `App.js` antigo |
| `frontend/components.json`, `frontend/yarn.lock` | Configuração/lockfile não usados (o projeto usa `package-lock.json`) |
| `backend/server.py` | API do AssetGuard; no fim já delegava ao `finance_server.py` |
| `backend/tests/backend_test.py`, `test_audit_rbac.py` | Testavam equipamentos/auditoria do AssetGuard |
| `auth_testing.md`, `design_guidelines.json`, `test_result.md`, `yarn.lock`, `README.md` (raiz) | Notas de outro projeto |
| `memory/`, `test_reports/`, `tests/` (raiz), `.ruff_cache/` | Relatórios e cache antigos |
| CSS `.fh-card-grid`, `.fh-card-details` | Estilos dos cartões antigos, sem uso |

## O que ficou
`backend/finance_server.py`, `database.py`, `migrate_mongodb.py`, `POSTGRESQL.md`, testes `test_finance_api.py` e `test_database_postgres.py`; no frontend `FinanceHub.js/.css`, `FinanceManagementPages.js`, `TrainingPage.js` e configurações.

## Atenção
A API agora sobe com `uvicorn finance_server:app` (o antigo `server:app` não existe mais).

## Sugestões futuras
- Remover do `package.json` dependências sem uso (Radix, shadcn etc.).
- Dividir o `FinanceHub.js` (~64 KB) em arquivos menores.
- Corrigir acentos corrompidos nas categorias padrão do `finance_server.py`.
