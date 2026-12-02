import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CalendarDays, Check, Clock3, FileUp, Plus, Trash2 } from "lucide-react";
import { categoryLabel } from "@/financeLabels";
import { inferStatementType, parseCsvText, parseOfxText, parseStatementAmount, parseStatementDate } from "@/statementImport";

const currency = (value) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value) || 0);
const today = () => new Date().toISOString().slice(0, 10);
const formatDate = (value) => {
  if (!value) return "—";
  const parsed = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString("pt-BR");
};
const emptyErrors = { load: "", form: "", success: "" };

function PageHeading({ eyebrow, title, action }) {
  return <div className="fh-page-heading"><div><p className="fh-overline">{eyebrow}</p><h1>{title}</h1></div>{action}</div>;
}

function defaultCategory(categories, type) {
  const options = categories.filter((category) => category.type === type);
  return options.find((category) => category.name === "Outros")?.name || "";
}

export function RecurrencesPage({ recurrences, accounts, cards, categories, http, onChanged, canCreate, canDelete }) {
  const [form, setForm] = useState({
    type: "expense",
    description: "",
    amount: "",
    category: "",
    subcategory: "",
    account_id: "",
    card_id: "",
    payment_method: "Transferência",
    frequency: "monthly",
    next_due_date: today(),
  });
  const [errors, setErrors] = useState(emptyErrors);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState("");

  useEffect(() => {
    setForm((current) => ({
      ...current,
      category: current.category || defaultCategory(categories, current.type),
      account_id: current.account_id || accounts[0]?.id || "",
    }));
  }, [categories, accounts, form.type]);

  const field = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrors(emptyErrors);
    const payload = {
      ...form,
      amount: Number(form.amount),
      account_id: form.type === "income" || !form.card_id ? form.account_id : "",
      card_id: form.type === "expense" ? form.card_id : "",
      payment_method: form.type === "income" ? form.payment_method : null,
    };
    try {
      await http.post("/recurrences", payload);
      setForm((current) => ({ ...current, description: "", amount: "", subcategory: "", next_due_date: today() }));
      setErrors({ ...emptyErrors, success: "Lembrete recorrente criado. Nenhum lançamento foi registrado automaticamente." });
      await onChanged();
    } catch (requestError) {
      setErrors({ ...emptyErrors, form: requestError.response?.data?.detail || "Não foi possível salvar o lembrete." });
    } finally {
      setSaving(false);
    }
  };

  const confirmOccurrence = async (recurrence) => {
    if (!window.confirm(`Criar uma transação pendente para “${recurrence.description}” em ${formatDate(recurrence.next_due_date)}?`)) return;
    setActionId(recurrence.id);
    setErrors(emptyErrors);
    try {
      await http.post(`/recurrences/${recurrence.id}/confirm`);
      setErrors({ ...emptyErrors, success: "Transação pendente criada após sua confirmação." });
      await onChanged();
    } catch (requestError) {
      setErrors({ ...emptyErrors, form: requestError.response?.data?.detail || "Não foi possível registrar esta ocorrência." });
    } finally {
      setActionId("");
    }
  };

  const remove = async (recurrence) => {
    if (!window.confirm(`Remover o lembrete recorrente “${recurrence.description}”? Os lançamentos já criados serão mantidos.`)) return;
    setActionId(recurrence.id);
    setErrors(emptyErrors);
    try {
      await http.delete(`/recurrences/${recurrence.id}`);
      setErrors({ ...emptyErrors, success: "Lembrete removido. Os lançamentos existentes foram mantidos." });
      await onChanged();
    } catch (requestError) {
      setErrors({ ...emptyErrors, form: requestError.response?.data?.detail || "Não foi possível remover o lembrete." });
    } finally {
      setActionId("");
    }
  };

  const dueCount = recurrences.filter((item) => item.next_due_date <= today()).length;
  const categoriesForType = categories.filter((category) => category.type === form.type);
  const frequencyLabels = { weekly: "Semanal", monthly: "Mensal", yearly: "Anual" };

  return (
    <>
      <PageHeading eyebrow="LEMBRETES FINANCEIROS" title="Recorrências" />
      {errors.form && <p className="fh-error" role="alert">{errors.form}</p>}
      {errors.success && <p className="fh-success" role="status">{errors.success}</p>}
      <p className="fh-report-note">Os lembretes não criam lançamentos sozinhos. Na data prevista, confirme cada ocorrência para criar uma transação com status Pendente.</p>
      {canCreate && <section className="fh-panel fh-feature-panel">
        <div className="fh-section-heading"><div><h2>Novo lembrete</h2><p>Configure a movimentação e a próxima data prevista.</p></div><CalendarDays size={18} /></div>
        <form className="fh-form-grid" onSubmit={save}>
          <label className="fh-field">Tipo<select value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value, category: defaultCategory(categories, event.target.value), subcategory: "", card_id: "", payment_method: event.target.value === "income" ? "Transferência" : "" }))}><option value="expense">Despesa</option><option value="income">Receita</option></select></label>
          <label className="fh-field">Frequência<select value={form.frequency} onChange={(event) => field("frequency", event.target.value)}><option value="weekly">Semanal</option><option value="monthly">Mensal</option><option value="yearly">Anual</option></select></label>
          <label className="fh-field full">Descrição<input required maxLength={160} value={form.description} onChange={(event) => field("description", event.target.value)} placeholder="Ex.: Aluguel ou salário" /></label>
          <label className="fh-field">Valor<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => field("amount", event.target.value)} /></label>
          <label className="fh-field">Próxima data<input required type="date" value={form.next_due_date} onChange={(event) => field("next_due_date", event.target.value)} /></label>
          <label className="fh-field">Categoria<select required value={form.category} onChange={(event) => { field("category", event.target.value); field("subcategory", ""); }}><option value="">Selecione</option>{categoriesForType.map((category) => <option key={category.id} value={category.name}>{categoryLabel(category.name)}</option>)}</select></label>
          {categoriesForType.find((category) => category.name === form.category)?.subcategories?.length > 0 && <label className="fh-field">Subcategoria<select value={form.subcategory} onChange={(event) => field("subcategory", event.target.value)}><option value="">Selecione</option>{categoriesForType.find((category) => category.name === form.category).subcategories.map((subcategory) => <option key={subcategory}>{subcategory}</option>)}</select></label>}
          {form.type === "income" && <>
            <label className="fh-field">Forma de recebimento<select required value={form.payment_method} onChange={(event) => field("payment_method", event.target.value)}><option>Dinheiro</option><option>Transferência</option><option>Pix</option></select></label>
            <label className="fh-field">Conta de destino<select required value={form.account_id} onChange={(event) => field("account_id", event.target.value)}><option value="">Selecione</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
          </>}
          {form.type === "expense" && <>
            <label className="fh-field">Conta de origem<select required={!form.card_id} value={form.account_id} onChange={(event) => { field("account_id", event.target.value); if (event.target.value) field("card_id", ""); }}><option value="">{form.card_id ? "Usando cartão" : "Selecione"}</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
            <label className="fh-field">Cartão<select value={form.card_id} onChange={(event) => { field("card_id", event.target.value); if (event.target.value) field("account_id", ""); }}><option value="">Nenhum</option>{cards.map((card) => <option key={card.id} value={card.id}>{card.name} · {card.last4}</option>)}</select></label>
          </>}
          {errors.form && <p className="fh-error full" role="alert">{errors.form}</p>}
          <div className="fh-modal-actions full"><button className="fh-button fh-button-primary" disabled={saving}>{saving ? "Salvando..." : "Criar lembrete"}<Check size={16} /></button></div>
        </form>
      </section>}
      <section className="fh-panel fh-feature-panel">
        <div className="fh-section-heading"><div><h2>Lembretes cadastrados</h2><p>{dueCount} vencido(s) ou previsto(s) para hoje · {recurrences.length} no total</p></div><Clock3 size={18} /></div>
        {recurrences.length ? <div className="fh-management-list">
          {recurrences.map((item) => {
            const due = item.next_due_date <= today();
            const source = item.card_id
              ? `Cartão ${cards.find((card) => card.id === item.card_id)?.name || "não encontrado"}`
              : accounts.find((account) => account.id === item.account_id)?.name || "Conta não encontrada";
            return <article className="fh-feature-row" key={item.id}>
              <div className="fh-feature-row-copy">
                <strong>{item.description}</strong>
                <small>{item.type === "income" ? "Receita" : "Despesa"} · {categoryLabel(item.category)} · {source}</small>
                <small>{frequencyLabels[item.frequency]} · Próxima data: {formatDate(item.next_due_date)} · {currency(item.amount)}</small>
              </div>
              <div className="fh-feature-row-actions">
                <span className={`fh-status ${due ? "pending" : "settled"}`}>{item.next_due_date < today() ? "Atrasado" : due ? "Hoje" : "Agendado"}</span>
                {canCreate && due && <button className="fh-button fh-button-primary" disabled={actionId === item.id} onClick={() => confirmOccurrence(item)}>{actionId === item.id ? "Registrando..." : "Confirmar lançamento"}<Check size={15} /></button>}
                {canDelete && <button className="fh-icon-button danger" title="Remover lembrete" aria-label={`Remover lembrete de ${item.description}`} disabled={actionId === item.id} onClick={() => remove(item)}><Trash2 size={16} /></button>}
              </div>
            </article>;
          })}
        </div> : <div className="fh-chart-empty">Nenhum lembrete recorrente cadastrado.</div>}
      </section>
    </>
  );
}

const normalizeHeader = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const findColumn = (headers, pattern) => headers.findIndex((header) => pattern.test(normalizeHeader(header)));

export function StatementImportPage({ transactions, accounts, cards, categories, http, onChanged, canCreate }) {
  const [fileName, setFileName] = useState("");
  const [fileFormat, setFileFormat] = useState("");
  const [rawRows, setRawRows] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [hasHeader, setHasHeader] = useState(true);
  const [mapping, setMapping] = useState({ date: 0, description: 1, amount: 2, type: -1 });
  const [positiveType, setPositiveType] = useState("income");
  const [sourceKind, setSourceKind] = useState("account");
  const [sourceId, setSourceId] = useState("");
  const [rowEdits, setRowEdits] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const options = sourceKind === "card" ? cards : accounts;
    if (!options.some((item) => item.id === sourceId)) setSourceId(options[0]?.id || "");
  }, [sourceKind, accounts, cards, sourceId]);

  const dataRows = useMemo(() => {
    if (fileFormat !== "csv") return rawRows;
    return hasHeader ? rawRows.slice(1) : rawRows;
  }, [fileFormat, hasHeader, rawRows]);
  const activeHeaders = useMemo(() => {
    if (!headers.length) return [];
    return hasHeader ? headers : headers.map((_, index) => `Coluna ${index + 1}`);
  }, [headers, hasHeader]);

  const chooseFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    setError("");
    setSuccess("");
    setRowEdits({});
    setRawRows([]);
    setHeaders([]);
    setFileName("");
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("O arquivo deve ter no máximo 5 MB.");
      return;
    }
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!["csv", "ofx"].includes(extension)) {
      setError("Selecione um arquivo CSV ou OFX.");
      return;
    }
    try {
      const text = await file.text();
      if (extension === "ofx") {
        const parsed = parseOfxText(text);
        if (!parsed.length) throw new Error("Nenhuma transação OFX foi encontrada.");
        setFileFormat("ofx");
        setRawRows(parsed);
        setHeaders(["Data", "Descrição", "Valor", "Tipo"]);
        setHasHeader(false);
      } else {
        const parsed = parseCsvText(text);
        if (!parsed.rows.length) throw new Error("O CSV não contém linhas para importar.");
        setFileFormat("csv");
        setRawRows(parsed.rows);
        setHeaders(parsed.rows[0].map((value, index) => value.trim() || `Coluna ${index + 1}`));
        setHasHeader(true);
        const csvHeaders = parsed.rows[0];
        const dateColumn = findColumn(csvHeaders, /data|date|dt/);
        const descriptionColumn = findColumn(csvHeaders, /descricao|historico|memo|description|name/);
        const amountColumn = findColumn(csvHeaders, /valor|amount|montante|amt/);
        setMapping({
          date: dateColumn >= 0 ? dateColumn : 0,
          description: descriptionColumn >= 0 ? descriptionColumn : Math.min(1, csvHeaders.length - 1),
          amount: amountColumn >= 0 ? amountColumn : Math.min(2, csvHeaders.length - 1),
          type: findColumn(csvHeaders, /tipo|natureza|operacao|type|debit.*credit/),
        });
      }
      setFileName(file.name);
    } catch (parseError) {
      setFileFormat("");
      setError(parseError.message || "Não foi possível ler o arquivo.");
    }
  };

  const setRowField = (id, name, value) => {
    setRowEdits((current) => ({ ...current, [id]: { ...current[id], [name]: value } }));
  };

  const categoryOptions = (type) => categories.filter((category) => category.type === type);
  const mappedRows = useMemo(() => dataRows.map((raw, index) => {
    const id = `${fileName}-${index}`;
    const imported = fileFormat === "ofx";
    const dateValue = imported ? raw.date : raw[mapping.date];
    const amountValue = imported ? raw.amount : parseStatementAmount(raw[mapping.amount]);
    const explicitType = imported ? raw.type : inferStatementType(raw[mapping.type]);
    const type = sourceKind === "card" ? "expense" : explicitType || (Number(amountValue) < 0 ? "expense" : positiveType);
    const edited = rowEdits[id] || {};
    const finalType = sourceKind === "card" ? "expense" : edited.type || type;
    const requestedCategory = Object.prototype.hasOwnProperty.call(edited, "category")
      ? edited.category
      : defaultCategory(categories, finalType);
    const category = categories.some((item) => item.name === requestedCategory && item.type === finalType)
      ? requestedCategory
      : defaultCategory(categories, finalType);
    const date = imported ? parseStatementDate(dateValue) : parseStatementDate(dateValue);
    const amount = Math.abs(Number(amountValue) || 0);
    const description = String(imported ? raw.description : raw[mapping.description] || "").trim();
    const rowError = !date ? "Data inválida" : !Number.isFinite(Number(amountValue)) || !amount ? "Valor inválido" : !description ? "Descrição ausente" : !category ? "Cadastre uma categoria" : !sourceId ? "Selecione uma conta ou cartão" : "";
    return {
      id,
      date,
      description,
      amount,
      type: finalType,
      category,
      subcategory: edited.subcategory || "",
      include: edited.include ?? !rowError,
      rowError,
      reference: imported ? raw.reference : "",
    };
  }), [dataRows, fileFormat, fileName, mapping, sourceKind, positiveType, rowEdits, categories, sourceId]);

  const checkedRows = mappedRows.map((row) => {
    const duplicate = transactions.some((transaction) => (
      String(transaction.date || "").slice(0, 10) === row.date
      && transaction.type === row.type
      && Number(transaction.amount).toFixed(2) === Number(row.amount).toFixed(2)
      && (sourceKind === "card" ? transaction.card_id === sourceId : transaction.account_id === sourceId)
    ));
    const duplicateInFile = mappedRows.some((other) => other.id !== row.id
      && other.date === row.date
      && other.type === row.type
      && Number(other.amount).toFixed(2) === Number(row.amount).toFixed(2));
    const edited = rowEdits[row.id] || {};
    const include = edited.include ?? (!row.rowError && !duplicate && !duplicateInFile);
    return { ...row, duplicate: duplicate || duplicateInFile, include };
  });
  const selectedRows = checkedRows.filter((row) => row.include && !row.rowError);

  const importRows = async () => {
    setError("");
    setSuccess("");
    if (!canCreate) {
      setError("Você não tem permissão para criar transações.");
      return;
    }
    if (checkedRows.length > 500) {
      setError("Cada importação pode conter no máximo 500 linhas. Divida o arquivo e tente novamente.");
      return;
    }
    if (!selectedRows.length) {
      setError("Selecione ao menos uma linha válida para importar.");
      return;
    }
    setSaving(true);
    try {
      const payload = selectedRows.map((row) => ({
        type: row.type,
        description: row.description,
        amount: row.amount,
        category: row.category,
        subcategory: row.subcategory,
        account_id: sourceKind === "account" ? sourceId : "",
        card_id: sourceKind === "card" ? sourceId : "",
        payment_method: row.type === "income" ? "Transferência" : null,
        installment_count: 1,
        status: "Pendente",
        date: row.date,
      }));
      const { data } = await http.post("/transactions/import", { transactions: payload });
      setSuccess(`${data.imported_count} transação(ões) importada(s) como Pendente.`);
      setRawRows([]);
      setHeaders([]);
      setFileFormat("");
      setFileName("");
      setRowEdits({});
      try {
        await onChanged();
      } catch {
        setError("A importação foi concluída, mas a lista não foi atualizada. Recarregue a página para conferir.");
      }
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Não foi possível importar as transações.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeading eyebrow="IMPORTAÇÃO SEGURA" title="Importar extrato" />
      <p className="fh-report-note">CSV e OFX são conferidos antes de salvar. Os lançamentos começam como Pendente; possíveis duplicados ficam desmarcados para sua decisão. Nenhum dado é salvo ao selecionar o arquivo.</p>
      {error && <p className="fh-error" role="alert">{error}</p>}
      {success && <p className="fh-success" role="status">{success}</p>}
      <section className="fh-panel fh-feature-panel">
        <div className="fh-section-heading"><div><h2>Arquivo e origem</h2><p>Selecione um extrato e informe a conta ou o cartão.</p></div><FileUp size={18} /></div>
        <div className="fh-import-controls">
          <label className="fh-field full">Arquivo CSV ou OFX<input type="file" accept=".csv,.ofx,text/csv,application/x-ofx" onChange={chooseFile} /></label>
          <label className="fh-field">Origem<select value={sourceKind} onChange={(event) => setSourceKind(event.target.value)}><option value="account">Conta</option><option value="card" disabled={!cards.length}>Cartão</option></select></label>
          <label className="fh-field">Conta ou cartão<select required value={sourceId} onChange={(event) => setSourceId(event.target.value)}><option value="">Selecione</option>{(sourceKind === "card" ? cards : accounts).map((item) => <option key={item.id} value={item.id}>{item.name}{item.last4 ? ` · ${item.last4}` : ""}</option>)}</select></label>
          {fileFormat === "csv" && <>
            <label className="fh-field full fh-checkbox-field"><input type="checkbox" checked={hasHeader} onChange={(event) => setHasHeader(event.target.checked)} /> A primeira linha contém os nomes das colunas</label>
            <label className="fh-field">Coluna de data<select value={mapping.date} onChange={(event) => setMapping((current) => ({ ...current, date: Number(event.target.value) }))}>{activeHeaders.map((header, index) => <option key={index} value={index}>{header}</option>)}</select></label>
            <label className="fh-field">Coluna de descrição<select value={mapping.description} onChange={(event) => setMapping((current) => ({ ...current, description: Number(event.target.value) }))}>{activeHeaders.map((header, index) => <option key={index} value={index}>{header}</option>)}</select></label>
            <label className="fh-field">Coluna de valor<select value={mapping.amount} onChange={(event) => setMapping((current) => ({ ...current, amount: Number(event.target.value) }))}>{activeHeaders.map((header, index) => <option key={index} value={index}>{header}</option>)}</select></label>
            <label className="fh-field">Coluna de tipo (opcional)<select value={mapping.type} onChange={(event) => setMapping((current) => ({ ...current, type: Number(event.target.value) }))}><option value={-1}>Inferir pelo sinal do valor</option>{activeHeaders.map((header, index) => <option key={index} value={index}>{header}</option>)}</select></label>
            <label className="fh-field">Se positivo e sem tipo<select value={positiveType} onChange={(event) => setPositiveType(event.target.value)}><option value="expense">Despesa</option><option value="income">Receita</option></select></label>
          </>}
        </div>
      </section>
      {fileName && <section className="fh-panel fh-feature-panel">
        <div className="fh-section-heading"><div><h2>Prévia e conferência</h2><p>{fileName} · {checkedRows.length} linha(s) · {selectedRows.length} selecionada(s)</p></div></div>
        {checkedRows.length > 500 && <p className="fh-error" role="alert">O limite é 500 linhas por importação. Divida o arquivo para continuar.</p>}
        <div className="fh-table-wrap"><table className="fh-table fh-import-table">
          <thead><tr><th>Importar</th><th>Data</th><th>Descrição</th><th>Tipo</th><th className="align-right">Valor</th><th>Categoria</th><th>Conferência</th></tr></thead>
          <tbody>{checkedRows.map((row) => <tr key={row.id}>
            <td><input aria-label={`Importar ${row.description || "linha"}`} type="checkbox" disabled={Boolean(row.rowError)} checked={row.include} onChange={(event) => setRowField(row.id, "include", event.target.checked)} /></td>
            <td>{row.date ? formatDate(row.date) : "—"}</td>
            <td><strong>{row.description || "Sem descrição"}</strong>{row.reference && <small>Referência {row.reference}</small>}</td>
            <td>{sourceKind === "card" ? "Despesa" : <select aria-label={`Tipo de ${row.description || "linha"}`} value={row.type} onChange={(event) => { const type = event.target.value; setRowEdits((current) => ({ ...current, [row.id]: { ...current[row.id], type, category: defaultCategory(categories, type) } })); }}><option value="expense">Despesa</option><option value="income">Receita</option></select>}</td>
            <td className="fh-amount negative">{currency(row.amount)}</td>
            <td><select aria-label={`Categoria de ${row.description || "linha"}`} value={row.category} onChange={(event) => setRowField(row.id, "category", event.target.value)}>{categoryOptions(row.type).map((category) => <option key={category.id} value={category.name}>{categoryLabel(category.name)}</option>)}</select></td>
            <td>{row.rowError ? <span className="fh-import-warning"><AlertTriangle size={14} />{row.rowError}</span> : row.duplicate ? <span className="fh-import-warning"><AlertTriangle size={14} />Possível duplicado — decida se importa</span> : <span className="fh-status pending">Pendente</span>}</td>
          </tr>)}</tbody>
        </table></div>
        <div className="fh-import-footer"><p>{checkedRows.filter((row) => row.duplicate).length} possível(is) duplicado(s) sinalizado(s). Confirme os dados e marque as linhas que deseja incluir.</p><button className="fh-button fh-button-primary" disabled={saving || !canCreate || !selectedRows.length || checkedRows.length > 500} onClick={importRows}>{saving ? "Importando..." : `Importar ${selectedRows.length} selecionada(s)`}<Check size={16} /></button></div>
      </section>}
      {!canCreate && <p className="fh-management-description">Você pode preparar a prévia, mas precisa da permissão Criar em Transações para salvar os lançamentos.</p>}
    </>
  );
}
