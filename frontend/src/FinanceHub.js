import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  BookOpen,
  BriefcaseBusiness,
  Camera,
  CloudDownload,
  CalendarDays,
  Check,
  CreditCard,
  Download,
  Ellipsis,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Pencil,
  PiggyBank,
  Plus,
  Search,
  Send,
  Settings,
  Tags,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import "@/FinanceHub.css";
import { CategoriesPage, PlanningPage } from "@/FinanceManagementPages";
import { RecurrencesPage, StatementImportPage } from "@/FinanceFeaturesPages";
import { categoryLabel } from "@/financeLabels";
import TrainingPage from "@/TrainingPage";
import SystemUpdatePage from "@/SystemUpdatePage";

// Em desenvolvimento a API usa o mesmo host da página (localhost ou 127.0.0.1) para que
// o cookie de sessão httponly seja enviado: a sessão não fica mais no localStorage.
const API_ORIGIN = process.env.REACT_APP_API_URL || (
  process.env.NODE_ENV === "development"
    ? `${window.location.protocol}//${window.location.hostname}:8001`
    : process.env.REACT_APP_BACKEND_URL || ""
);
const http = axios.create({
  baseURL: `${API_ORIGIN.replace(/\/+$/, "")}/api`,
  withCredentials: true,
});
// Remove o token salvo por versões anteriores, que ficava exposto a scripts da página.
localStorage.removeItem("finance_token");

const chartColors = ["#1f6248", "#82a58c", "#c59a51", "#ad5141", "#647b75", "#c7d2c4", "#8a6c91"];
const permissionModules = [
  ["accounts", "Contas"], ["cards", "Cartões"], ["transactions", "Transações"],
  ["categories", "Categorias"], ["planning", "Planejamento"],
];
const permissionActions = [["view", "Visualizar"], ["create", "Criar"], ["edit", "Editar"], ["delete", "Excluir"]];
const can = (user, module, action = "view") => !user?.shared_owner_id || (user.permissions || []).includes(`${module}:${action}`);
const canAssistant = (user) => permissionModules.every(([module]) => can(user, module));
const canDashboard = canAssistant;
const currency = (value) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value) || 0);
const formatDate = (value) => {
  if (!value) return "—";
  const parsed = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString("pt-BR");
};
const today = () => new Date().toISOString().slice(0, 10);
const defaultReportStartDate = () => {
  const start = new Date(`${today().slice(0, 7)}-01T12:00:00Z`);
  start.setUTCMonth(start.getUTCMonth() - 11);
  return start.toISOString().slice(0, 10);
};

function Brand({ compact = false }) {
  return (
    <div className={`fh-brand${compact ? " compact" : ""}`}>
      <span className="fh-brand-mark">F</span>
      <span>Finance Hub</span>
    </div>
  );
}

function AuthPage({ onAuthenticated }) {
  const location = useLocation();
  const navigate = useNavigate();
  const registering = location.pathname === "/register";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { data } = await http.post(registering ? "/auth/register" : "/auth/login", form);
      await onAuthenticated(data);
      navigate("/");
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Não foi possível acessar sua conta.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="fh-auth-screen">
      <section className="fh-auth-story">
        <Brand />
        <div className="fh-story-copy">
          <p className="fh-overline">FINANÇAS EM EQUILÍBRIO</p>
          <h1>Controle total das suas finanças, sem ruído.</h1>
          <p>Sua vida financeira, organizada com clareza.</p>
          <div className="fh-story-stats">
            <div><span>Contas</span><strong>3+</strong></div>
            <div><span>Cartões</span><strong>∞</strong></div>
            <div><span>Transações</span><strong>∞</strong></div>
          </div>
        </div>
        <p className="fh-auth-copyright">© {new Date().getFullYear()} Finance Hub · <a className="fh-fltec-link" href="https://www.fltec.com.br" target="_blank" rel="noreferrer">FLTEC</a></p>
      </section>
      <section className="fh-auth-form-wrap">
        <div className="fh-language">PT</div>
        <form className="fh-auth-form" onSubmit={submit}>
          <p className="fh-overline">{registering ? "COMECE POR AQUI" : "ACESSE SUA CONTA"}</p>
          <h2>{registering ? "Crie sua conta" : "Bem-vindo de volta"}</h2>
          <p className="fh-auth-subtitle">{registering ? "Organize seu dinheiro com mais clareza." : "Acesse seu painel financeiro."}</p>
          {registering && (
            <label>Nome<input autoComplete="name" required minLength={2} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Seu nome" /></label>
          )}
          <label>E-mail<input autoComplete="email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="voce@exemplo.com" /></label>
          <div className="fh-auth-password-field">
            <span className="fh-auth-password-label">Senha</span>
            <div className="fh-password-control">
              <input id="auth-password" aria-label="Senha" autoComplete={registering ? "new-password" : "current-password"} type={showPassword ? "text" : "password"} required minLength={registering ? 8 : 1} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="••••••••" />
              <button className="fh-password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Ocultar senha" : "Exibir senha"} title={showPassword ? "Ocultar senha" : "Exibir senha"}>
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>
          {error && <div className="fh-error" role="alert">{error}</div>}
          <button className="fh-button fh-button-primary fh-auth-submit" disabled={submitting}>
            {submitting ? "Aguarde..." : registering ? "Criar conta" : "Entrar"}
            {!submitting && <ArrowRight size={17} />}
          </button>
          <p className="fh-auth-switch">
            {registering ? "Já tem uma conta?" : "Não tem uma conta?"}{" "}
            <Link to={registering ? "/login" : "/register"}>{registering ? "Entrar" : "Cadastrar"}</Link>
          </p>
        </form>
      </section>
    </main>
  );
}

function ProfileDialog({ user, onClose, onLogout, onSaved }) {
  const [profile, setProfile] = useState({
    name: user?.name || "",
    birth_date: user?.birth_date || "",
    avatar: user?.avatar || "",
  });
  const [profileError, setProfileError] = useState("");
  const [profileNotice, setProfileNotice] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current_password: "", new_password: "", confirm_password: "" });
  const [passwordError, setPasswordError] = useState("");
  const [passwordNotice, setPasswordNotice] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const selectAvatar = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setProfileError("Escolha uma imagem PNG ou JPG.");
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setProfileError("A foto deve ter no máximo 1,5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProfile((current) => ({ ...current, avatar: String(reader.result || "") }));
      setProfileError("");
      setProfileNotice("");
    };
    reader.onerror = () => setProfileError("Não foi possível ler a imagem.");
    reader.readAsDataURL(file);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setProfileError("");
    setProfileNotice("");
    try {
      const { data } = await http.put("/auth/profile", profile);
      onSaved(data);
      setProfileNotice("Perfil atualizado.");
    } catch (requestError) {
      setProfileError(requestError.response?.data?.detail || "Não foi possível salvar o perfil.");
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setPasswordError("");
    setPasswordNotice("");
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError("A confirmação da senha não corresponde.");
      return;
    }
    setSavingPassword(true);
    try {
      await http.post("/auth/change-password", {
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      });
      setPasswordForm({ current_password: "", new_password: "", confirm_password: "" });
      setPasswordNotice("Senha alterada com sucesso.");
      setPasswordOpen(false);
    } catch (requestError) {
      setPasswordError(requestError.response?.data?.detail || "Não foi possível alterar a senha.");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="fh-profile-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="fh-profile-panel" role="dialog" aria-modal="true" aria-labelledby="fh-profile-title">
        <header className="fh-profile-heading">
          <div>
            <p className="fh-overline">PERFIL DO USUÁRIO</p>
            <h2 id="fh-profile-title">{user?.name || "Usuário"}</h2>
            <p>{user?.email}</p>
          </div>
          <button className="fh-icon-button" onClick={onClose} aria-label="Fechar perfil"><X size={19} /></button>
        </header>

        {user?.is_admin && <form className="fh-profile-form" onSubmit={saveProfile}>
          <h3>Editar perfil</h3>
          <div className="fh-profile-photo-row">
            {profile.avatar ? <img className="fh-profile-photo" src={profile.avatar} alt="Foto do perfil" /> : <div className="fh-profile-photo fh-profile-photo-placeholder">{(profile.name || "U").slice(0, 1).toUpperCase()}</div>}
            <label className="fh-photo-picker"><Camera size={15} /> Alterar foto<input type="file" accept="image/png,image/jpeg" onChange={selectAvatar} /></label>
            <small>PNG ou JPG até 1,5 MB</small>
            {profile.avatar && <button type="button" className="fh-photo-remove" onClick={() => setProfile((current) => ({ ...current, avatar: "" }))}>Remover</button>}
          </div>
          <label className="fh-profile-field">Nome completo<input required minLength={2} maxLength={100} value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label>
          <label className="fh-profile-field">Data de nascimento<input type="date" value={profile.birth_date} onChange={(event) => setProfile({ ...profile, birth_date: event.target.value })} /></label>
          {profileError && <p className="fh-error" role="alert">{profileError}</p>}
          {profileNotice && <p className="fh-success" role="status">{profileNotice}</p>}
          <button className="fh-button fh-button-primary fh-profile-save" disabled={savingProfile}>{savingProfile ? "Salvando..." : "Salvar alterações"}</button>
        </form>}
        {!user?.is_admin && <p className="fh-management-description">Para alterar seus dados pessoais, procure o administrador. Você pode alterar sua senha abaixo.</p>}

        <section className="fh-profile-security">
          <h3>Segurança</h3>
          {passwordOpen ? (
            <form className="fh-password-form" onSubmit={savePassword}>
              <label className="fh-profile-field">Senha atual<input required type="password" autoComplete="current-password" value={passwordForm.current_password} onChange={(event) => setPasswordForm({ ...passwordForm, current_password: event.target.value })} /></label>
              <label className="fh-profile-field">Nova senha<input required minLength={8} type="password" autoComplete="new-password" value={passwordForm.new_password} onChange={(event) => setPasswordForm({ ...passwordForm, new_password: event.target.value })} /></label>
              <label className="fh-profile-field">Confirmar nova senha<input required minLength={8} type="password" autoComplete="new-password" value={passwordForm.confirm_password} onChange={(event) => setPasswordForm({ ...passwordForm, confirm_password: event.target.value })} /></label>
              {passwordError && <p className="fh-error" role="alert">{passwordError}</p>}
              <div className="fh-password-actions"><button type="button" className="fh-button fh-button-outline" onClick={() => { setPasswordOpen(false); setPasswordError(""); }}>Cancelar</button><button className="fh-button fh-button-primary" disabled={savingPassword}>{savingPassword ? "Salvando..." : "Salvar senha"}</button></div>
            </form>
          ) : (
            <>
              {passwordNotice && <p className="fh-success" role="status">{passwordNotice}</p>}
              <button className="fh-button fh-button-outline fh-password-change-button" onClick={() => { setPasswordOpen(true); setPasswordNotice(""); }}><KeyRound size={15} /> Alterar senha</button>
            </>
          )}
        </section>

        <footer className="fh-profile-footer"><button className="fh-profile-logout" onClick={onLogout}><LogOut size={16} /> Sair</button></footer>
      </section>
    </div>
  );
}

function AssistantPanel({ onClose }) {
  const [messages, setMessages] = useState([{ role: "assistant", content: "Olá! Posso explicar como usar o Finance Hub e ajudar a entender seus dados financeiros." }]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (event) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || loading) return;

    const history = messages.slice(-8);
    setMessages((current) => [...current, { role: "user", content: message }]);
    setDraft("");
    setLoading(true);
    setError("");
    try {
      const { data } = await http.post("/assistant/chat", { message, history });
      setMessages((current) => [...current, { role: "assistant", content: data.reply }]);
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Não foi possível consultar o Gemini.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="fh-assistant-panel" role="dialog" aria-modal="false" aria-labelledby="fh-assistant-title">
      <header className="fh-assistant-header">
        <span className="fh-assistant-icon"><MessageCircle size={17} /></span>
        <div><h2 id="fh-assistant-title">Assistente IA</h2><span>Gemini · Finance Hub</span></div>
        <button className="fh-icon-button" onClick={onClose} aria-label="Fechar assistente"><X size={18} /></button>
      </header>
      <p className="fh-assistant-privacy">Sua mensagem e um resumo das suas finanças serão enviados ao Google Gemini. Não inclua senhas ou dados bancários sensíveis.</p>
      <div className="fh-assistant-messages" role="log" aria-live="polite">
        {messages.map((message, index) => (
          <div className={`fh-chat-message ${message.role}`} key={`${message.role}-${index}`}>
            <p>{message.content}</p>
          </div>
        ))}
        {loading && <div className="fh-chat-message assistant"><p className="fh-assistant-typing">Pensando...</p></div>}
        {error && <p className="fh-assistant-error" role="alert">{error}</p>}
        <div ref={messagesEndRef} />
      </div>
      <form className="fh-assistant-form" onSubmit={sendMessage}>
        <textarea rows={2} maxLength={2000} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(event); } }} placeholder="Pergunte como usar o sistema ou sobre suas finanças..." aria-label="Mensagem para a assistente" />
        <button className="fh-assistant-send" type="submit" disabled={!draft.trim() || loading} aria-label="Enviar mensagem" title="Enviar mensagem"><Send size={17} /></button>
      </form>
    </section>
  );
}

function AppLayout({ user, onLogout, onUserUpdated, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsMenuRef = useRef(null);
  const settingsTriggerRef = useRef(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);
  const [backupError, setBackupError] = useState("");
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setMenuOpen(false);
    setSettingsOpen(false);
    setProfileOpen(false);
    setBackupError("");
  }, [location.pathname]);

  useEffect(() => {
    if (!settingsOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (settingsMenuRef.current?.contains(event.target) || settingsTriggerRef.current?.contains(event.target)) return;
      setSettingsOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [settingsOpen]);

  useEffect(() => {
    if (!user?.is_admin) return undefined;
    let cancelled = false;
    http.get("/system/updates")
      .then(({ data }) => (data.enabled ? http.get("/system/updates/check") : { data: { available: false } }))
      .then(({ data }) => { if (!cancelled) setUpdateAvailable(Boolean(data.available)); })
      .catch(() => { if (!cancelled) setUpdateAvailable(false); });
    return () => { cancelled = true; };
  }, [user?.is_admin]);

  const downloadBackup = async () => {
    setBackupLoading(true);
    setBackupError("");
    try {
      const { data } = await http.get("/backup", { responseType: "blob" });
      const objectUrl = URL.createObjectURL(new Blob([data], { type: "application/zip" }));
      const downloadLink = document.createElement("a");
      downloadLink.href = objectUrl;
      downloadLink.download = "finance-hub-backup.zip";
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      URL.revokeObjectURL(objectUrl);
      setSettingsOpen(false);
    } catch {
      setBackupError("Não foi possível gerar o backup. Tente novamente.");
    } finally {
      setBackupLoading(false);
    }
  };

  const links = [
    ...(canDashboard(user) ? [{ to: "/", label: "Painel", icon: LayoutDashboard, end: true }] : []),
    ...(can(user, "accounts") ? [{ to: "/contas", label: "Contas", icon: Wallet }] : []),
    ...(can(user, "cards") ? [{ to: "/cartoes", label: "Cartões", icon: CreditCard }] : []),
    ...(can(user, "transactions") ? [{ to: "/transacoes", label: "Transações", icon: ArrowLeftRight }] : []),
    ...(can(user, "transactions") ? [{ to: "/relatorios", label: "Relatórios", icon: FileText }] : []),
    ...(can(user, "transactions") ? [{ to: "/recorrencias", label: "Recorrências", icon: CalendarDays }] : []),
    ...(can(user, "transactions") ? [{ to: "/importar-extrato", label: "Importar extrato", icon: Download }] : []),
    ...(can(user, "categories") ? [{ to: "/categorias", label: "Categorias", icon: Tags }] : []),
    ...(can(user, "planning") ? [{ to: "/planejamento", label: "Planejamento", icon: Target }] : []),
  ];

  return (
    <div className="fh-app">
      <aside className={`fh-sidebar${menuOpen ? " open" : ""}`} aria-label="Menu principal">
        <div className="fh-sidebar-brand"><Brand /></div>
        <p className="fh-sidebar-label">MENU PRINCIPAL</p>
        <nav className="fh-navigation">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} title={label} className={({ isActive }) => `fh-nav-link${isActive ? " active" : ""}`}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="fh-sidebar-user">
          <button className="fh-profile-trigger" onClick={() => setProfileOpen(true)} aria-label="Abrir perfil do usuário">
            {user?.avatar ? <img className="fh-avatar" src={user.avatar} alt="" /> : <span className="fh-avatar">{(user?.name || "U").trim().slice(0, 1).toUpperCase()}</span>}
            <span className="fh-user-info"><strong>{user?.name || "Usuário"}</strong><span>{user?.is_admin ? "Administrador" : "Usuário"}</span></span>
          </button>
          <div className="fh-user-actions">
            <button ref={settingsTriggerRef} className="fh-sidebar-action" onClick={() => { setSettingsOpen((open) => !open); setBackupError(""); }} aria-label="Abrir menu de opções" aria-expanded={settingsOpen} aria-haspopup="menu" title={updateAvailable ? "Nova versão disponível" : "Ajuda e backup"}><Settings size={16} />{updateAvailable && <span className="fh-update-dot" aria-label="Nova versão disponível" />}</button>
            <button className="fh-sidebar-action" onClick={onLogout} aria-label="Sair" title="Sair"><LogOut size={16} /></button>
          </div>
        </div>
        <div className="fh-sidebar-credit"><span>Desenvolvido por <b>Filipe Pitombeira</b></span><a className="fh-fltec-link" href="https://www.fltec.com.br" target="_blank" rel="noreferrer">FLTEC</a></div>
        {settingsOpen && (
          <div ref={settingsMenuRef} className="fh-settings-menu" role="menu" aria-label="Menu de opções">
            <Link className="fh-settings-action" role="menuitem" to="/ajuda" onClick={() => setSettingsOpen(false)}>
              <BookOpen size={16} />
              <span>Ajuda</span>
            </Link>
            {user?.is_admin && <Link className="fh-settings-action" role="menuitem" to="/usuarios" onClick={() => setSettingsOpen(false)}>
              <UserRound size={16} />
              <span>Usuários</span>
            </Link>}
            {user?.is_admin && <Link className="fh-settings-action" role="menuitem" to="/atualizacoes" onClick={() => setSettingsOpen(false)}>
              <CloudDownload size={16} />
              <span>Atualizações</span>
              {updateAvailable && <span className="fh-update-badge">Nova</span>}
            </Link>}
            {!user?.shared_owner_id && <button className="fh-settings-action" role="menuitem" onClick={downloadBackup} disabled={backupLoading}>
              <FileText size={16} />
              <span>{backupLoading ? "Preparando backup..." : "Backup do banco (.ZIP)"}</span>
              {!backupLoading && <Download size={15} />}
            </button>}
            {backupError && <p className="fh-backup-error" role="alert">{backupError}</p>}
          </div>
        )}
      </aside>
      {profileOpen && <ProfileDialog user={user} onClose={() => setProfileOpen(false)} onLogout={onLogout} onSaved={onUserUpdated} />}
      {menuOpen && <button className="fh-sidebar-scrim" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} />}
      <div className="fh-content-column">
        <header className="fh-mobile-topbar">
          <Brand compact />
          <button className="fh-icon-button" type="button" aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} title={menuOpen ? "Fechar menu" : "Abrir menu"} onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </header>
        <main className="fh-main">{children}</main>
      </div>
      {assistantOpen && canAssistant(user) && <AssistantPanel onClose={() => setAssistantOpen(false)} />}
      {canAssistant(user) && <button className={`fh-assistant-launcher${assistantOpen ? " active" : ""}`} onClick={() => { setAssistantOpen((open) => !open); setSettingsOpen(false); }} aria-label={assistantOpen ? "Fechar assistente IA" : "Abrir assistente IA"} title={assistantOpen ? "Fechar assistente IA" : "Assistente Gemini"}>
        {assistantOpen ? <X size={18} /> : <MessageCircle size={18} />}<span>Assistente Gemini</span>
      </button>}
    </div>
  );
}

function PageHeading({ eyebrow, title, action }) {
  return (
    <div className="fh-page-heading">
      <div><p className="fh-overline">{eyebrow}</p><h1>{title}</h1></div>
      {action}
    </div>
  );
}

function Metric({ label, value, icon: Icon, tone, note }) {
  return (
    <section className={`fh-metric ${tone}`}>
      <div className="fh-metric-top"><span>{label}</span><span className="fh-metric-icon"><Icon size={18} /></span></div>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </section>
  );
}

function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="fh-empty-state">
      <div className="fh-empty-icon"><Icon size={24} /></div>
      <strong>{title}</strong>
      <p>{description}</p>
      {action}
    </div>
  );
}

function TransactionLine({ item, accountName, destinationAccountName, cardName, onEdit, onDelete }) {
  const isIncome = item.type === "income";
  const isTransfer = item.type === "transfer";
  const Icon = isTransfer ? ArrowLeftRight : isIncome ? ArrowDownLeft : ArrowUpRight;
  return (
    <tr>
      <td><div className={`fh-transaction-icon ${isIncome ? "income" : "expense"}`}><Icon size={17} /></div></td>
      <td><strong>{item.description}</strong><small>{categoryLabel(item.category || "Transferência")}{item.subcategory ? ` · ${categoryLabel(item.subcategory)}` : ""}</small></td>
      <td>{cardName ? `Cartão ${cardName}` : accountName || "Sem conta"}</td>
      <td>{isTransfer ? destinationAccountName || "Conta não encontrada" : isIncome ? item.payment_method || "Não informado" : "—"}</td>
      <td><span className={`fh-status ${item.status === "Pendente" ? "pending" : "settled"}`}>{item.status || "Efetivado"}</span>{item.installment_count > 1 && <small>Parcela {item.installment_number}/{item.installment_count}</small>}</td>
      <td>{formatDate(item.date)}</td>
      <td className={`fh-amount ${isTransfer ? "" : isIncome ? "positive" : "negative"}`}>{isTransfer ? "" : isIncome ? "+" : "−"}{currency(item.amount)}</td>
      <td className="fh-row-actions">
        {onEdit && <button className="fh-icon-button" title="Editar transação" aria-label="Editar transação" onClick={() => onEdit(item)}><Pencil size={15} /></button>}
        {onDelete && <button className="fh-icon-button danger" title="Excluir transação" aria-label="Excluir transação" onClick={() => onDelete(item)}><Trash2 size={15} /></button>}
      </td>
    </tr>
  );
}

function Dashboard({ data, accounts, cards, budgets, goals, user, onCreate }) {
  const cashflow = data?.cashflow || [];
  const categories = data?.expenses_by_category || [];
  const accountNames = Object.fromEntries(accounts.map((account) => [account.id, account.name]));
  const monthKey = today().slice(0, 7);
  const monthBudgets = budgets.filter((budget) => budget.month === monthKey);
  const netMonthlyFlow = Number(data?.monthly_income || 0) - Number(data?.monthly_expenses || 0);
  const savingsRate = Number(data?.monthly_income) > 0 ? Math.round((netMonthlyFlow / Number(data.monthly_income)) * 100) : null;
  const chartTooltip = { contentStyle: { border: "1px solid #e5e9e4", borderRadius: 8, fontSize: 12 }, formatter: (value) => currency(value) };
  return (
    <>
      <PageHeading eyebrow="PAINEL / MÊS ATUAL" title="Visão geral" action={can(user, "transactions", "create") && <div className="fh-dashboard-actions">
        <button className="fh-button fh-button-outline" onClick={() => onCreate("transaction", "income")}><TrendingUp size={16} /> Nova receita</button>
        <button className="fh-button fh-button-outline" onClick={() => onCreate("transaction", "expense")}><TrendingDown size={16} /> Nova despesa</button>
        <button className="fh-button fh-button-primary" onClick={() => onCreate("transaction", "transfer")}><ArrowLeftRight size={16} /> Transferir</button>
      </div>} />
      <div className="fh-metric-grid">
        <Metric label="Saldo total" value={currency(data?.total_balance)} icon={Wallet} tone="neutral" note={`${data?.active_accounts || 0} contas`} />
        <Metric label="Receitas efetivadas" value={currency(data?.monthly_income)} icon={TrendingUp} tone="income" />
        <Metric label="Despesas efetivadas" value={currency(data?.monthly_expenses)} icon={TrendingDown} tone="expense" />
        <Metric label="Saldo líquido do mês" value={currency(netMonthlyFlow)} icon={PiggyBank} tone={netMonthlyFlow >= 0 ? "income" : "expense"} note={savingsRate === null ? "Sem receitas efetivadas" : `${savingsRate}% da receita`} />
      </div>
      <div className="fh-pending-strip">
        <span><small>Receitas pendentes</small><strong>{currency(data?.pending_income)}</strong></span>
        <span><small>Despesas pendentes</small><strong>{currency(data?.pending_expenses)}</strong></span>
        <span><small>Limite disponível nos cartões</small><strong>{currency(cards.reduce((total, card) => total + Number(card.available ?? card.limit), 0))}</strong></span>
      </div>
      <div className="fh-dashboard-grid">
        <section className="fh-panel fh-chart-panel">
          <div className="fh-section-heading"><div><h2>Fluxo de caixa</h2><p>Receitas e despesas efetivadas · últimos 6 meses</p></div></div>
          {cashflow.some((month) => month.income || month.expenses) ? (
            <div className="fh-chart"><ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cashflow} margin={{ top: 10, right: 8, left: -14, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2b7253" stopOpacity={0.18} /><stop offset="95%" stopColor="#2b7253" stopOpacity={0.01} /></linearGradient>
                  <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#b74a3c" stopOpacity={0.14} /><stop offset="95%" stopColor="#b74a3c" stopOpacity={0.01} /></linearGradient>
                </defs>
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#849087", fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#849087", fontSize: 10 }} tickFormatter={(value) => value ? `${Number((value / 1000).toFixed(1))}k` : "0"} />
                <Tooltip {...chartTooltip} />
                <Area type="monotone" dataKey="income" name="Receitas" stroke="#276b4c" strokeWidth={2.5} fill="url(#incomeFill)" />
                <Area type="monotone" dataKey="expenses" name="Despesas" stroke="#b74a3c" strokeWidth={2} fill="url(#expenseFill)" />
              </AreaChart>
            </ResponsiveContainer></div>
          ) : <div className="fh-chart-empty">Nenhum dado disponível</div>}
          <div className="fh-chart-legend"><span><i className="income-dot" />Receitas</span><span><i className="expense-dot" />Despesas</span></div>
        </section>
        <section className="fh-panel fh-category-panel">
          <div className="fh-section-heading"><div><h2>Despesas por categoria</h2><p>Valores efetivados neste mês</p></div></div>
          {categories.length ? <>
            <div className="fh-pie-chart"><ResponsiveContainer width="100%" height="100%">
              <PieChart><Pie data={categories} dataKey="amount" nameKey="category" innerRadius={68} outerRadius={96} paddingAngle={3} stroke="none">
                {categories.map((entry, index) => <Cell key={entry.category} fill={chartColors[index % chartColors.length]} />)}
              </Pie><Tooltip {...chartTooltip} /></PieChart>
            </ResponsiveContainer><div className="fh-pie-total"><span>Total efetivado</span><strong>{currency(data?.monthly_expenses)}</strong></div></div>
            <div className="fh-category-legend">{categories.slice(0, 5).map((item, index) => <div key={item.category}><span><i style={{ background: chartColors[index % chartColors.length] }} />{categoryLabel(item.category)}</span><b>{currency(item.amount)}</b></div>)}</div>
          </> : <div className="fh-chart-empty">Nenhuma despesa efetivada neste mês</div>}
        </section>
      </div>
      <div className="fh-dashboard-planning-grid">
        <section className="fh-panel fh-dashboard-widget">
          <div className="fh-section-heading"><div><h2>Orçamentos do mês</h2><p>Realizado versus limite definido</p></div><Link className="fh-subtle-link" to="/planejamento">Ver todos <ArrowRight size={14} /></Link></div>
          {monthBudgets.length ? monthBudgets.slice(0, 4).map((budget) => <div className="fh-dashboard-progress" key={budget.id}>
            <div><strong>{budget.category}</strong><span>{currency(budget.spent)} de {currency(budget.amount)}</span></div>
            <div className="fh-progress-track"><i className={budget.spent > budget.amount ? "over" : ""} style={{ width: `${Math.min((budget.spent / budget.amount) * 100, 100)}%` }} /></div>
            <small>{currency(budget.pending)} pendentes · restante {currency(budget.remaining)}</small>
          </div>) : <EmptyState icon={Target} title="Sem orçamento para este mês" description="Defina limites por categoria em Planejamento." action={<Link className="fh-button fh-button-outline" to="/planejamento">Criar orçamento</Link>} />}
        </section>
        <section className="fh-panel fh-dashboard-widget fh-dashboard-card-widget">
          <div className="fh-section-heading"><div><h2>Meu cartão</h2><p>Limite e atalhos rápidos</p></div><Link className="fh-subtle-link" to="/cartoes">Ver todos <ArrowRight size={14} /></Link></div>
          {cards.length ? (() => {
            const card = cards[0];
            const usage = Math.min((Number(card.used || 0) / Number(card.limit || 1)) * 100, 100);
            return <>
              <BankCard card={card} holder={user?.name} compact />
              <div className="fh-dashboard-card-balance">
                <div><span>Disponível</span><strong>{currency(card.available ?? card.limit)}</strong></div>
                <span className="fh-card-limit-note">de {currency(card.limit)}</span>
              </div>
              <div className="fh-progress-track"><i style={{ width: `${usage}%` }} /></div>
              <div className="fh-card-quick-actions">
                {can(user, "transactions", "create") && <button type="button" onClick={() => onCreate("transaction", "expense")}><TrendingDown size={15} /><span>Nova despesa</span></button>}
                <Link to="/transacoes"><ArrowLeftRight size={15} /><span>Histórico</span></Link>
                <Link to="/cartoes"><CreditCard size={15} /><span>Gerenciar</span></Link>
              </div>
            </>;
          })() : <EmptyState icon={CreditCard} title="Nenhum cartão cadastrado" description="Cadastre um cartão para acompanhar limites e vencimentos." action={can(user, "cards", "create") && <button className="fh-button fh-button-outline" onClick={() => onCreate("card")}><Plus size={16} /> Adicionar cartão</button>} />}
        </section>
        <section className="fh-panel fh-dashboard-widget">
          <div className="fh-section-heading"><div><h2>Metas</h2><p>Progresso dos seus objetivos</p></div><Link className="fh-subtle-link" to="/planejamento">Ver todas <ArrowRight size={14} /></Link></div>
          {goals.length ? goals.slice(0, 4).map((goal) => <div className="fh-dashboard-progress" key={goal.id}>
            <div><strong>{goal.name}</strong><span>{Math.round((Number(goal.current_amount) / Number(goal.target_amount)) * 100)}%</span></div>
            <div className="fh-progress-track"><i style={{ width: `${Math.min((Number(goal.current_amount) / Number(goal.target_amount)) * 100, 100)}%` }} /></div>
            <small>{currency(goal.current_amount)} de {currency(goal.target_amount)}{goal.target_date ? ` · até ${formatDate(goal.target_date)}` : ""}</small>
          </div>) : <EmptyState icon={PiggyBank} title="Nenhuma meta cadastrada" description="Crie uma meta e acompanhe o valor guardado." action={<Link className="fh-button fh-button-outline" to="/planejamento">Criar meta</Link>} />}
        </section>
      </div>
      <section className="fh-panel fh-recent-panel">
        <div className="fh-section-heading"><div><h2>Transações recentes</h2><p>Receitas, despesas e transferências</p></div><Link className="fh-subtle-link" to="/transacoes">Ver todas <ArrowRight size={15} /></Link></div>
        {data?.recent_transactions?.length ? <TransactionTable transactions={data.recent_transactions} accounts={accountNames} cards={cards} /> : (
          <EmptyState icon={ArrowLeftRight} title="Nenhuma transação ainda" description="Registre receitas, despesas e transferências para acompanhar seu fluxo." action={can(user, "transactions", "create") && <button className="fh-button fh-button-outline" onClick={() => onCreate("transaction")}><Plus size={16} /> Nova transação</button>} />
        )}
      </section>
    </>
  );
}

function TransactionTable({ transactions, accounts, cards, onEdit, onDelete }) {
  const cardNames = Object.fromEntries((cards || []).map((card) => [card.id, card.name]));
  return (
    <div className="fh-table-wrap"><table className="fh-table">
      <thead><tr><th aria-label="Tipo" /><th>Descrição</th><th>Origem</th><th>Destino / forma</th><th>Status</th><th>Data</th><th className="align-right">Valor</th><th aria-label="Ações" /></tr></thead>
      <tbody>{transactions.map((item) => <TransactionLine key={item.id} item={item} accountName={accounts[item.account_id]} destinationAccountName={accounts[item.destination_account_id]} cardName={cardNames[item.card_id]} onEdit={onEdit} onDelete={onDelete} />)}</tbody>
    </table></div>
  );
}

function AccountsPage({ accounts, user, onCreate, onEdit, onDelete }) {
  const AccountIcon = ({ type }) => type === "Poupança" ? PiggyBank : type === "Investimento" ? BriefcaseBusiness : type === "Carteira" ? Wallet : Landmark;
  return (
    <>
      <PageHeading eyebrow="CARTEIRA" title="Contas" action={can(user, "accounts", "create") && <button className="fh-button fh-button-primary" onClick={() => onCreate("account")}><Plus size={17} /> Nova conta</button>} />
      {accounts.length ? <div className="fh-account-grid">{accounts.map((account) => {
        const Icon = AccountIcon({ type: account.type });
        return <article className="fh-account-item" key={account.id}>
          <div className="fh-account-top"><span className="fh-account-icon"><Icon size={20} /></span><div className="fh-item-actions">
            {can(user, "accounts", "edit") && <button className="fh-icon-button" title="Editar conta" aria-label="Editar conta" onClick={() => onEdit("account", account)}><Pencil size={15} /></button>}
            {can(user, "accounts", "delete") && <button className="fh-icon-button danger" title="Excluir conta" aria-label="Excluir conta" onClick={() => onDelete("account", account)}><Trash2 size={15} /></button>}
          </div></div>
          <p className="fh-account-type">{account.type}</p><h2>{account.name}</h2>
          <span className="fh-balance-label">Saldo atual</span><strong className="fh-account-balance">{currency(account.balance)}</strong>
        </article>;
      })}</div> : <section className="fh-panel fh-empty-panel"><EmptyState icon={Wallet} title="Nenhuma conta ainda" description="Adicione sua primeira conta para começar a organizar seu dinheiro." action={can(user, "accounts", "create") && <button className="fh-button fh-button-primary" onClick={() => onCreate("account")}><Plus size={16} /> Nova conta</button>} /></section>}
    </>
  );
}

function CardsPage({ cards, user, onCreate, onEdit, onDelete }) {
  const [selectedCardId, setSelectedCardId] = useState(() => cards[0]?.id);
  const [moreOpen, setMoreOpen] = useState(false);
  const selectedCard = cards.find((card) => card.id === selectedCardId) || cards[0];
  const usedPercent = selectedCard ? Math.min((Number(selectedCard.used || 0) / Number(selectedCard.limit || 1)) * 100, 100) : 0;

  return (
    <>
      <PageHeading eyebrow="CRÉDITO" title="Cartões" />
      <section className="fh-card-showcase">
        <header className="fh-card-showcase-heading">
          <div><h2>Meu cartão</h2><p>Ações rápidas</p></div>
          {can(user, "cards", "create") && <button className="fh-button fh-button-outline" onClick={() => onCreate("card")}><Plus size={16} /> Adicionar cartão</button>}
        </header>
        {selectedCard ? <>
          <div className="fh-card-rail" aria-label="Seus cartões">
            {cards.map((card, index) => (
              <button className={`fh-card-carousel-item${card.id === selectedCard.id ? " selected" : ""}`} type="button" key={card.id} aria-pressed={card.id === selectedCard.id} onClick={() => { setSelectedCardId(card.id); setMoreOpen(false); }}>
                <BankCard card={card} tone={index % 3} holder={user?.name} compact />
                <span className="fh-card-carousel-available"><small>Disponível</small><strong>{currency(card.available ?? card.limit)}</strong></span>
              </button>
            ))}
          </div>
          <div className="fh-card-quick-actions">
            {can(user, "transactions", "create") && <><button type="button" onClick={() => onCreate("transaction", "expense", selectedCard.id)}><CreditCard size={19} /><span>Nova despesa</span></button>
            <button type="button" onClick={() => onCreate("transaction", "transfer")}><ArrowLeftRight size={19} /><span>Transferir</span></button>
            <button type="button" onClick={() => onCreate("transaction", "income")}><ArrowDownLeft size={19} /><span>Receita</span></button></>}
            {can(user, "transactions") && <Link to="/transacoes"><BookOpen size={19} /><span>Histórico</span></Link>}
            {(can(user, "cards", "edit") || can(user, "cards", "delete")) && <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((open) => !open)}><Ellipsis size={19} /><span>Mais</span></button>}
          </div>
          {moreOpen && <div className="fh-card-more-menu">
            {can(user, "cards", "edit") && <button type="button" onClick={() => { setMoreOpen(false); onEdit("card", selectedCard); }}><Pencil size={15} /> Editar cartão</button>}
            {can(user, "cards", "delete") && <button type="button" onClick={() => { setMoreOpen(false); onDelete("card", selectedCard); }}><Trash2 size={15} /> Excluir cartão</button>}
          </div>}
          <div className="fh-card-selected-summary">
            <div className="fh-card-selected-heading"><div><small>Limite disponível</small><strong>{currency(selectedCard.available ?? selectedCard.limit)}</strong></div><span>{Math.round(usedPercent)}% utilizado</span></div>
            <div className="fh-progress-track"><i style={{ width: `${usedPercent}%` }} /></div>
            <div className="fh-card-selected-details"><span>Limite total <b>{currency(selectedCard.limit)}</b></span><span>Utilizado <b>{currency(selectedCard.used || 0)}</b></span><span>Fecha dia <b>{selectedCard.closing_day}</b></span><span>Vence dia <b>{selectedCard.due_day}</b></span></div>
          </div>
        </> : <>
          <div className="fh-card-preview">
            <BankCard card={{ name: "Prévia do seu cartão", brand: "Visa", last4: "0000" }} holder="Titular" compact />
            <span>Exemplo visual · seus dados não são exibidos nesta prévia</span>
          </div>
          <div className="fh-card-quick-actions">
            <button type="button" disabled><CreditCard size={19} /><span>Nova despesa</span></button>
            <button type="button" disabled><ArrowLeftRight size={19} /><span>Transferir</span></button>
            <button type="button" disabled><ArrowDownLeft size={19} /><span>Receita</span></button>
            <button type="button" disabled><BookOpen size={19} /><span>Histórico</span></button>
            <button type="button" disabled><Ellipsis size={19} /><span>Mais</span></button>
          </div>
          <p className="fh-card-empty-hint">Adicione um cartão para acompanhar seu limite e habilitar as ações rápidas.</p>
        </>}
      </section>
    </>
  );
}

const BANK_THEMES = {
  Nubank: ["#8a05be", "#4b0082", "#fff"],
  Itaú: ["#ff7a00", "#003399", "#fff"],
  Bradesco: ["#cc092f", "#7a0019", "#fff"],
  Santander: ["#ec0000", "#a00000", "#fff"],
  "Banco do Brasil": ["#fae128", "#0b3d91", "#0b2a6b"],
  "Caixa": ["#005ca9", "#f39200", "#fff"],
  Inter: ["#ff7a00", "#c25400", "#fff"],
  C6: ["#2b2b2b", "#0a0a0a", "#fff"],
  BTG: ["#0b2a4a", "#031322", "#fff"],
  "Mercado Pago": ["#00a8e8", "#0066b3", "#fff"],
  PicPay: ["#21c25e", "#0f7a38", "#fff"],
  Outro: ["#12b886", "#0b6b52", "#fff"],
};
const BANK_NAMES = Object.keys(BANK_THEMES);

function BrandLogo({ brand }) {
  const name = String(brand || "").toLowerCase();
  if (name === "mastercard") return <span className="fh-brand-logo mc" aria-label="Mastercard"><i /><i /></span>;
  if (name === "visa") return <span className="fh-brand-logo visa" aria-label="Visa">VISA</span>;
  if (name === "elo") return <span className="fh-brand-logo elo" aria-label="Elo">elo</span>;
  if (name === "american express") return <span className="fh-brand-logo amex" aria-label="American Express">AMEX</span>;
  return <span className="fh-brand-logo text" aria-label={brand}>{brand}</span>;
}

function BankCard({ card, holder, compact = false, tone = 0 }) {
  const theme = BANK_THEMES[card.bank];
  const style = theme ? { background: `linear-gradient(135deg, ${theme[0]}, ${theme[1]})`, color: theme[2] } : undefined;
  return (
    <div className={`fh-payment-card card-tone-${theme ? "bank" : tone}${compact ? " compact" : ""}`} style={style} role="img" aria-label={`Cartão ${card.bank || ""} ${card.brand}, final ${card.last4}`}>
      <div className="fh-payment-card-top"><span>{card.bank && card.bank !== "Outro" ? card.bank : card.name}</span><span className="fh-payment-card-brand">{card.bank && card.bank !== "Outro" ? card.name : ""}</span></div>
      <div className="fh-payment-card-middle"><span className="fh-payment-chip" aria-hidden="true"><i /><i /><i /><i /></span><span className="fh-payment-contactless" aria-hidden="true">)))</span></div>
      <p className="fh-payment-number">•••• &nbsp;•••• &nbsp;•••• &nbsp;{card.last4}</p>
      <div className="fh-payment-card-bottom"><div><small>Titular</small><strong>{holder || "Meu cartão"}</strong></div><BrandLogo brand={card.brand} /></div>
    </div>
  );
}

function TransactionsPage({ transactions, accounts, cards, categories, user, onCreate, onEdit, onDelete }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const validDateRange = !startDate || !endDate || startDate <= endDate;
  const filtered = validDateRange ? transactions.filter((item) => {
    const date = String(item.date || "").slice(0, 10);
    const status = item.status || "Efetivado";
    const query = search.trim().toLocaleLowerCase("pt-BR");
    const searchable = [item.description, categoryLabel(item.category), categoryLabel(item.subcategory)]
      .filter(Boolean).join(" ").toLocaleLowerCase("pt-BR");
    return (filter === "all" || item.type === filter)
      && (!query || searchable.includes(query))
      && (!startDate || date >= startDate)
      && (!endDate || date <= endDate)
      && (!categoryFilter || item.category === categoryFilter)
      && (statusFilter === "all" || status === statusFilter);
  }).sort((first, second) => String(second.date).localeCompare(String(first.date))) : [];
  const accountNames = Object.fromEntries(accounts.map((account) => [account.id, account.name]));
  const categoryOptions = [...new Set(categories.map((category) => category.name))]
    .sort((first, second) => categoryLabel(first).localeCompare(categoryLabel(second), "pt-BR"));
  const resetFilters = () => {
    setFilter("all");
    setSearch("");
    setStartDate("");
    setEndDate("");
    setCategoryFilter("");
    setStatusFilter("all");
  };
  return (
    <>
      <PageHeading eyebrow="MOVIMENTAÇÕES" title="Transações" action={can(user, "transactions", "create") && <button className="fh-button fh-button-primary" onClick={() => onCreate("transaction")}><Plus size={17} /> Nova transação</button>} />
      <div className="fh-tabs" role="tablist" aria-label="Filtrar transações">
        {[{ value: "all", label: "Todas" }, { value: "income", label: "Receitas" }, { value: "expense", label: "Despesas" }, { value: "transfer", label: "Transferências" }].map((tab) => <button key={tab.value} role="tab" aria-selected={filter === tab.value} className={filter === tab.value ? "active" : ""} onClick={() => setFilter(tab.value)}>{tab.label}</button>)}
      </div>
      <section className="fh-panel fh-advanced-filters" aria-label="Filtros de transações">
        <label className="fh-field">Buscar<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Descrição ou categoria" /></label>
        <label className="fh-field">De<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
        <label className="fh-field">Até<input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
        <label className="fh-field">Categoria<select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="">Todas</option>{categoryOptions.map((category) => <option key={category} value={category}>{categoryLabel(category)}</option>)}</select></label>
        <label className="fh-field">Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">Todos</option><option>Efetivado</option><option>Pendente</option></select></label>
        <button className="fh-button fh-button-outline fh-filter-reset" type="button" onClick={resetFilters}>Limpar filtros</button>
      </section>
      {!validDateRange && <p className="fh-error" role="alert">A data inicial deve ser anterior ou igual à data final.</p>}
      <section className="fh-panel fh-transactions-panel">
        {filtered.length ? <TransactionTable transactions={filtered} accounts={accountNames} cards={cards} onEdit={can(user, "transactions", "edit") ? onEdit : null} onDelete={can(user, "transactions", "delete") ? onDelete : null} /> : transactions.length ? <div className="fh-chart-empty">{validDateRange ? "Nenhuma transação corresponde aos filtros selecionados." : "Corrija o período para visualizar as transações."}</div> : <EmptyState icon={ArrowLeftRight} title="Nenhuma transação ainda" description="Registre receitas e despesas para ver seu fluxo de caixa." action={can(user, "transactions", "create") && <button className="fh-button fh-button-outline" onClick={() => onCreate("transaction")}><Plus size={16} /> Nova transação</button>} />}
      </section>
    </>
  );
}

function ReportsPage({ transactions, accounts, cards }) {
  const [startDate, setStartDate] = useState(defaultReportStartDate);
  const [endDate, setEndDate] = useState(today);
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const validDateRange = Boolean(startDate && endDate && startDate <= endDate);
  const accountNames = Object.fromEntries(accounts.map((account) => [account.id, account.name]));
  const cardNames = Object.fromEntries(cards.map((card) => [card.id, card.name]));
  const typeLabels = { income: "Receita", expense: "Despesa", transfer: "Transferência" };
  const filteredTransactions = validDateRange ? transactions.filter((item) => {
    const date = String(item.date || "").slice(0, 10);
    const status = item.status || "Efetivado";
    return date >= startDate && date <= endDate
      && (typeFilter === "all" || item.type === typeFilter)
      && (statusFilter === "all" || status === statusFilter);
  }).sort((first, second) => String(second.date).localeCompare(String(first.date))) : [];
  const incomeTransactions = filteredTransactions.filter((item) => item.type === "income");
  const expenseTransactions = filteredTransactions.filter((item) => item.type === "expense");
  const transferTransactions = filteredTransactions.filter((item) => item.type === "transfer");
  const sumAmounts = (items) => items.reduce((total, item) => total + (Number(item.amount) || 0), 0);
  const totalIncome = sumAmounts(incomeTransactions);
  const totalExpenses = sumAmounts(expenseTransactions);
  const totalTransfers = sumAmounts(transferTransactions);
  const monthlyData = validDateRange ? (() => {
    const cursor = new Date(`${startDate.slice(0, 7)}-01T12:00:00Z`);
    const lastMonth = new Date(`${endDate.slice(0, 7)}-01T12:00:00Z`);
    const months = [];
    while (cursor <= lastMonth) {
      months.push({
        key: cursor.toISOString().slice(0, 7),
        month: cursor.toLocaleDateString("pt-BR", { month: "short", year: "2-digit", timeZone: "UTC" }),
        income: 0,
        expenses: 0,
      });
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    const monthsByKey = new Map(months.map((month) => [month.key, month]));
    filteredTransactions.forEach((item) => {
      const month = monthsByKey.get(String(item.date || "").slice(0, 7));
      if (!month) return;
      if (item.type === "income") month.income += Number(item.amount) || 0;
      if (item.type === "expense") month.expenses += Number(item.amount) || 0;
    });
    return months;
  })() : [];
  const expensesByCategory = [...expenseTransactions.reduce((totals, item) => {
    const category = categoryLabel(item.category || "Sem categoria");
    totals.set(category, (totals.get(category) || 0) + (Number(item.amount) || 0));
    return totals;
  }, new Map())].map(([category, amount]) => ({ category, amount })).sort((first, second) => second.amount - first.amount);
  const largestCategoryExpense = Math.max(1, ...expensesByCategory.map((item) => item.amount));
  const chartTooltip = { contentStyle: { border: "1px solid #e5e9e4", borderRadius: 8, fontSize: 12 }, formatter: (value) => currency(value) };

  const exportCsv = () => {
    const csvField = (value) => {
      const text = String(value ?? "");
      const safeText = /^[\t\r\n ]*[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safeText.replace(/"/g, '""')}"`;
    };
    const rows = [
      ["Data", "Descrição", "Tipo", "Categoria", "Subcategoria", "Conta ou cartão", "Conta de destino", "Status", "Valor"],
      ...filteredTransactions.map((item) => [
        String(item.date || "").slice(0, 10),
        item.description,
        typeLabels[item.type] || item.type,
        categoryLabel(item.category),
        item.subcategory,
        item.card_id ? `Cartão ${cardNames[item.card_id] || "não encontrado"}` : accountNames[item.account_id] || "",
        item.destination_account_id ? accountNames[item.destination_account_id] || "Conta não encontrada" : "",
        item.status || "Efetivado",
        (Number(item.amount) || 0).toFixed(2).replace(".", ","),
      ]),
    ];
    const csv = `\uFEFF${rows.map((row) => row.map(csvField).join(";")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const downloadLink = document.createElement("a");
    downloadLink.href = url;
    downloadLink.download = `finance-hub-relatorios-${startDate}-${endDate}.csv`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const resetFilters = () => {
    setStartDate(defaultReportStartDate());
    setEndDate(today());
    setTypeFilter("all");
    setStatusFilter("all");
  };

  return (
    <>
      <PageHeading eyebrow="ANÁLISE FINANCEIRA" title="Relatórios" action={<button className="fh-button fh-button-primary" onClick={exportCsv} disabled={!validDateRange || filteredTransactions.length === 0}><Download size={16} /> Exportar CSV</button>} />
      <section className="fh-panel fh-report-filters" aria-label="Filtros do relatório">
        <label className="fh-field">De<input type="date" required value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
        <label className="fh-field">Até<input type="date" required value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
        <label className="fh-field">Tipo<select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="all">Todos</option><option value="income">Receitas</option><option value="expense">Despesas</option><option value="transfer">Transferências</option></select></label>
        <label className="fh-field">Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">Todos</option><option>Efetivado</option><option>Pendente</option></select></label>
        <button className="fh-button fh-button-outline fh-report-reset" type="button" onClick={resetFilters}>Limpar filtros</button>
      </section>
      {!validDateRange && <p className="fh-error fh-report-error" role="alert">A data inicial deve ser anterior ou igual à data final.</p>}
      <p className="fh-report-note">Os totais seguem os filtros selecionados. Transferências não entram no saldo do período; lançamentos pendentes são incluídos quando o status está em “Todos”.</p>
      <div className="fh-metric-grid fh-report-summary">
        <Metric label="Receitas" value={currency(totalIncome)} icon={TrendingUp} tone="income" note={`${incomeTransactions.length} lançamentos`} />
        <Metric label="Despesas" value={currency(totalExpenses)} icon={TrendingDown} tone="expense" note={`${expenseTransactions.length} lançamentos`} />
        <Metric label="Saldo do período" value={currency(totalIncome - totalExpenses)} icon={PiggyBank} tone={totalIncome >= totalExpenses ? "income" : "expense"} note="Receitas menos despesas" />
        <Metric label="Transferências" value={currency(totalTransfers)} icon={ArrowLeftRight} tone="neutral" note={`${transferTransactions.length} lançamentos · fora do saldo`} />
      </div>
      <div className="fh-report-grid">
        <section className="fh-panel fh-report-panel">
          <div className="fh-section-heading"><div><h2>Evolução mensal</h2><p>Receitas e despesas conforme os filtros</p></div></div>
          {monthlyData.some((month) => month.income || month.expenses) ? <div className="fh-report-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 10, right: 8, left: -14, bottom: 0 }}>
                <defs>
                  <linearGradient id="reportIncomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2b7253" stopOpacity={0.18} /><stop offset="95%" stopColor="#2b7253" stopOpacity={0.01} /></linearGradient>
                  <linearGradient id="reportExpenseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#b74a3c" stopOpacity={0.14} /><stop offset="95%" stopColor="#b74a3c" stopOpacity={0.01} /></linearGradient>
                </defs>
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#849087", fontSize: 10 }} minTickGap={18} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#849087", fontSize: 10 }} tickFormatter={(value) => value ? `${Number((value / 1000).toFixed(1))}k` : "0"} />
                <Tooltip {...chartTooltip} />
                <Area type="monotone" dataKey="income" name="Receitas" stroke="#276b4c" strokeWidth={2.5} fill="url(#reportIncomeFill)" />
                <Area type="monotone" dataKey="expenses" name="Despesas" stroke="#b74a3c" strokeWidth={2} fill="url(#reportExpenseFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div> : <div className="fh-chart-empty">Nenhuma receita ou despesa encontrada no período.</div>}
          <div className="fh-chart-legend"><span><i className="income-dot" />Receitas</span><span><i className="expense-dot" />Despesas</span></div>
        </section>
        <section className="fh-panel fh-report-panel">
          <div className="fh-section-heading"><div><h2>Despesas por categoria</h2><p>Valores conforme os filtros selecionados</p></div></div>
          {expensesByCategory.length ? <div className="fh-report-category-list">{expensesByCategory.map((item) => (
            <div className="fh-report-category" key={item.category}>
              <div className="fh-report-category-heading"><strong>{item.category}</strong><span>{currency(item.amount)}</span></div>
              <div className="fh-report-category-track"><i style={{ width: `${(item.amount / largestCategoryExpense) * 100}%` }} /></div>
            </div>
          ))}</div> : <div className="fh-chart-empty">Nenhuma despesa encontrada no período.</div>}
        </section>
      </div>
      <section className="fh-panel fh-report-transactions">
        <div className="fh-section-heading"><div><h2>Transações detalhadas</h2><p>{filteredTransactions.length} lançamentos no período</p></div></div>
        {filteredTransactions.length ? <div className="fh-table-wrap"><table className="fh-table">
          <thead><tr><th>Data</th><th>Descrição / categoria</th><th>Tipo</th><th>Conta / cartão</th><th>Status</th><th className="align-right">Valor</th></tr></thead>
          <tbody>{filteredTransactions.map((item) => {
            const source = item.card_id ? `Cartão ${cardNames[item.card_id] || "não encontrado"}` : accountNames[item.account_id] || "—";
            return <tr key={item.id}>
              <td>{formatDate(item.date)}</td>
              <td><strong>{item.description}</strong><small>{categoryLabel(item.category || "Sem categoria")}{item.subcategory ? ` · ${categoryLabel(item.subcategory)}` : ""}</small></td>
              <td><span className={`fh-report-kind ${item.type}`}>{typeLabels[item.type] || item.type}</span></td>
              <td>{source}{item.destination_account_id && <small>Destino: {accountNames[item.destination_account_id] || "Conta não encontrada"}</small>}</td>
              <td><span className={`fh-status ${(item.status || "Efetivado") === "Pendente" ? "pending" : "settled"}`}>{item.status || "Efetivado"}</span>{item.installment_count > 1 && <small>Parcela {item.installment_number}/{item.installment_count}</small>}</td>
              <td className={`fh-amount ${item.type === "income" ? "positive" : item.type === "expense" ? "negative" : ""}`}>{item.type === "income" ? "+" : item.type === "expense" ? "−" : ""}{currency(item.amount)}</td>
            </tr>;
          })}</tbody>
        </table></div> : <div className="fh-report-empty">{validDateRange ? "Nenhum lançamento encontrado para os filtros selecionados." : "Corrija o período para visualizar as transações."}</div>}
      </section>
    </>
  );
}

function RecordDialog({ dialog, accounts, cards, categories, onClose, onSaved }) {
  const kind = dialog.kind;
  const item = dialog.item;
  const expenseCategories = categories.filter((category) => category.type === "expense");
  const incomeCategories = categories.filter((category) => category.type === "income");
  const [form, setForm] = useState(() => {
    if (item) return { ...item, account_id: item.account_id || "", destination_account_id: item.destination_account_id || "", card_id: item.card_id || "", amount: String(item.amount ?? ""), installment_count: String(item.installment_count ?? 1), initial_balance: String(item.initial_balance ?? 0), limit: String(item.limit ?? "") };
    if (kind === "account") return { name: "", type: "Conta corrente", initial_balance: "0" };
    if (kind === "card") return { name: "", bank: "Nubank", brand: "Mastercard", last4: "", limit: "", closing_day: "1", due_day: "10" };
    const type = dialog.type || "expense";
    const category = type === "income" ? incomeCategories[0]?.name || "" : type === "expense" ? expenseCategories[0]?.name || "" : "";
    return { type, description: "", amount: "", category, subcategory: "", account_id: "", destination_account_id: "", card_id: dialog.cardId || "", status: "Efetivado", installment_count: "1", payment_method: "", date: today() };
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const title = `${item ? "Editar" : "Novo"} ${kind === "account" ? "conta" : kind === "card" ? "cartão" : "transação"}`;
  const field = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const payload = { ...form };
    if (kind === "account") payload.initial_balance = Number(form.initial_balance || 0);
    if (kind === "card") {
      payload.limit = Number(form.limit || 0);
      payload.closing_day = Number(form.closing_day);
      payload.due_day = Number(form.due_day);
    }
    if (kind === "transaction") {
      payload.amount = Number(form.amount);
      payload.account_id = form.account_id || "";
      payload.destination_account_id = form.destination_account_id || "";
      payload.card_id = form.card_id || "";
      payload.installment_count = Number(form.installment_count || 1);
      if (form.type === "transfer") {
        payload.category = "";
        payload.subcategory = "";
        payload.payment_method = null;
        payload.card_id = "";
        payload.installment_count = 1;
      } else if (form.type === "income") {
        payload.destination_account_id = "";
        payload.card_id = "";
      } else {
        payload.destination_account_id = "";
        payload.payment_method = null;
        if (payload.card_id) payload.account_id = "";
      }
    }
    try {
      const path = `/${kind === "transaction" ? "transactions" : kind === "account" ? "accounts" : "cards"}${item ? `/${item.id}` : ""}`;
      await http[item ? "put" : "post"](path, payload);
      await onSaved();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Não foi possível salvar as informações.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fh-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="fh-modal" role="dialog" aria-modal="true" aria-labelledby="fh-modal-title">
        <div className="fh-modal-heading"><div><p className="fh-overline">{kind === "transaction" ? "MOVIMENTAÇÃO" : kind === "card" ? "CRÉDITO" : "CARTEIRA"}</p><h2 id="fh-modal-title">{title}</h2></div><button className="fh-icon-button" aria-label="Fechar" onClick={onClose}><X size={19} /></button></div>
        <form onSubmit={submit} className="fh-form-grid">
          {kind === "account" && <>
            <label className="fh-field full">Nome<input required maxLength={100} placeholder="Ex.: Nubank" value={form.name} onChange={(event) => field("name", event.target.value)} /></label>
            <label className="fh-field full">Tipo<select value={form.type} onChange={(event) => field("type", event.target.value)}><option>Conta corrente</option><option>Conta digital</option><option>Poupança</option><option>Carteira</option><option>Vale-refeição</option><option>Investimento</option></select></label>
            <label className="fh-field full">Saldo inicial<input required type="number" step="0.01" min="0" value={form.initial_balance} onChange={(event) => field("initial_balance", event.target.value)} /></label>
          </>}
          {kind === "card" && <>
            <label className="fh-field full">Nome<input required maxLength={100} placeholder="Ex.: Cartão Platinum" value={form.name} onChange={(event) => field("name", event.target.value)} /></label>
            <label className="fh-field">Banco<select value={form.bank || "Outro"} onChange={(event) => field("bank", event.target.value)}>{BANK_NAMES.map((bank) => <option key={bank}>{bank}</option>)}</select></label>
            <label className="fh-field">Bandeira<select value={form.brand} onChange={(event) => field("brand", event.target.value)}><option>Visa</option><option>Mastercard</option><option>Elo</option><option>American Express</option><option>Hipercard</option></select></label>
            <label className="fh-field">Final (4 dígitos)<input required inputMode="numeric" pattern="\d{4}" maxLength={4} placeholder="1234" value={form.last4} onChange={(event) => field("last4", event.target.value.replace(/\D/g, "").slice(0, 4))} /></label>
            <label className="fh-field full">Limite<input required type="number" step="0.01" min="0.01" value={form.limit} onChange={(event) => field("limit", event.target.value)} /></label>
            <label className="fh-field">Dia de fechamento<input required type="number" min="1" max="31" value={form.closing_day} onChange={(event) => field("closing_day", event.target.value)} /></label>
            <label className="fh-field">Dia de vencimento<input required type="number" min="1" max="31" value={form.due_day} onChange={(event) => field("due_day", event.target.value)} /></label>
          </>}
          {kind === "transaction" && <>
            <div className="fh-type-toggle full" role="group" aria-label="Tipo de transação">
              <button type="button" className={form.type === "expense" ? "active expense" : ""} onClick={() => { field("type", "expense"); field("category", expenseCategories[0]?.name || ""); field("destination_account_id", ""); field("payment_method", ""); }}><TrendingDown size={16} /> Despesa</button>
              <button type="button" className={form.type === "income" ? "active income" : ""} onClick={() => { field("type", "income"); field("category", incomeCategories[0]?.name || ""); field("destination_account_id", ""); field("card_id", ""); }}><TrendingUp size={16} /> Receita</button>
              <button type="button" className={form.type === "transfer" ? "active" : ""} onClick={() => { field("type", "transfer"); field("category", ""); field("subcategory", ""); field("account_id", ""); field("destination_account_id", ""); field("card_id", ""); field("payment_method", ""); field("installment_count", "1"); }}><ArrowLeftRight size={16} /> Transferência</button>
            </div>
            <label className="fh-field full">Descrição<input autoFocus required maxLength={160} placeholder={form.type === "income" ? "Ex.: Salário, venda ou serviço" : form.type === "transfer" ? "Ex.: Entre minhas contas" : "Ex.: Mercado"} value={form.description} onChange={(event) => field("description", event.target.value)} /></label>
            <label className="fh-field">Valor<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => field("amount", event.target.value)} /></label>
            {form.type !== "transfer" && <>
              <label className="fh-field">Categoria<select required value={form.category} onChange={(event) => { field("category", event.target.value); field("subcategory", ""); }}><option value="">Selecione</option>{(form.type === "income" ? incomeCategories : expenseCategories).map((category) => <option key={category.id} value={category.name}>{categoryLabel(category.name)}</option>)}</select></label>
              {categories.find((category) => category.name === form.category && category.type === form.type)?.subcategories?.length > 0 && <label className="fh-field">Subcategoria<select value={form.subcategory || ""} onChange={(event) => field("subcategory", event.target.value)}><option value="">Selecione</option>{categories.find((category) => category.name === form.category && category.type === form.type).subcategories.map((subcategory) => <option key={subcategory}>{subcategory}</option>)}</select></label>}
            </>}
            {form.type === "income" && <label className="fh-field">Forma de recebimento<select required value={form.payment_method || ""} onChange={(event) => field("payment_method", event.target.value)}><option value="">Selecione</option><option>Dinheiro</option><option>Transferência</option><option>Pix</option></select></label>}
            {form.type === "transfer" && <>
              <label className="fh-field">Conta de origem<select required value={form.account_id} onChange={(event) => field("account_id", event.target.value)}><option value="">Selecione</option>{accounts.map((account) => <option value={account.id} key={account.id}>{account.name}</option>)}</select></label>
              <label className="fh-field">Conta de destino<select required value={form.destination_account_id} onChange={(event) => field("destination_account_id", event.target.value)}><option value="">Selecione</option>{accounts.map((account) => <option value={account.id} key={account.id} disabled={account.id === form.account_id}>{account.name}</option>)}</select></label>
            </>}
            {form.type === "income" && <label className="fh-field full">Conta de destino<select required value={form.account_id} onChange={(event) => field("account_id", event.target.value)}><option value="">Selecione</option>{accounts.map((account) => <option value={account.id} key={account.id}>{account.name}</option>)}</select></label>}
            {form.type === "expense" && <>
              <label className="fh-field">Conta de origem<select required={!form.card_id} value={form.account_id} onChange={(event) => { field("account_id", event.target.value); if (event.target.value) field("card_id", ""); }}><option value="">{form.card_id ? "Usando cartão" : "Selecione"}</option>{accounts.map((account) => <option value={account.id} key={account.id}>{account.name}</option>)}</select></label>
              <label className="fh-field">Cartão<select value={form.card_id || ""} onChange={(event) => { field("card_id", event.target.value); if (event.target.value) field("account_id", ""); field("installment_count", "1"); }}><option value="">Nenhum</option>{cards.map((card) => <option value={card.id} key={card.id}>{card.name} · {card.last4}</option>)}</select></label>
              {form.card_id && <label className="fh-field">Parcelas<input type="number" min="1" max="36" value={form.installment_count} onChange={(event) => field("installment_count", event.target.value)} /></label>}
            </>}
            <label className="fh-field">Status<select value={form.status || "Efetivado"} onChange={(event) => field("status", event.target.value)}><option>Efetivado</option><option>Pendente</option></select></label>
            <label className="fh-field full">Data<input required type="date" value={String(form.date).slice(0, 10)} onChange={(event) => field("date", event.target.value)} /></label>
          </>}
          {error && <p className="fh-error full" role="alert">{error}</p>}
          <div className="fh-modal-actions full"><button type="button" className="fh-button fh-button-outline" onClick={onClose}>Cancelar</button><button className="fh-button fh-button-primary" disabled={saving}>{saving ? "Salvando..." : item ? "Salvar alterações" : kind === "account" ? "Adicionar conta" : kind === "card" ? "Adicionar cartão" : "Salvar transação"}<Check size={16} /></button></div>
        </form>
      </section>
    </div>
  );
}

function UsersPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [users, setUsers] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [editForm, setEditForm] = useState({ name: "", email: "" });
  const [passwordForm, setPasswordForm] = useState({ password: "", confirmation: "" });
  const [shared, setShared] = useState(false);
  const [permissions, setPermissions] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    const { data } = await http.get("/users");
    setUsers(data);
  };
  useEffect(() => {
    loadUsers().catch(() => setError("Não foi possível carregar os usuários."));
  }, []);

  const selectUser = (id) => {
    const selected = users.find((item) => item.id === id);
    setSelectedId(id);
    setEditForm({ name: selected?.name || "", email: selected?.email || "" });
    setPasswordForm({ password: "", confirmation: "" });
    setShared(Boolean(selected?.shared_owner_id));
    setPermissions(selected?.permissions || []);
    setError("");
    setSuccess("");
  };

  const togglePermission = (module, action, checked) => {
    const value = `${module}:${action}`;
    setPermissions((current) => {
      const next = new Set(current);
      if (checked) {
        next.add(value);
        next.add(`${module}:view`);
        if (module === "transactions" && ["create", "edit"].includes(action)) {
          ["accounts:view", "cards:view", "categories:view"].forEach((item) => next.add(item));
        }
        if (module === "planning" && ["create", "edit"].includes(action)) next.add("categories:view");
      } else {
        next.delete(value);
        if (action === "view") {
          permissionActions.forEach(([item]) => next.delete(`${module}:${item}`));
          if (["accounts", "cards", "categories"].includes(module)) {
            next.delete("transactions:create");
            next.delete("transactions:edit");
          }
          if (module === "categories") {
            next.delete("planning:create");
            next.delete("planning:edit");
          }
        }
      }
      return [...next];
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await http.post("/users", form);
      setForm({ name: "", email: "", password: "" });
      setSuccess("Usuário criado sem permissões. Selecione-o para conceder acesso.");
      try {
        await loadUsers();
      } catch {
        setError("Usuário criado, mas não foi possível atualizar a lista. Reabra a página.");
      }
    } catch (requestError) {
      const detail = requestError.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Não foi possível criar o usuário. Confira os dados informados.");
    } finally {
      setSaving(false);
    }
  };

  const saveAccess = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await http.put(`/users/${selectedId}/access`, { shared, permissions: shared ? permissions : [] });
      setSuccess("Acesso atualizado com sucesso.");
      try {
        await loadUsers();
      } catch {
        setError("Permissões salvas, mas não foi possível atualizar a lista. Reabra a página.");
      }
    } catch (requestError) {
      const detail = requestError.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Não foi possível atualizar o acesso. Confira as permissões.");
    } finally {
      setSaving(false);
    }
  };

  const saveUserDetails = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const { data } = await http.put(`/users/${selectedId}`, editForm);
      setUsers((current) => current.map((item) => item.id === data.id ? data : item));
      setEditForm({ name: data.name, email: data.email });
      setSuccess("Dados do usuário atualizados com sucesso.");
    } catch (requestError) {
      const detail = requestError.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Não foi possível atualizar o usuário. Confira os dados informados.");
    } finally {
      setSaving(false);
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (passwordForm.password !== passwordForm.confirmation) {
      setError("As senhas não coincidem.");
      return;
    }
    if (new TextEncoder().encode(passwordForm.password).length > 72) {
      setError("A senha deve ter no máximo 72 bytes em UTF-8.");
      return;
    }
    if (!window.confirm("Redefinir a senha e encerrar as sessões existentes deste usuário?")) return;
    setSaving(true);
    try {
      await http.post(`/users/${selectedId}/reset-password`, { password: passwordForm.password });
      setPasswordForm({ password: "", confirmation: "" });
      setSuccess("Senha redefinida. As sessões anteriores foram encerradas.");
    } catch (requestError) {
      const detail = requestError.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Não foi possível redefinir a senha. Confira os dados informados.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeading eyebrow="CONTROLE DE ACESSO" title="Usuários" />
      <section className="fh-panel">
        <div className="fh-section-heading"><div><h2>Novo usuário</h2><p>Crie uma conta compartilhada sem permissões iniciais.</p></div><UserRound size={18} /></div>
        <form className="fh-form-grid" onSubmit={submit}>
          <label className="fh-field full">Nome<input required minLength={2} maxLength={100} autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label className="fh-field full">E-mail<input required type="email" autoComplete="off" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
          <label className="fh-field full">Senha inicial<input required type="password" minLength={8} autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
          <div className="fh-modal-actions full"><button className="fh-button fh-button-primary" disabled={saving}>{saving ? "Salvando..." : "Criar usuário"}<Check size={16} /></button></div>
        </form>
      </section>
      <section className="fh-panel fh-user-access">
        <div className="fh-section-heading"><div><h2>Gerenciar usuário</h2><p>Selecione um usuário para editar seus dados, senha e permissões.</p></div></div>
        <label className="fh-field">Usuário<select value={selectedId} disabled={saving} onChange={(event) => selectUser(event.target.value)}><option value="">Selecione</option>{users.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.email}</option>)}</select></label>
        {error && <p className="fh-error" role="alert">{error}</p>}
        {success && <p className="fh-success" role="status">{success}</p>}
        {selectedId && <>
          <div className="fh-user-editor">
            <section>
              <div className="fh-section-heading"><div><h2>Dados do usuário</h2><p>Altere o nome ou o e-mail de acesso.</p></div></div>
              <form className="fh-form-grid" onSubmit={saveUserDetails}>
                <label className="fh-field full">Nome do usuário<input required minLength={2} maxLength={100} value={editForm.name} onChange={(event) => setEditForm({ ...editForm, name: event.target.value })} /></label>
                <label className="fh-field full">E-mail do usuário<input required type="email" autoComplete="off" value={editForm.email} onChange={(event) => setEditForm({ ...editForm, email: event.target.value })} /></label>
                <div className="fh-modal-actions full"><button className="fh-button fh-button-primary" disabled={saving}>Salvar dados<Check size={16} /></button></div>
              </form>
            </section>
            <section>
              <div className="fh-section-heading"><div><h2>Redefinir senha</h2><p>As sessões anteriores do usuário serão encerradas.</p></div></div>
              <form className="fh-form-grid" onSubmit={resetPassword}>
                <label className="fh-field full">Nova senha<input required type="password" minLength={8} autoComplete="new-password" value={passwordForm.password} onChange={(event) => setPasswordForm({ ...passwordForm, password: event.target.value })} /></label>
                <label className="fh-field full">Confirmar nova senha<input required type="password" minLength={8} autoComplete="new-password" value={passwordForm.confirmation} onChange={(event) => setPasswordForm({ ...passwordForm, confirmation: event.target.value })} /></label>
                <div className="fh-modal-actions full"><button className="fh-button fh-button-outline" disabled={saving}>Redefinir senha<KeyRound size={16} /></button></div>
              </form>
            </section>
          </div>
        </>}
        <div className="fh-section-heading fh-user-permission-heading"><div><h2>Permissões de acesso</h2><p>Defina o acesso aos dados compartilhados do administrador.</p></div></div>
        <form onSubmit={saveAccess}>
          <label className="fh-permission-toggle"><input type="checkbox" checked={shared} disabled={!selectedId || saving} onChange={(event) => { setShared(event.target.checked); if (!event.target.checked) setPermissions([]); }} /> Usar dados compartilhados do administrador</label>
          <p className="fh-management-description">Os dados próprios anteriores permanecem separados. Desmarque para voltar à conta independente.</p>
          {!selectedId && <p className="fh-management-description">Selecione um usuário para configurar as permissões.</p>}
          {selectedId && !shared && <p className="fh-management-description">Ative o acesso compartilhado para selecionar as permissões.</p>}
          <div className="fh-permission-table">
            {permissionModules.map(([module, label]) => <fieldset key={module} disabled={!selectedId || !shared || saving}>
              <legend>{label}</legend>
              {permissionActions.map(([action, actionLabel]) => <label key={action}><input type="checkbox" checked={permissions.includes(`${module}:${action}`)} onChange={(event) => togglePermission(module, action, event.target.checked)} /> {actionLabel}</label>)}
            </fieldset>)}
            <p className="fh-management-description">Criar ou editar transações também exige visualizar contas, cartões e categorias; para criar ou editar planejamento, é necessário visualizar categorias.</p>
          </div>
          <div className="fh-modal-actions"><button className="fh-button fh-button-primary" disabled={!selectedId || saving}>{saving ? "Salvando..." : "Salvar permissões"}<Check size={16} /></button></div>
        </form>
      </section>
    </>
  );
}

function FinanceApplication() {
  const [user, setUser] = useState(null);
  const [data, setData] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [cards, setCards] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [recurrences, setRecurrences] = useState([]);
  const [categories, setCategories] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [checking, setChecking] = useState(true);
  const [loadError, setLoadError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Finance Hub";
  }, []);

  const refresh = async () => {
    const { data: principal } = await http.get("/auth/me");
    setUser(principal);
    const allowed = (module) => can(principal, module);
    const getIf = (condition, path) => condition ? http.get(path) : Promise.resolve({ data: path === "/dashboard" ? null : [] });
    const [dashboardResponse, accountsResponse, cardsResponse, transactionsResponse, recurrencesResponse, categoriesResponse, budgetsResponse, goalsResponse] = await Promise.all([
      getIf(canDashboard(principal), "/dashboard"),
      getIf(allowed("accounts"), "/accounts"),
      getIf(allowed("cards"), "/cards"),
      getIf(allowed("transactions"), "/transactions"),
      getIf(allowed("transactions"), "/recurrences"),
      getIf(allowed("categories"), "/categories"),
      getIf(allowed("planning"), "/budgets"),
      getIf(allowed("planning"), "/goals"),
    ]);
    setData(dashboardResponse.data);
    setAccounts(accountsResponse.data);
    setCards(cardsResponse.data);
    setTransactions(transactionsResponse.data);
    setRecurrences(recurrencesResponse.data);
    setCategories(categoriesResponse.data);
    setBudgets(budgetsResponse.data);
    setGoals(goalsResponse.data);
    setLoadError("");
  };

  useEffect(() => {
    let mounted = true;
    const boot = async () => {
      try {
        await refresh();
      } catch (requestError) {
        if (requestError.response?.status === 401) {
          if (mounted) setUser(null);
        } else if (mounted) {
          setLoadError("Não foi possível carregar os dados. Atualize a página para tentar novamente.");
        }
      } finally {
        if (mounted) setChecking(false);
      }
    };
    boot();
    return () => { mounted = false; };
  }, []);

  const authenticated = async (nextUser) => {
    setUser(nextUser);
    await refresh();
  };

  const saveDialog = async () => {
    setDialog(null);
    await refresh();
  };

  const deleteRecord = async (kind, item) => {
    const label = kind === "account" ? "conta" : kind === "card" ? "cartão" : "transação";
    if (!window.confirm(`Excluir ${label} “${item.name || item.description}”?`)) return;
    try {
      const collection = kind === "transaction" ? "transactions" : `${kind}s`;
      await http.delete(`/${collection}/${item.id}`);
      await refresh();
    } catch (requestError) {
      setLoadError(requestError.response?.data?.detail || `Não foi possível excluir ${label}.`);
    }
  };

  const logout = async () => {
    try { await http.post("/auth/logout"); } catch { /* A sessão local é limpa mesmo assim. */ }
    setUser(null);
    setData(null);
    setAccounts([]);
    setCards([]);
    setTransactions([]);
    setRecurrences([]);
    setCategories([]);
    setBudgets([]);
    setGoals([]);
    navigate("/login");
  };

  if (checking) return <main className="fh-loading"><span className="fh-brand-mark">F</span><p>Preparando seu painel...</p></main>;
  if (!user) return <AuthPage onAuthenticated={authenticated} />;

  return (
    <AppLayout user={user} onLogout={logout} onUserUpdated={setUser}>
      {loadError && <div className="fh-error fh-page-error" role="alert">{loadError}<button onClick={() => setLoadError("")} aria-label="Fechar aviso"><X size={16} /></button></div>}
      <Routes>
        <Route path="/" element={canDashboard(user) ? <Dashboard data={data} accounts={accounts} cards={cards} budgets={budgets} goals={goals} user={user} onCreate={(kind, type) => setDialog({ kind, type })} /> : <section className="fh-panel"><h2>Acesso compartilhado</h2><p className="fh-management-description">O painel exige visualização de todos os módulos. Acesse as áreas liberadas no menu ou solicite permissões ao administrador.</p></section>} />
        <Route path="/contas" element={can(user, "accounts") ? <AccountsPage accounts={accounts} user={user} onCreate={(kind) => setDialog({ kind })} onEdit={(kind, item) => setDialog({ kind, item })} onDelete={deleteRecord} /> : <Navigate to="/" replace />} />
        <Route path="/cartoes" element={can(user, "cards") ? <CardsPage cards={cards} user={user} onCreate={(kind, type, cardId) => setDialog({ kind, type, cardId })} onEdit={(kind, item) => setDialog({ kind, item })} onDelete={deleteRecord} /> : <Navigate to="/" replace />} />
        <Route path="/transacoes" element={can(user, "transactions") ? <TransactionsPage transactions={transactions} accounts={accounts} cards={cards} categories={categories} user={user} onCreate={(kind) => setDialog({ kind })} onEdit={(item) => setDialog({ kind: "transaction", item })} onDelete={(item) => deleteRecord("transaction", item)} /> : <Navigate to="/" replace />} />
        <Route path="/relatorios" element={can(user, "transactions") ? <ReportsPage transactions={transactions} accounts={accounts} cards={cards} /> : <Navigate to="/" replace />} />
        <Route path="/recorrencias" element={can(user, "transactions") ? <RecurrencesPage recurrences={recurrences} accounts={accounts} cards={cards} categories={categories} http={http} onChanged={refresh} canCreate={can(user, "transactions", "create")} canDelete={can(user, "transactions", "delete")} /> : <Navigate to="/" replace />} />
        <Route path="/importar-extrato" element={can(user, "transactions") ? <StatementImportPage transactions={transactions} accounts={accounts} cards={cards} categories={categories} http={http} onChanged={refresh} canCreate={can(user, "transactions", "create")} /> : <Navigate to="/" replace />} />
        <Route path="/categorias" element={can(user, "categories") ? <CategoriesPage categories={categories} http={http} onChanged={refresh} canCreate={can(user, "categories", "create")} canEdit={can(user, "categories", "edit")} canDelete={can(user, "categories", "delete")} /> : <Navigate to="/" replace />} />
        <Route path="/planejamento" element={can(user, "planning") ? <PlanningPage categories={categories} budgets={budgets} goals={goals} http={http} onChanged={refresh} canCreate={can(user, "planning", "create")} canEdit={can(user, "planning", "edit")} canDelete={can(user, "planning", "delete")} /> : <Navigate to="/" replace />} />
        <Route path="/usuarios" element={user.is_admin ? <UsersPage /> : <Navigate to="/" replace />} />
        <Route path="/atualizacoes" element={user.is_admin ? <SystemUpdatePage http={http} /> : <Navigate to="/" replace />} />
        <Route path="/ajuda" element={<TrainingPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {dialog && <RecordDialog key={`${dialog.kind}-${dialog.type || ""}-${dialog.item?.id || "new"}`} dialog={dialog} accounts={accounts} cards={cards} categories={categories} onClose={() => setDialog(null)} onSaved={saveDialog} />}
    </AppLayout>
  );
}

export default function FinanceHub() {
  return <BrowserRouter><FinanceApplication /></BrowserRouter>;
}