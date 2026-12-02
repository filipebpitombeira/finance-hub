# Guia do Usuário — Finance Hub

## Objetivo

Este guia explica como cadastrar contas, categorizar movimentações, acompanhar cartões e planejar despesas e metas. O mesmo treinamento pode ser acessado dentro do sistema pelo menu **Ajuda**.

## Primeiros passos

1. Entre com seu e-mail e senha.
2. Em **Contas**, cadastre suas contas e carteiras com o saldo atual de cada uma.
3. Em **Categorias**, revise as categorias iniciais e crie subcategorias necessárias.
4. Em **Cartões**, cadastre cada cartão com limite e datas de fechamento e vencimento.
5. Registre receitas, despesas e transferências em **Transações**.
6. Consulte **Painel**, **Relatórios** e **Planejamento** para acompanhar os resultados.

## Painel

O painel apresenta saldo total, receitas e despesas efetivadas, saldo líquido do mês e taxa de poupança sobre as receitas efetivadas. Sem receitas no mês, a taxa não é calculada. A faixa abaixo dos indicadores separa receitas e despesas pendentes e soma o limite disponível dos cartões; pendências não alteram os saldos.

Use os atalhos **Nova receita**, **Nova despesa** e **Transferir** para abrir diretamente o tipo de lançamento correspondente. O gráfico compara o fluxo de caixa dos últimos seis meses, e o gráfico por categoria considera despesas efetivadas do mês.

Os painéis inferiores resumem orçamentos do mês, limite usado/disponível dos cartões e progresso das metas. Use **Ver todos** em cada painel para abrir a área completa. A lista de transações recentes mostra origem, destino ou cartão, status e parcela. Transferências não entram nos totais de receitas e despesas.

## Contas e carteiras

Em **Contas**, use **Nova conta** e informe nome, tipo e saldo inicial. Os tipos disponíveis são conta corrente, conta digital, poupança, carteira, vale-refeição e investimento.

O saldo é calculado a partir do saldo inicial e dos lançamentos efetivados associados à conta. Receitas aumentam o saldo; despesas e transferências de saída reduzem-no; transferências recebidas aumentam-no. Despesas lançadas em cartão não alteram o saldo da conta bancária.

Contas com transações vinculadas não podem ser excluídas até que os lançamentos sejam removidos ou transferidos para outra conta.

## Categorias e subcategorias

Em **Categorias**, crie entradas ou saídas. Para saídas, classifique como **Fixa** ou **Variável**. Subcategorias são opcionais e podem ser digitadas separadas por vírgulas.

O sistema cria categorias iniciais, como Salário, Freelance, Rendimentos, Moradia, Internet, Assinaturas, Mercado, Transporte, Lazer e Saúde. Você pode editar as categorias. Categorias com lançamentos ou orçamentos vinculados não podem ser removidas.

## Transações

Abra **Transações** e selecione **Nova transação**. Todo lançamento pede descrição, valor e data; receitas e despesas também pedem categoria.

### Receita

1. Selecione **Receita**.
2. Informe descrição, valor e categoria.
3. Selecione a forma recebida: Dinheiro, Transferência ou Pix.
4. Escolha a conta de destino.
5. Marque **Efetivado** quando o dinheiro já entrou ou **Pendente** quando ainda é esperado.

Receitas exigem conta de destino e forma de recebimento.

### Despesa

1. Selecione **Despesa**.
2. Informe descrição, valor, categoria, subcategoria opcional e data.
3. Escolha uma conta de origem ou um cartão.
4. Marque **Efetivado** quando já foi paga ou **Pendente** quando ainda será paga.
5. Se escolher cartão, informe o número de parcelas, de 1 a 36.

O valor parcelado é distribuído em parcelas mensais, com eventual centavo restante ajustado nas primeiras parcelas. Cada parcela aparece com sua data e posição, como **2/10**. Lançamentos no cartão afetam o limite usado, mas não o saldo da conta.

### Transferência

1. Selecione **Transferência**.
2. Informe descrição, valor e data.
3. Escolha contas diferentes de origem e destino.
4. Marque **Efetivado** depois que a transferência ocorrer ou **Pendente** enquanto ela estiver aguardando.

A transferência é um único lançamento que atualiza os dois saldos quando efetivada. Ela não conta como receita nem despesa.

### Status

- **Efetivado:** entra nos saldos e nos totais realizados.
- **Pendente:** fica visível nos totais pendentes, sem alterar o saldo atual.

Use as abas **Todas**, **Receitas**, **Despesas** e **Transferências** para filtrar a lista. A busca encontra termos da descrição ou categoria; os filtros de período, categoria e status podem ser combinados com as abas. Use **Limpar filtros** para voltar à lista completa. Os botões de lápis e lixeira permitem editar ou remover lançamentos. Parcelas podem ser administradas individualmente.

## Relatórios

Abra **Relatórios** no menu para analisar as movimentações. Por padrão, o período cobre os últimos 12 meses. Ajuste as datas inicial e final e filtre por tipo de transação ou status.

O resumo mostra receitas, despesas, saldo do período e transferências. O gráfico apresenta a evolução mensal de receitas e despesas, a lista lateral agrupa despesas por categoria e a tabela detalha os lançamentos encontrados. Transferências não entram no saldo; pendências são incluídas quando o status está em **Todos**.

Use **Exportar CSV** para baixar as transações que correspondem aos filtros atuais. O acesso ao menu exige permissão de visualização de **Transações**; usuários compartilhados veem somente os dados autorizados.

## Lembretes recorrentes

Abra **Recorrências** para cadastrar uma receita ou despesa com descrição, valor, categoria, conta ou cartão, frequência semanal, mensal ou anual e próxima data. A área mostra lembretes atrasados, previstos para hoje e futuros.

O sistema **não cria lançamentos automaticamente**. Quando um lembrete estiver vencido ou previsto para hoje, selecione **Confirmar lançamento** e confirme a ação. Isso cria uma transação com status **Pendente**, que não altera o saldo; a data da próxima ocorrência avança conforme a frequência. Remover o lembrete não remove transações que já foram criadas. A área exige permissão de visualização de Transações; criar ocorrências exige **Criar** e remover lembretes exige **Excluir**.

## Importar extrato CSV ou OFX

Abra **Importar extrato**, selecione um arquivo `.csv` ou `.ofx` de até 5 MB e escolha a conta ou o cartão de origem. O arquivo é lido no navegador e só as linhas selecionadas são enviadas depois da conferência.

Para CSV, confira ou altere o mapeamento de data, descrição, valor e, opcionalmente, tipo. O importador reconhece datas ISO e brasileiras e valores com separadores decimais comuns. Para CSV com uma única coluna de valor, valores negativos são tratados como despesas; o tipo de valores positivos sem coluna de tipo pode ser definido e também pode ser ajustado por linha. No OFX, o tipo inicial segue o sinal do valor. Se a origem escolhida for cartão, todas as linhas são despesas.

Na prévia, revise data, descrição, tipo, valor e categoria. A categoria padrão é **Outros** quando disponível, e pode ser alterada em cada linha. Possíveis duplicados, identificados por data, tipo, valor e origem, ficam desmarcados para decisão manual. Linhas inválidas devem ser corrigidas no arquivo/mapeamento ou deixadas de fora. Cada prévia aceita até 500 linhas; todas as linhas selecionadas são gravadas como **Pendente**, mesmo que o arquivo indique outro status. A importação não altera saldos até que as transações sejam efetivadas.

## Cartões de crédito

Em **Cartões**, cadastre nome, bandeira, últimos quatro dígitos, limite total, dia de fechamento e dia de vencimento. A tela apresenta limite, valor usado e valor disponível. O valor usado inclui despesas efetivadas e pendentes associadas ao cartão.

O sistema controla os dados e as parcelas cadastradas; ainda não gera faturas automaticamente. Compras de um extrato CSV/OFX podem ser conferidas e importadas pela área **Importar extrato**.

## Orçamentos

Em **Planejamento**, crie um orçamento escolhendo categoria de despesa, mês e limite. O acompanhamento mostra valor efetivado, valor pendente e limite restante. Apenas despesas efetivadas contam como gasto realizado.

## Metas

Na mesma página, crie uma meta com nome, valor-alvo, valor já guardado e, se desejar, data-alvo e observações. Atualize manualmente o valor guardado para acompanhar o progresso.

## Perfil e backup

Clique no seu nome ou avatar para alterar sua senha. Apenas o administrador pode editar os próprios dados de perfil; usuários comuns devem procurá-lo para alterar nome ou e-mail. A engrenagem na parte inferior da barra lateral abre a **Ajuda** e, para o titular dos dados, também permite baixar um arquivo ZIP da conta. Guarde o backup em local privado; ele contém informações financeiras.

## Usuários e permissões

O administrador configurado no backend pode abrir **Usuários** pelo menu da engrenagem e informar nome, e-mail e senha inicial para criar uma conta compartilhada. A senha deve ter pelo menos 8 caracteres e até 72 bytes em UTF-8. Após criar a conta, compartilhe a senha com segurança e oriente a pessoa a alterá-la no perfil.

O novo usuário compartilhado começa sem permissões. Para liberá-las:

Em **Gerenciar usuário**, selecione a pessoa para editar nome e e-mail em **Dados do usuário**. Em **Redefinir senha**, informe e confirme a nova senha; após a confirmação, todas as sessões anteriores dessa conta deixam de ser válidas. A nova senha deve ter pelo menos 8 caracteres e no máximo 72 bytes em UTF-8. O administrador pode alterar inclusive contas independentes: redefinir a senha permite entrar nessas contas, portanto faça isso somente com a autorização adequada.

As caixas por módulo ficam sempre visíveis em **Permissões de acesso**. Elas são habilitadas após selecionar um usuário e ativar o acesso compartilhado.

1. Em **Usuários**, selecione a pessoa em **Gerenciar usuário**.
2. Marque **Usar dados compartilhados do administrador** para conceder acesso ao conjunto financeiro do administrador.
3. Para cada módulo, marque **Visualizar**, **Criar**, **Editar** ou **Excluir** conforme necessário e clique em **Salvar permissões**.
4. A pessoa deve atualizar a página para ver os menus atualizados. A API verifica as permissões em cada requisição, inclusive após uma revogação.

Criar, editar e excluir exigem também visualizar o mesmo módulo. Criar ou editar transações exige visualizar contas, cartões e categorias; criar ou editar planejamento exige visualizar categorias. A tela marca essas dependências automaticamente. No planejamento, salvar um orçamento existente exige **Editar**; um novo exige **Criar**.

O painel e o assistente apresentam informações de vários módulos e, por isso, exigem visualização de todos eles. O backup fica disponível apenas ao titular dos dados, não aos usuários compartilhados. Alguns módulos exibem informações derivadas de outros, como saldo de conta calculado a partir das transações ou gasto de um orçamento. Transações também incluem referências a conta, cartão e categoria.

O administrador pode conceder ou retirar acesso compartilhado de usuários existentes. Os dados financeiros próprios anteriores permanecem separados, sem migração ou exclusão; ao desmarcar o compartilhamento, o usuário volta a acessar seus próprios dados. Cadastros feitos pela tela pública continuam independentes até receberem acesso compartilhado. O cadastro e a redefinição de senha não encerram a sessão do administrador. Esta área não permite editar o próprio administrador nem desativar contas.

Somente o administrador pode gerenciar usuários e alterar permissões. Usuários comuns podem alterar apenas a própria senha na área de perfil, não o nome, a data de nascimento ou a foto. As permissões financeiras concedidas continuam definindo o que podem fazer nos módulos financeiros.

## Assistente Gemini

O Gemini responde dúvidas sobre como usar os módulos e pode explicar os dados financeiros da conta autenticada. Ele oferece orientação, mas não cadastra, edita nem exclui informações. A mensagem e um resumo financeiro são enviados ao Google Gemini; não inclua senhas ou dados bancários sensíveis.

## Ajuda dentro do sistema

Clique na engrenagem na parte inferior da barra lateral e selecione **Ajuda** para navegar pelas aulas passo a passo de cada módulo, incluindo Relatórios, Recorrências e Importar extrato. Use **Anterior**, **Próxima aula** ou selecione uma aula diretamente na lista.
