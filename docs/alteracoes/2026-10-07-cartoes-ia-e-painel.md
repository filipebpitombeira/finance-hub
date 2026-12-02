# Cartões por banco, painel e IA (06–07/10/2026)

## 1. Aba Cartões no layout da referência
- `CardsPage` reescrita (`fh-card-showcase`): título "Meu cartão", botão "Adicionar cartão", carrossel de cartões, 5 ações rápidas (Nova despesa, Transferir, Receita, Histórico, Mais), menu Mais (editar/excluir) e resumo de limite.
- Sem cartões, aparece uma prévia identificada como exemplo.
- O Dashboard ganhou o widget "Meu cartão" com o mesmo componente `BankCard`.
- Arquivos: `frontend/src/FinanceHub.js`, `FinanceHub.css`.

## 2. Cor e bandeira conforme o banco
- **Backend** (`finance_server.py`): novo campo opcional `bank` em `CardInput` (padrão "Outro"); incluído no backup. O PUT/POST já gravam via `model_dump()`.
- **Frontend**: lista `BANK_THEMES` (Nubank, Itaú, Bradesco, Santander, Banco do Brasil, Caixa, Inter, C6, BTG, Mercado Pago, PicPay, Outro), cada um com degradê e cor de texto; campo "Banco" no formulário; componente `BrandLogo` desenha Visa, Mastercard, Elo e Amex (Hipercard como texto) via CSS.
- Cartões antigos sem banco usam o verde padrão.
- Cores e logos são aproximações, não as marcas oficiais.
- Criei dois cartões de teste ("Nubank Teste" e "Caixa Teste") na conta; exclua pelo menu Mais quando quiser.

## 3. Ajuste de texto no painel
- Cards de resumo: fonte com `clamp()` + `container-type`, valor em uma linha (CSS no fim de `FinanceHub.css`).
- Eixo do gráfico de fluxo de caixa: rótulos com uma casa decimal (0, 0.8k, 1.5k...), evitando "2k" repetido.
- Um comando meu corrompeu acentos no `FinanceHub.js`; revertido (recodificação 1252→UTF-8) e conferido na tela.
- Pendência de dados: transações de teste com categoria "Alimenta??o"/"Sal?rio" gravadas com acento quebrado; a API não permite editar transação.

## 4. IA (Gemini) não funcionava
- Causa: `GEMINI_MODEL='gemini-3.8-flash'` no `backend/.env` não respondia (timeout de 30 s no backend → erro 502). Chave e `AI_ENABLED=true` estavam corretos.
- Correção: modelo trocado para `gemini-3.5-flash` (responde em ~3 s); API reiniciada.
- Teste feito pela API (pergunta sobre saldo), não pelo chat da tela.
- Havia duas instâncias da API; ficou só a do `.venv`.

## Como rodar
- API: na pasta `backend`, `.venv\Scripts\python.exe -m uvicorn finance_server:app --host 127.0.0.1 --port 8001`
- Frontend: na pasta `frontend`, `node_modules\.bin\craco.cmd start` (porta 3000)
