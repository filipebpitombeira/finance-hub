import { useState } from "react";
import { Check, Pencil, Plus, Target, Tags, Trash2 } from "lucide-react";
import { categoryLabel } from "@/financeLabels";

const currency = (value) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value) || 0);
const currentMonth = () => new Date().toISOString().slice(0, 7);

function Heading({ eyebrow, title, description }) {
  return <div className="fh-page-heading"><div><p className="fh-overline">{eyebrow}</p><h1>{title}</h1>{description && <p className="fh-management-description">{description}</p>}</div></div>;
}

export function CategoriesPage({ categories, http, onChanged, canCreate, canEdit, canDelete }) {
  const emptyForm = { name: "", type: "expense", classification: "Variável", subcategories: "" };
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const field = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      name: form.name.trim(),
      type: form.type,
      classification: form.type === "expense" ? form.classification : null,
      subcategories: form.subcategories.split(",").map((value) => value.trim()).filter(Boolean),
    };
    try {
      await http[editing ? "put" : "post"](`/categories${editing ? `/${editing.id}` : ""}`, payload);
      setForm(emptyForm);
      setEditing(null);
      await onChanged();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Não foi possível salvar a categoria.");
    } finally {
      setSaving(false);
    }
  };

  const edit = (category) => {
    setEditing(category);
    setForm({
      name: category.name,
      type: category.type,
      classification: category.classification || "Variável",
      subcategories: (category.subcategories || []).join(", "),
    });
    setError("");
  };

  const remove = async (category) => {
    if (!window.confirm(`Excluir a categoria “${category.name}”?`)) return;
    setError("");
    try {
      await http.delete(`/categories/${category.id}`);
      if (editing?.id === category.id) {
        setEditing(null);
        setForm(emptyForm);
      }
      await onChanged();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Não foi possível excluir a categoria.");
    }
  };

  return (
    <>
      <Heading eyebrow="ORGANIZAÇÃO" title="Categorias" description="Organize entradas e saídas por tipo e subcategoria." />
      <div className="fh-management-grid">
        {(canCreate || (editing && canEdit)) && <section className="fh-panel">
          <div className="fh-section-heading"><div><h2>{editing ? "Editar categoria" : "Nova categoria"}</h2><p>Defina classificação e subcategorias.</p></div><Tags size={18} /></div>
          <form className="fh-form-grid" onSubmit={save}>
            <label className="fh-field full">Nome<input required maxLength={80} value={form.name} onChange={(event) => field("name", event.target.value)} placeholder="Ex.: Moradia" /></label>
            <label className="fh-field">Tipo<select value={form.type} onChange={(event) => field("type", event.target.value)}><option value="income">Entrada</option><option value="expense">Saída</option></select></label>
            {form.type === "expense" && <label className="fh-field">Classificação<select value={form.classification} onChange={(event) => field("classification", event.target.value)}><option>Fixa</option><option>Variável</option></select></label>}
            <label className="fh-field full">Subcategorias<input maxLength={500} value={form.subcategories} onChange={(event) => field("subcategories", event.target.value)} placeholder="Separe por vírgula: Aluguel, Condomínio" /></label>
            {error && <p className="fh-error full" role="alert">{error}</p>}
            <div className="fh-modal-actions full">
              {editing && <button type="button" className="fh-button fh-button-outline" onClick={() => { setEditing(null); setForm(emptyForm); setError(""); }}>Cancelar edição</button>}
              <button className="fh-button fh-button-primary" disabled={saving}>{saving ? "Salvando..." : editing ? "Salvar categoria" : "Adicionar categoria"}<Check size={16} /></button>
            </div>
          </form>
        </section>}
        <section className="fh-panel">
          <div className="fh-section-heading"><div><h2>Categorias cadastradas</h2><p>{categories.length} no total</p></div></div>
          <div className="fh-management-list">
            {categories.map((category) => <div className="fh-management-row" key={category.id}>
              <div><strong>{categoryLabel(category.name)}</strong><small>{category.type === "income" ? "Entrada" : `Saída${category.classification ? ` · ${category.classification.toLowerCase()}` : ""}`}{category.subcategories?.length ? ` · ${category.subcategories.map(categoryLabel).join(", ")}` : ""}</small></div>
              <div className="fh-row-actions">
                {canEdit && <button className="fh-icon-button" title="Editar categoria" aria-label={`Editar ${category.name}`} onClick={() => edit(category)}><Pencil size={15} /></button>}
                {canDelete && <button className="fh-icon-button danger" title="Excluir categoria" aria-label={`Excluir ${category.name}`} onClick={() => remove(category)}><Trash2 size={15} /></button>}
              </div>
            </div>)}
          </div>
        </section>
      </div>
    </>
  );
}

export function PlanningPage({ categories, budgets, goals, http, onChanged, canCreate, canEdit, canDelete }) {
  const expenseCategories = categories.filter((category) => category.type === "expense");
  const [budgetForm, setBudgetForm] = useState({ category: expenseCategories[0]?.name || "", month: currentMonth(), amount: "" });
  const [goalForm, setGoalForm] = useState({ name: "", target_amount: "", current_amount: "0", target_date: "", notes: "" });
  const [goalProgress, setGoalProgress] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const saveBudget = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await http.post("/budgets", { ...budgetForm, amount: Number(budgetForm.amount) });
      setBudgetForm((current) => ({ ...current, amount: "" }));
      await onChanged();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Não foi possível salvar o orçamento.");
    } finally {
      setSaving(false);
    }
  };

  const removeBudget = async (budget) => {
    if (!window.confirm(`Excluir orçamento de ${budget.category} para ${budget.month}?`)) return;
    try {
      await http.delete(`/budgets/${budget.id}`);
      await onChanged();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Não foi possível excluir o orçamento.");
    }
  };

  const saveGoal = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await http.post("/goals", {
        ...goalForm,
        target_amount: Number(goalForm.target_amount),
        current_amount: Number(goalForm.current_amount || 0),
      });
      setGoalForm({ name: "", target_amount: "", current_amount: "0", target_date: "", notes: "" });
      await onChanged();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Não foi possível criar a meta.");
    } finally {
      setSaving(false);
    }
  };

  const updateGoalProgress = async (goal) => {
    const currentAmount = Number(goalProgress[goal.id] ?? goal.current_amount);
    try {
      await http.put(`/goals/${goal.id}`, {
        name: goal.name,
        target_amount: goal.target_amount,
        current_amount: currentAmount,
        target_date: goal.target_date || "",
        notes: goal.notes || "",
      });
      await onChanged();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Não foi possível atualizar a meta.");
    }
  };

  const removeGoal = async (goal) => {
    if (!window.confirm(`Excluir a meta “${goal.name}”?`)) return;
    try {
      await http.delete(`/goals/${goal.id}`);
      await onChanged();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Não foi possível excluir a meta.");
    }
  };

  return (
    <>
      <Heading eyebrow="PLANEJAMENTO" title="Orçamentos e metas" description="Defina limites mensais por categoria e acompanhe objetivos financeiros." />
      {error && <div className="fh-error fh-page-error" role="alert">{error}<button onClick={() => setError("")} aria-label="Fechar aviso">×</button></div>}
      <div className="fh-management-grid">
        <section className="fh-panel">
          <div className="fh-section-heading"><div><h2>Novo orçamento</h2><p>Limite de despesa por categoria e mês.</p></div></div>
          {(canCreate || canEdit) && <form className="fh-form-grid" onSubmit={saveBudget}>
            <label className="fh-field full">Categoria<select required value={budgetForm.category} onChange={(event) => setBudgetForm({ ...budgetForm, category: event.target.value })}>{expenseCategories.map((category) => <option key={category.id} value={category.name}>{categoryLabel(category.name)}</option>)}</select></label>
            <label className="fh-field">Mês<input required type="month" value={budgetForm.month} onChange={(event) => setBudgetForm({ ...budgetForm, month: event.target.value })} /></label>
            <label className="fh-field">Limite<input required type="number" min="0.01" step="0.01" value={budgetForm.amount} onChange={(event) => setBudgetForm({ ...budgetForm, amount: event.target.value })} /></label>
            <button className="fh-button fh-button-primary full" disabled={saving}>{saving ? "Salvando..." : "Salvar orçamento"}<Check size={16} /></button>
          </form>}
          <div className="fh-management-list">
            {budgets.map((budget) => <div className="fh-management-row" key={budget.id}>
              <div className="fh-budget-copy"><strong>{categoryLabel(budget.category)} · {budget.month}</strong><small>Efetivado {currency(budget.spent)} · Pendente {currency(budget.pending)} · Limite {currency(budget.amount)}</small><div className="fh-progress-track"><i style={{ width: `${Math.min((budget.spent / budget.amount) * 100, 100)}%` }} /></div><small>Restante {currency(budget.remaining)}</small></div>
              {canDelete && <button className="fh-icon-button danger" title="Excluir orçamento" aria-label={`Excluir orçamento ${budget.category}`} onClick={() => removeBudget(budget)}><Trash2 size={15} /></button>}
            </div>)}
            {!budgets.length && <p className="fh-management-empty">Nenhum orçamento cadastrado.</p>}
          </div>
        </section>
        <section className="fh-panel">
          <div className="fh-section-heading"><div><h2>Nova meta</h2><p>Acompanhe objetivos de longo prazo.</p></div><Target size={18} /></div>
          {canCreate && <form className="fh-form-grid" onSubmit={saveGoal}>
            <label className="fh-field full">Nome<input required maxLength={100} value={goalForm.name} onChange={(event) => setGoalForm({ ...goalForm, name: event.target.value })} placeholder="Ex.: Reserva de emergência" /></label>
            <label className="fh-field">Valor-alvo<input required type="number" min="0.01" step="0.01" value={goalForm.target_amount} onChange={(event) => setGoalForm({ ...goalForm, target_amount: event.target.value })} /></label>
            <label className="fh-field">Já guardado<input type="number" min="0" step="0.01" value={goalForm.current_amount} onChange={(event) => setGoalForm({ ...goalForm, current_amount: event.target.value })} /></label>
            <label className="fh-field full">Data-alvo<input type="date" value={goalForm.target_date} onChange={(event) => setGoalForm({ ...goalForm, target_date: event.target.value })} /></label>
            <label className="fh-field full">Observações<textarea maxLength={500} rows={2} value={goalForm.notes} onChange={(event) => setGoalForm({ ...goalForm, notes: event.target.value })} /></label>
            <button className="fh-button fh-button-primary full" disabled={saving}>{saving ? "Salvando..." : "Criar meta"}<Plus size={16} /></button>
          </form>}
          <div className="fh-management-list">
            {goals.map((goal) => {
              const progress = Math.min((Number(goal.current_amount) / Number(goal.target_amount)) * 100, 100);
              return <div className="fh-management-row fh-goal-row" key={goal.id}>
                <div className="fh-budget-copy"><strong>{goal.name}</strong><small>{currency(goal.current_amount)} de {currency(goal.target_amount)}{goal.target_date ? ` · até ${goal.target_date}` : ""}</small><div className="fh-progress-track"><i style={{ width: `${progress}%` }} /></div><div className="fh-goal-progress">{canEdit && <><input aria-label={`Valor guardado para ${goal.name}`} type="number" min="0" step="0.01" value={goalProgress[goal.id] ?? goal.current_amount} onChange={(event) => setGoalProgress({ ...goalProgress, [goal.id]: event.target.value })} /><button className="fh-icon-button" title="Atualizar valor guardado" aria-label={`Atualizar progresso de ${goal.name}`} onClick={() => updateGoalProgress(goal)}><Check size={16} /></button></>}{canDelete && <button className="fh-icon-button danger" title="Excluir meta" aria-label={`Excluir meta ${goal.name}`} onClick={() => removeGoal(goal)}><Trash2 size={15} /></button>}</div></div>
              </div>;
            })}
            {!goals.length && <p className="fh-management-empty">Nenhuma meta cadastrada.</p>}
          </div>
        </section>
      </div>
    </>
  );
}
