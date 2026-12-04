import { useCallback, useEffect, useRef, useState } from "react";
import { Check, CloudDownload, GitCommitHorizontal, Power, RefreshCw, ShieldCheck } from "lucide-react";

const shortCommit = (commit) => (commit ? commit.slice(0, 7) : "—");
const formatDateTime = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString("pt-BR");
};
const versionLabel = (state) => [state?.version && `v${state.version}`, shortCommit(state?.commit)].filter(Boolean).join(" · ");
const errorMessage = (error, fallback) => error.response?.data?.detail || fallback;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function SystemUpdatePage({ http }) {
  const [overview, setOverview] = useState(null);
  const [check, setCheck] = useState(null);
  const [job, setJob] = useState(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const polling = useRef(false);

  const loadOverview = useCallback(async () => {
    const { data } = await http.get("/system/updates");
    setOverview(data);
    setJob(data.job);
    return data;
  }, [http]);

  const runCheck = useCallback(async (force = false) => {
    setBusy("check");
    setError("");
    try {
      const { data } = await http.get("/system/updates/check", { params: { force } });
      setCheck(data);
    } catch (requestError) {
      setError(errorMessage(requestError, "Não foi possível verificar atualizações."));
    } finally {
      setBusy("");
    }
  }, [http]);

  const waitForRestart = useCallback(async (targetCommit) => {
    for (let attempt = 0; attempt < 90; attempt += 1) {
      await wait(2000);
      try {
        const { data } = await http.get("/system/updates");
        if (!targetCommit || data.current?.commit === targetCommit) {
          window.location.reload();
          return;
        }
      } catch {
        // O servidor está reiniciando; tenta de novo.
      }
    }
    setError("O servidor não voltou a responder. Verifique se ele está em execução e recarregue a página.");
  }, [http]);

  const pollJob = useCallback(async () => {
    if (polling.current) return;
    polling.current = true;
    try {
      for (;;) {
        await wait(1500);
        let data;
        try {
          ({ data } = await http.get("/system/updates/status"));
        } catch {
          continue;
        }
        setJob(data);
        if (data.state === "running") continue;
        if (data.state === "success" && ["self", "exit"].includes(data.restart)) {
          setSuccess("Atualização aplicada. Aguardando o servidor reiniciar...");
          await waitForRestart(data.to_commit);
        } else if (data.state === "success") {
          setSuccess(data.restart === "none" && data.to_commit ? "Atualização aplicada. Recarregue a página para usar a nova versão." : data.step);
          await loadOverview();
          setCheck(null);
        } else if (data.state === "failed") {
          setError(data.error || "A atualização falhou.");
        }
        break;
      }
    } finally {
      polling.current = false;
    }
  }, [http, loadOverview, waitForRestart]);

  useEffect(() => {
    loadOverview()
      .then((data) => {
        if (data.job?.state === "running") pollJob();
        else if (data.enabled) runCheck(false);
      })
      .catch((requestError) => setError(errorMessage(requestError, "Não foi possível carregar as informações de atualização.")));
  }, [loadOverview, pollJob, runCheck]);

  const toggleEnabled = async (enabled) => {
    setBusy("settings");
    setError("");
    setSuccess("");
    try {
      await http.put("/system/updates/settings", { enabled, password: enabled ? password : undefined });
      setPassword("");
      const data = await loadOverview();
      setCheck(null);
      setSuccess(enabled ? "Atualizações automáticas habilitadas." : "Atualizações automáticas desabilitadas.");
      if (data.enabled) runCheck(true);
    } catch (requestError) {
      setError(errorMessage(requestError, "Não foi possível alterar a configuração."));
    } finally {
      setBusy("");
    }
  };

  const applyUpdate = async () => {
    const target = check?.latest?.version ? `a versão ${check.latest.version}` : "a nova versão";
    if (!window.confirm(`Instalar ${target} agora? O sistema pode ficar indisponível por alguns instantes. Recomendamos gerar um backup antes.`)) return;
    setError("");
    setSuccess("");
    try {
      const { data } = await http.post("/system/updates/apply");
      setJob(data);
      pollJob();
    } catch (requestError) {
      setError(errorMessage(requestError, "Não foi possível iniciar a atualização."));
    }
  };

  const running = job?.state === "running" || (job?.state === "success" && ["self", "exit"].includes(job?.restart) && Boolean(success));

  return (
    <>
      <div className="fh-page-heading"><div>
        <p className="fh-overline">SISTEMA</p>
        <h1>Atualizações</h1>
        <p className="fh-management-description">Verifique se há uma nova versão no GitHub e instale com um clique. Disponível apenas para o administrador.</p>
      </div></div>

      {error && <p className="fh-error" role="alert">{error}</p>}
      {success && <p className="fh-success" role="status">{success}</p>}

      <div className="fh-management-grid">
        <section className="fh-panel">
          <div className="fh-section-heading"><div><h2>Versão instalada</h2><p>Origem das atualizações e estado atual.</p></div><GitCommitHorizontal size={18} /></div>
          {!overview ? <p className="fh-management-description">Carregando...</p> : (
            <dl className="fh-update-meta">
              <dt>Versão</dt><dd>{versionLabel(overview.current)}</dd>
              <dt>Publicada em</dt><dd>{formatDateTime(overview.current?.commit_date)}</dd>
              <dt>Repositório</dt><dd>{overview.repository || "—"}</dd>
              <dt>Branch</dt><dd>{overview.branch}</dd>
              {overview.last_update && <><dt>Última atualização</dt><dd>{formatDateTime(overview.last_update.finished_at)} · {overview.last_update.state === "success" ? "concluída" : "falhou"}</dd></>}
            </dl>
          )}

          <div className="fh-section-heading fh-update-settings"><div><h2>Atualização pelo sistema</h2><p>{overview?.enabled ? `Habilitada em ${formatDateTime(overview.enabled_at)}.` : "Desabilitada. Confirme sua senha para habilitar."}</p></div><ShieldCheck size={18} /></div>
          {overview && !overview.enabled && (
            <form className="fh-form-grid" onSubmit={(event) => { event.preventDefault(); toggleEnabled(true); }}>
              <label className="fh-field full">Sua senha<input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
              <div className="fh-modal-actions full"><button className="fh-button fh-button-primary" disabled={busy === "settings"}>{busy === "settings" ? "Salvando..." : "Habilitar atualizações"}<Check size={16} /></button></div>
            </form>
          )}
          {overview?.enabled && (
            <div className="fh-modal-actions">
              <button className="fh-button fh-button-outline" onClick={() => toggleEnabled(false)} disabled={busy === "settings" || running}>Desabilitar<Power size={16} /></button>
            </div>
          )}
        </section>

        {overview?.enabled && (
          <section className="fh-panel">
            <div className="fh-section-heading"><div><h2>Nova versão</h2><p>{check ? `Verificado em ${formatDateTime(check.checked_at)}.` : "Consulte o GitHub para ver se há novidades."}</p></div><CloudDownload size={18} /></div>

            {check && !check.available && <p className="fh-success">O sistema está na versão mais recente.</p>}
            {check?.available && (
              <>
                <p className="fh-update-headline">
                  <span className="fh-update-badge">Nova versão</span>
                  {versionLabel(check.latest)} · {check.behind} alteração(ões)
                </p>
                <ul className="fh-update-commits">
                  {check.commits.map((item) => (
                    <li key={item.commit}><code>{item.short}</code><span>{item.message}</span><small>{formatDateTime(item.date)}</small></li>
                  ))}
                </ul>
                <p className="fh-management-description">
                  {check.changes.files} arquivo(s) alterado(s)
                  {check.changes.backend && " · backend (o servidor será reiniciado)"}
                  {check.changes.frontend && " · interface"}
                  {(check.changes.python_dependencies || check.changes.node_dependencies) && " · dependências"}
                </p>
                {check.blocked_reason && <p className="fh-error" role="alert">{check.blocked_reason}</p>}
              </>
            )}

            {job && job.state !== "idle" && job.log?.length > 0 && <pre className="fh-update-log" aria-live="polite">{job.log.join("\n")}</pre>}

            <div className="fh-modal-actions">
              <button className="fh-button fh-button-outline" onClick={() => runCheck(true)} disabled={busy === "check" || running}>
                {busy === "check" ? "Verificando..." : "Verificar agora"}<RefreshCw size={16} />
              </button>
              {check?.available && (
                <button className="fh-button fh-button-primary" onClick={applyUpdate} disabled={!check.can_apply || running}>
                  {running ? "Atualizando..." : "Atualizar agora"}<CloudDownload size={16} />
                </button>
              )}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
