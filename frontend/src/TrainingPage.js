import { useState } from "react";
import { BookOpen, CalendarDays, CreditCard, FileUp, Goal, Landmark, LayoutDashboard, ListChecks, ReceiptText, Tags, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

const modules = [
  {
    id: "start",
    title: "Primeiros passos",
    icon: BookOpen,
    route: "/",
    action: "Abrir o painel",
    summary: "Uma sequência segura para começar a organizar suas finanças.",
    steps: [
      "Cadastre as contas que usa no dia a dia e informe o saldo inicial atual de cada uma.",
      "Revise as categorias padrão em Categorias e crie as que faltarem.",
      "Cadastre cartões com limite e datas de fechamento e vencimento.",
      "Registre receitas, despesas e transferências conforme acontecem.",
      "Consulte o Painel para acompanhar saldos e o resultado do mês.",
      "Use Recorrências para configurar lembretes e Importar extrato para conferir arquivos CSV ou OFX antes de salvar.",
    ],
    note: "Use os registros com prefixo TESTE apenas para demonstração e remova-os quando terminar.",
  },
  {
    id: "dashboard",
    title: "Painel",
    icon: LayoutDashboard,
    route: "/",
    action: "Ver painel",
    summary: "Acompanhe o resultado do mês, pendências e planejamento em uma visão única.",
    steps: [
      "Saldo total soma os saldos das contas. Somente lançamentos efetivados alteram esses saldos.",
      "Receitas e despesas efetivadas formam o saldo líquido do mês; a taxa abaixo mostra a proporção desse saldo sobre as receitas efetivadas.",
      "A faixa abaixo dos indicadores separa receitas e despesas pendentes e soma o limite disponível dos cartões.",
      "Use Nova receita, Nova despesa ou Transferir para abrir diretamente o tipo de lançamento desejado.",
      "O gráfico compara o fluxo de caixa dos últimos seis meses, e o gráfico de categorias considera as despesas efetivadas do mês.",
      "Os painéis inferiores mostram o uso dos orçamentos deste mês, limite dos cartões e progresso das metas; selecione Ver todos para gerenciar cada área.",
      "Transações recentes mostram origem, destino ou cartão, status e parcela. Transferências não contam como receita ou despesa.",
    ],
    note: "A taxa de poupança é calculada com receitas e despesas efetivadas. Sem receitas no mês, o painel informa que não há base para calcular a taxa.",
  },
  {
    id: "accounts",
    title: "Contas e carteiras",
    icon: Landmark,
    route: "/contas",
    action: "Gerenciar contas",
    summary: "Cadastre onde o dinheiro fica para acompanhar o saldo por origem.",
    steps: [
      "Abra Contas e escolha Nova conta.",
      "Informe um nome fácil de reconhecer, como Banco principal ou Carteira física.",
      "Escolha o tipo: conta corrente, conta digital, poupança, carteira, vale-refeição ou investimento.",
      "Digite o saldo atual como saldo inicial. Depois, os movimentos efetivados atualizam o saldo.",
      "Use o lápis para corrigir dados. Contas com lançamentos vinculados não podem ser excluídas.",
    ],
    note: "Uma transferência só pode ser feita entre contas diferentes cadastradas no seu usuário.",
  },
  {
    id: "categories",
    title: "Categorias e subcategorias",
    icon: Tags,
    route: "/categorias",
    action: "Organizar categorias",
    summary: "Classifique entradas e saídas para facilitar filtros e orçamentos.",
    steps: [
      "Abra Categorias e selecione Entrada ou Saída.",
      "Para despesas, marque a classificação como Fixa ou Variável.",
      "Adicione subcategorias separadas por vírgula, como Aluguel e Condomínio em Moradia.",
      "As categorias ficam disponíveis nos formulários de transações e nos orçamentos.",
      "Uma categoria vinculada a lançamentos ou orçamentos não pode ser removida; edite ou desvincule os registros primeiro.",
    ],
    note: "Para renomear uma categoria já usada, primeiro altere os lançamentos e orçamentos relacionados.",
  },
  {
    id: "income",
    title: "Registrar uma entrada",
    icon: Wallet,
    route: "/transacoes",
    action: "Abrir transações",
    summary: "Registre de onde veio o dinheiro, quanto entrou e em qual conta foi recebido.",
    steps: [
      "Em Transações, clique em Nova transação e selecione Receita.",
      "Informe uma descrição clara, como salário, serviço ou reembolso, além do valor e da categoria.",
      "Selecione a forma: Dinheiro, Transferência ou Pix.",
      "Escolha a conta de destino e informe a data.",
      "Marque Efetivado quando o valor já entrou; use Pendente para uma entrada esperada.",
    ],
    note: "Receitas exigem forma de recebimento e conta de destino. Pendências não alteram o saldo da conta.",
  },
  {
    id: "expense",
    title: "Registrar uma saída",
    icon: ReceiptText,
    route: "/transacoes",
    action: "Abrir transações",
    summary: "Registre o que foi pago, sua categoria e de onde saiu o dinheiro.",
    steps: [
      "Em Transações, clique em Nova transação e selecione Despesa.",
      "Informe descrição, valor, categoria e data. Se existir, escolha também uma subcategoria.",
      "Selecione uma conta de origem ou um cartão. Escolher um cartão limpa a conta de origem.",
      "Marque Efetivado quando já foi pago ou Pendente quando ainda será pago.",
      "Para compras no cartão, informe o número de parcelas; cada parcela ganha data mensal própria.",
      "Na lista, combine a busca por descrição ou categoria com os filtros de período, categoria e status.",
    ],
    note: "Despesas no cartão são contabilizadas no limite usado, mas não reduzem o saldo das contas.",
  },
  {
    id: "transfer",
    title: "Transferir entre contas",
    icon: ListChecks,
    route: "/transacoes",
    action: "Abrir transações",
    summary: "Mova dinheiro entre contas próprias sem duplicar receita ou despesa.",
    steps: [
      "Em Nova transação, selecione Transferência.",
      "Informe descrição, valor e data.",
      "Escolha uma conta de origem e outra diferente como destino.",
      "Use Efetivado depois que a transferência ocorrer; enquanto Pendente, os saldos não mudam.",
    ],
    note: "A transferência aparece uma vez no histórico e atualiza os dois saldos quando efetivada.",
  },
  {
    id: "reports",
    title: "Relatórios",
    icon: BookOpen,
    route: "/relatorios",
    action: "Abrir relatórios",
    summary: "Analise receitas, despesas e transferências em um período escolhido.",
    steps: [
      "Abra Relatórios e ajuste as datas inicial e final.",
      "Filtre por tipo de movimentação e status para atualizar os indicadores, o gráfico e a tabela.",
      "Despesas por categoria considera somente despesas; transferências ficam fora do saldo do período.",
      "Use Exportar CSV para baixar as linhas correspondentes aos filtros atuais.",
    ],
    note: "Os lançamentos pendentes são incluídos quando o filtro de status está em Todos.",
  },
  {
    id: "recurrences",
    title: "Lembretes recorrentes",
    icon: CalendarDays,
    route: "/recorrencias",
    action: "Gerenciar recorrências",
    summary: "Receba lembretes para movimentações repetidas sem criar lançamentos automáticos.",
    steps: [
      "Abra Recorrências e cadastre receita ou despesa com valor, categoria, origem, frequência e próxima data.",
      "Na data prevista, confira o lembrete e selecione Confirmar lançamento.",
      "Após sua confirmação, o sistema cria uma transação Pendente e avança a próxima data.",
      "Remover o lembrete não apaga transações já criadas.",
    ],
    note: "Nenhum lançamento é criado automaticamente. Transações confirmadas começam como Pendente e não alteram o saldo.",
  },
  {
    id: "statement-import",
    title: "Importar extrato CSV ou OFX",
    icon: FileUp,
    route: "/importar-extrato",
    action: "Importar extrato",
    summary: "Confira e ajuste os movimentos do arquivo antes de importar.",
    steps: [
      "Abra Importar extrato, selecione um arquivo CSV ou OFX e escolha a conta ou cartão de origem.",
      "No CSV, confira as colunas de data, descrição e valor; ajuste o mapeamento e o tipo se necessário.",
      "Revise cada linha e escolha a categoria. A categoria inicial é Outros quando disponível.",
      "Possíveis duplicados ficam desmarcados; decida manualmente se devem ser incluídos.",
      "Somente as linhas selecionadas e válidas são salvas, sempre com status Pendente.",
    ],
    note: "Selecionar o arquivo não grava nada. A importação só ocorre depois da revisão e do clique em Importar.",
  },
  {
    id: "cards",
    title: "Cartões e parcelamentos",
    icon: CreditCard,
    route: "/cartoes",
    action: "Gerenciar cartões",
    summary: "Acompanhe limite, uso, disponibilidade e compras parceladas.",
    steps: [
      "Abra Cartões, clique em Novo cartão e informe nome, bandeira, final, limite, fechamento e vencimento.",
      "Ao cadastrar uma despesa, escolha o cartão como origem.",
      "Informe de 1 a 36 parcelas. O sistema distribui o valor entre elas e cria as respectivas datas mensais.",
      "A página Cartões mostra limite total, valor usado e valor disponível.",
      "Na tabela de transações, cada parcela aparece com sua posição, como 2/10.",
    ],
    note: "O limite usado considera parcelas efetivadas e pendentes. As datas de fechamento/vencimento são informativas; o sistema ainda não gera faturas automaticamente. Arquivos CSV/OFX podem ser conferidos em Importar extrato.",
  },
  {
    id: "planning",
    title: "Orçamentos e metas",
    icon: Goal,
    route: "/planejamento",
    action: "Abrir planejamento",
    summary: "Defina limites mensais e acompanhe objetivos de longo prazo.",
    steps: [
      "Em Planejamento, crie um orçamento escolhendo categoria de despesa, mês e limite.",
      "Acompanhe o valor efetivado, o pendente e o restante do limite daquele mês.",
      "Para objetivos, crie uma meta com nome, valor-alvo, valor já guardado e data desejada.",
      "Atualize o valor guardado à medida que fizer novos aportes; o sistema recalcula o progresso.",
    ],
    note: "O progresso da meta é atualizado manualmente. Aportes ainda não são vinculados automaticamente a transações.",
  },
  {
    id: "profile-backup",
    title: "Perfil e backup",
    icon: BookOpen,
    route: "/",
    action: "Voltar ao painel",
    summary: "Mantenha seus dados de acesso e cópias de segurança em ordem.",
    steps: [
      "Clique no seu nome ou avatar para alterar sua senha. Apenas o administrador pode editar dados pessoais.",
      "Na barra lateral, abra o menu da engrenagem para acessar Ajuda e, para o titular, baixar o backup do banco em ZIP.",
      "Guarde o arquivo em local privado e seguro; ele contém os dados financeiros da sua conta.",
      "Para sair, use o botão de saída na barra lateral.",
    ],
    note: "O backup contém apenas os dados do usuário autenticado. Não compartilhe o arquivo publicamente.",
  },
  {
    id: "assistant",
    title: "Assistente Gemini",
    icon: BookOpen,
    route: "/",
    action: "Voltar ao painel",
    summary: "Pergunte como usar os módulos ou peça explicações sobre seus dados.",
    steps: [
      "Abra Assistente Gemini no botão flutuante do sistema.",
      "Pergunte sobre um fluxo, por exemplo como registrar uma receita ou criar um orçamento.",
      "Também pode perguntar sobre contas, limites, metas e movimentações efetivadas ou pendentes.",
      "A assistente orienta, mas não cria nem altera registros por você.",
    ],
    note: "Sua pergunta e um resumo financeiro são enviados ao Google Gemini. Não inclua senhas nem dados bancários sensíveis.",
  },
];

export default function TrainingPage() {
  const [activeId, setActiveId] = useState(modules[0].id);
  const activeIndex = modules.findIndex((item) => item.id === activeId);
  const active = modules[activeIndex];
  const Icon = active.icon;

  return (
    <>
      <div className="fh-page-heading">
        <div><p className="fh-overline">CENTRAL DE AJUDA</p><h1>Ajuda e treinamento</h1><p className="fh-management-description">Guias passo a passo para cada área do Finance Hub.</p></div>
      </div>
      <div className="fh-training-layout">
        <nav className="fh-training-nav" role="tablist" aria-label="Aulas do Finance Hub">
          {modules.map((item, index) => {
            const ModuleIcon = item.icon;
            return <button key={item.id} type="button" role="tab" aria-selected={item.id === activeId} className={item.id === activeId ? "active" : ""} onClick={() => setActiveId(item.id)}>
              <ModuleIcon size={17} /><span>{item.title}</span><small>{String(index + 1).padStart(2, "0")}</small>
            </button>;
          })}
        </nav>
        <article className="fh-panel fh-training-content" role="tabpanel" aria-labelledby={`training-${active.id}`}>
          <header className="fh-training-heading">
            <span className="fh-training-icon"><Icon size={20} /></span>
            <div><p className="fh-overline">AULA {String(activeIndex + 1).padStart(2, "0")} DE {String(modules.length).padStart(2, "0")}</p><h2 id={`training-${active.id}`}>{active.title}</h2><p>{active.summary}</p></div>
          </header>
          <ol className="fh-training-steps">
            {active.steps.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}</p></li>)}
          </ol>
          <aside className="fh-training-note"><strong>Importante</strong><p>{active.note}</p></aside>
          <div className="fh-training-footer">
            <Link className="fh-button fh-button-outline" to={active.route}>{active.action}</Link>
            <div className="fh-training-pager">
              <button className="fh-button fh-button-outline" type="button" disabled={activeIndex === 0} onClick={() => setActiveId(modules[activeIndex - 1].id)}>Anterior</button>
              <button className="fh-button fh-button-primary" type="button" disabled={activeIndex === modules.length - 1} onClick={() => setActiveId(modules[activeIndex + 1].id)}>Próxima aula</button>
            </div>
          </div>
        </article>
      </div>
    </>
  );
}
