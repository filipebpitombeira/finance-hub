# Finance Hub

Sistema web de controle financeiro pessoal: contas, cartões, receitas, despesas, transferências, orçamentos e metas num só painel, com um assistente de IA (Gemini) que responde perguntas sobre os seus dados.

![Painel do Finance Hub](docs/screenshots/02-dashboard.png)

> As telas abaixo usam dados fictícios de demonstração.

## Funcionalidades

- **Painel** com saldo total, receitas e despesas do mês, pendências, fluxo de caixa dos últimos seis meses, despesas por categoria, cartões, orçamentos e metas.
- **Contas e carteiras** com saldo calculado a partir do saldo inicial e das transações efetivadas.
- **Cartões de crédito** com banco, bandeira, limite, dias de fechamento e vencimento, e limite usado/disponível.
- **Transações** com filtros por texto, tipo, período, categoria e status. Compras no cartão podem ser parceladas em até 36 vezes.
- **Recorrências** semanais, mensais ou anuais, que viram lançamentos pendentes só depois de confirmadas.
- **Importação de extrato** CSV/OFX com prévia, mapeamento de colunas e aviso de possíveis duplicados.
- **Relatórios** por período, com evolução mensal, despesas por categoria e exportação CSV.
- **Categorias** de receita e despesa, fixas ou variáveis, com subcategorias.
- **Planejamento** com orçamentos mensais por categoria e metas financeiras.
- **Usuários compartilhados**: o administrador concede acesso aos seus dados com permissões por módulo e ação (ver, criar, editar, excluir).
- **Assistente Gemini** que responde perguntas sobre o sistema e os dados do usuário, sem alterar nenhum registro.
- **Backup** em ZIP com os dados financeiros do usuário.

## Telas

| Login | Contas |
|---|---|
| ![Login](docs/screenshots/01-login.png) | ![Contas](docs/screenshots/03-contas.png) |

| Cartões | Transações |
|---|---|
| ![Cartões](docs/screenshots/04-cartoes.png) | ![Transações](docs/screenshots/05-transacoes.png) |

| Relatórios | Orçamentos e metas |
|---|---|
| ![Relatórios](docs/screenshots/06-relatorios.png) | ![Planejamento](docs/screenshots/08-planejamento.png) |

| Recorrências | Categorias |
|---|---|
| ![Recorrências](docs/screenshots/07-recorrencias.png) | ![Categorias](docs/screenshots/09-categorias.png) |

<p align="center"><img src="docs/screenshots/10-mobile.png" alt="Painel no celular" width="300"></p>

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Frontend | React, React Router, Axios, Recharts, Tailwind CSS |
| Backend | Python, FastAPI, Uvicorn, Pydantic |
| Banco de dados | PostgreSQL com SQLAlchemy Async, asyncpg e documentos JSONB |
| Autenticação | JWT e cookie HTTP-only, senhas com bcrypt |
| IA | Google Gen AI SDK (Gemini) |
| Testes | pytest |

## Arquitetura

```
Navegador (React)  ──HTTP /api──>  FastAPI  ──asyncpg──>  PostgreSQL
                                      │
                                      └──> Gemini (assistente, opcional)
```

A API fica sob `/api` e a documentação interativa é gerada pelo FastAPI em `/docs`.

## Como executar localmente

Requisitos: Python 3.12+, Node.js 18+ e PostgreSQL.

1. Crie um banco vazio no PostgreSQL, por exemplo `finance_hub`.
2. Copie `backend/.env.example` para `backend/.env` e preencha `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL` e `ADMIN_PASSWORD`. Para usar o assistente, defina `AI_ENABLED=true` e `GEMINI_API_KEY`. A `ADMIN_PASSWORD` só serve para criar a conta do administrador na primeira inicialização; depois disso, remova-a do `.env` e troque a senha pela tela de perfil.
3. Backend:

   ```powershell
   cd backend
   py -3 -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   .\.venv\Scripts\python.exe -m uvicorn finance_server:app --host 127.0.0.1 --port 8001
   ```

4. Frontend, em outro terminal:

   ```powershell
   cd frontend
   npm install
   $env:PORT = '3001'
   npm start
   ```

5. Acesse http://localhost:3001. A API e o Swagger ficam em http://127.0.0.1:8001/docs.

Mais detalhes em [docs/DOCUMENTACAO_E_EVOLUCAO.md](docs/DOCUMENTACAO_E_EVOLUCAO.md) e no [Guia do Usuário](docs/GUIA_USUARIO.md).

## Segurança das senhas e sessões

- Senhas guardadas com bcrypt (máximo de 72 bytes) e nunca devolvidas pela API.
- A sessão fica só num cookie `httponly`; o token não é enviado no corpo nem guardado no `localStorage`.
- Após 5 senhas erradas para o mesmo e-mail (ou 30 no mesmo IP) em 15 minutos, novas tentativas recebem `429`. O controle fica em memória e é zerado quando o servidor reinicia.
- Trocar a própria senha encerra as sessões nos outros dispositivos; a redefinição pelo administrador encerra todas.
- Em produção com HTTPS, o cookie é marcado como `Secure` automaticamente quando `FRONTEND_URL` começa com `https://` (ou defina `COOKIE_SECURE`).

## Atualizações pelo sistema

O administrador pode verificar e instalar novas versões publicadas no GitHub pela tela **Configurações → Atualizações**. O recurso vem desligado e só é habilitado pelo administrador, confirmando a própria senha; usuários comuns e compartilhados não veem a tela nem acessam as rotas.

- A instalação precisa ser um clone git deste repositório. O sistema compara o commit instalado com o branch `main` do GitHub (configurável em `UPDATE_REMOTE` e `UPDATE_BRANCH`) e lista as alterações novas. A versão exibida vem do arquivo `VERSION`.
- A atualização só avança em *fast-forward*. Se houver arquivos modificados localmente ou commits que não estão no GitHub, ela é bloqueada.
- Se `backend/requirements.txt` mudar, as dependências Python são reinstaladas; se `package.json` mudar, roda `npm install`; se existir `frontend/build`, a interface é recompilada. Em caso de falha, a versão anterior é restaurada.
- Quando o backend muda, o servidor reinicia conforme `UPDATE_RESTART_MODE`: `self` (padrão, reinicia sozinho com o mesmo comando), `exit` (apenas encerra, para quem usa NSSM/systemd) ou `none` (reinício manual).

Para publicar uma nova versão, atualize o arquivo `VERSION` e faça push para o `main`.

## Autor

Desenvolvido por **Filipe Pitombeira** · FLTEC.
