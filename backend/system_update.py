"""Verificação e aplicação de atualizações a partir do repositório GitHub.

O recurso é restrito ao administrador (proprietário do sistema) e fica desligado
até que ele o habilite confirmando a própria senha. A atualização só avança em
"fast-forward": se a instalação tiver alterações locais ou um histórico que
divergiu do GitHub, nada é aplicado.
"""

import asyncio
import logging
import os
import re
import shutil
import subprocess
import sys
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Awaitable, Callable

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

logger = logging.getLogger("financehub.updates")

SETTINGS_ID = "updates"
CHECK_CACHE_SECONDS = 300
GIT_NAME_PATTERN = re.compile(r"[A-Za-z0-9._/-]{1,100}")
COMMAND_TIMEOUT = 900
RESTART_SCRIPT = (
    "import subprocess, sys, time\n"
    "time.sleep(float(sys.argv[1]))\n"
    "subprocess.Popen(sys.argv[2:])\n"
)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def repo_dir() -> Path:
    return Path(os.getenv("UPDATE_REPO_DIR") or Path(__file__).resolve().parent.parent)


def git_name(variable: str, default: str) -> str:
    value = os.getenv(variable, default).strip()
    if not GIT_NAME_PATTERN.fullmatch(value) or value.startswith("-") or ".." in value:
        raise HTTPException(500, f"Valor inválido em {variable}")
    return value


def remote_name() -> str:
    return git_name("UPDATE_REMOTE", "origin")


def branch_name() -> str:
    return git_name("UPDATE_BRANCH", "main")


def restart_mode() -> str:
    mode = os.getenv("UPDATE_RESTART_MODE", "self").strip().lower()
    return mode if mode in {"self", "exit", "none"} else "self"


class CommandError(Exception):
    def __init__(self, command: list[str], output: str):
        super().__init__(output)
        self.command = command
        self.output = output


def run(command: list[str], cwd: Path | None = None, timeout: int = 60) -> str:
    try:
        result = subprocess.run(
            command,
            cwd=cwd or repo_dir(),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
            env={**os.environ, "GIT_TERMINAL_PROMPT": "0"},
        )
    except FileNotFoundError as error:
        raise CommandError(command, f"Programa não encontrado: {command[0]}") from error
    except subprocess.TimeoutExpired as error:
        raise CommandError(command, "Tempo limite excedido") from error
    output = (result.stdout + result.stderr).strip()
    if result.returncode != 0:
        raise CommandError(command, output)
    return output


def git(*args: str, timeout: int = 60) -> str:
    return run(["git", *args], timeout=timeout)


def read_local_version() -> str | None:
    path = repo_dir() / "VERSION"
    return path.read_text(encoding="utf-8").strip() or None if path.exists() else None


def current_state() -> dict:
    try:
        commit = git("rev-parse", "HEAD")
        date = git("log", "-1", "--format=%cI", "HEAD")
    except CommandError:
        commit, date = None, None
    return {"version": read_local_version(), "commit": commit, "commit_date": date}


def remote_url() -> str | None:
    try:
        url = git("remote", "get-url", remote_name())
    except CommandError:
        return None
    # Nunca exponha credenciais embutidas na URL (https://token@github.com/...).
    return re.sub(r"//[^/@]+@", "//", url)


def check_for_updates() -> dict:
    remote, branch = remote_name(), branch_name()
    target = f"{remote}/{branch}"
    local = current_state()
    if not local["commit"]:
        raise HTTPException(500, "A instalação não é um repositório git. A atualização automática exige um clone do GitHub.")
    try:
        git("fetch", "--quiet", remote, branch, timeout=120)
        latest = git("rev-parse", target)
    except CommandError as error:
        logger.warning("git fetch failed: %s", error.output)
        raise HTTPException(502, "Não foi possível consultar o GitHub. Verifique a conexão e o acesso ao repositório.") from error

    dirty = bool(git("status", "--porcelain", "--untracked-files=no"))
    behind = int(git("rev-list", "--count", f"HEAD..{target}"))
    ahead = int(git("rev-list", "--count", f"{target}..HEAD"))
    commits, files = [], []
    if behind:
        log = git("log", "--format=%H%x1f%h%x1f%cI%x1f%an%x1f%s", "--max-count=50", f"HEAD..{target}")
        for line in log.splitlines():
            full, short, date, author, subject = line.split("\x1f", 4)
            commits.append({"commit": full, "short": short, "date": date, "author": author, "message": subject})
        files = git("diff", "--name-only", "HEAD", target).splitlines()
    try:
        remote_version = git("show", f"{target}:VERSION").strip() or None
    except CommandError:
        remote_version = None

    blocked_reason = None
    if dirty:
        blocked_reason = "Há arquivos modificados localmente na instalação. Desfaça ou salve essas alterações antes de atualizar."
    elif ahead:
        blocked_reason = "A instalação tem commits que não estão no GitHub. Sincronize o repositório manualmente."

    return {
        "checked_at": now_iso(),
        "repository": remote_url(),
        "branch": branch,
        "current": local,
        "latest": {"version": remote_version, "commit": latest},
        "available": behind > 0,
        "behind": behind,
        "commits": commits,
        "changes": summarize_changes(files),
        "can_apply": behind > 0 and not blocked_reason,
        "blocked_reason": blocked_reason,
    }


def summarize_changes(files: list[str]) -> dict:
    return {
        "files": len(files),
        "backend": any(name.startswith("backend/") for name in files),
        "frontend": any(name.startswith("frontend/") for name in files),
        "python_dependencies": "backend/requirements.txt" in files,
        "node_dependencies": any(name in {"frontend/package.json", "frontend/package-lock.json"} for name in files),
    }


def npm_command() -> str:
    return shutil.which("npm.cmd") or shutil.which("npm") or "npm"


def restart_command() -> list[str]:
    original = getattr(sys, "orig_argv", None) or [sys.executable, *sys.argv]
    return [sys.executable, *original[1:]]


def schedule_restart(mode: str):
    def worker():
        time.sleep(1.5)
        if mode == "self":
            flags = subprocess.CREATE_NEW_PROCESS_GROUP if sys.platform == "win32" else 0
            subprocess.Popen(
                [sys.executable, "-c", RESTART_SCRIPT, "3", *restart_command()],
                cwd=os.getcwd(),
                creationflags=flags,
                start_new_session=sys.platform != "win32",
            )
        logger.warning("Encerrando o servidor para concluir a atualização (modo %s)", mode)
        os._exit(0)

    threading.Thread(target=worker, daemon=True).start()


class UpdateJob:
    def __init__(self):
        self.state = "idle"
        self.step = ""
        self.log: list[str] = []
        self.started_at: str | None = None
        self.finished_at: str | None = None
        self.from_commit: str | None = None
        self.to_commit: str | None = None
        self.restart: str | None = None
        self.error: str | None = None

    def snapshot(self) -> dict:
        return {key: value for key, value in vars(self).items()}

    def add(self, message: str):
        self.step = message
        self.log.append(f"{datetime.now().strftime('%H:%M:%S')}  {message}")
        logger.info("update: %s", message)


job = UpdateJob()
check_cache: dict = {}
background_tasks: set = set()


async def execute_update(on_finished: Callable[[dict], Awaitable[None]]):
    target = f"{remote_name()}/{branch_name()}"
    rollback_to = None
    try:
        job.add("Consultando o GitHub")
        info = await asyncio.to_thread(check_for_updates)
        if not info["available"]:
            job.add("O sistema já está na versão mais recente")
            job.state = "success"
            return
        if not info["can_apply"]:
            raise RuntimeError(info["blocked_reason"])
        changes = info["changes"]
        rollback_to = job.from_commit = info["current"]["commit"]
        job.to_commit = info["latest"]["commit"]

        job.add(f"Aplicando {info['behind']} alteração(ões) do GitHub")
        await asyncio.to_thread(git, "merge", "--ff-only", target, timeout=120)

        if changes["python_dependencies"]:
            job.add("Instalando dependências do backend")
            await asyncio.to_thread(
                run, [sys.executable, "-m", "pip", "install", "-r", "backend/requirements.txt"], None, COMMAND_TIMEOUT
            )
        frontend = repo_dir() / "frontend"
        if changes["node_dependencies"]:
            job.add("Instalando dependências do frontend")
            await asyncio.to_thread(run, [npm_command(), "install", "--no-audit", "--no-fund"], frontend, COMMAND_TIMEOUT)
        if changes["frontend"] and (frontend / "build").is_dir():
            job.add("Compilando o frontend")
            await asyncio.to_thread(run, [npm_command(), "run", "build"], frontend, COMMAND_TIMEOUT)

        rollback_to = None
        mode = restart_mode()
        job.restart = mode if changes["backend"] else "none"
        job.state = "success"
        if job.restart == "none" and changes["backend"]:
            job.add("Atualização concluída. Reinicie o servidor para carregar o novo backend.")
        elif job.restart != "none":
            job.add("Atualização concluída. Reiniciando o servidor...")
        else:
            job.add("Atualização concluída")
    except Exception as error:  # noqa: BLE001 - qualquer falha precisa ser registrada e revertida
        job.state = "failed"
        job.error = str(error) if not isinstance(error, (CommandError, HTTPException)) else (
            error.output[-2000:] if isinstance(error, CommandError) else error.detail
        )
        job.add(f"Falha: {job.error}")
        if rollback_to:
            try:
                await asyncio.to_thread(git, "reset", "--hard", rollback_to)
                job.add("A versão anterior foi restaurada")
            except CommandError as reset_error:
                job.add(f"Não foi possível restaurar a versão anterior: {reset_error.output}")
    finally:
        job.finished_at = now_iso()
        check_cache.clear()
        try:
            await on_finished(job.snapshot())
        except Exception:  # noqa: BLE001
            logger.exception("Não foi possível registrar o resultado da atualização")
        if job.state == "success" and job.restart in {"self", "exit"}:
            schedule_restart(job.restart)


class UpdateSettingsInput(BaseModel):
    enabled: bool
    password: str | None = None


def create_update_router(get_db: Callable, admin_dependency, verify_password: Callable[[Request, dict, str], bool]) -> APIRouter:
    router = APIRouter(prefix="/system", tags=["Atualizações"])

    async def load_settings() -> dict:
        return await get_db().system_settings.find_one({"id": SETTINGS_ID}, {"_id": 0}) or {"id": SETTINGS_ID, "enabled": False}

    async def save_settings(settings: dict):
        await get_db().system_settings.replace_one({"id": SETTINGS_ID}, settings, upsert=True)

    async def require_enabled(user=Depends(admin_dependency)):
        if not (await load_settings()).get("enabled"):
            raise HTTPException(409, "As atualizações automáticas estão desabilitadas. Habilite-as primeiro.")
        return user

    @router.get("/updates")
    async def update_overview(user=Depends(admin_dependency)):
        settings = await load_settings()
        return {
            "enabled": bool(settings.get("enabled")),
            "enabled_at": settings.get("enabled_at"),
            "last_update": settings.get("last_update"),
            "current": await asyncio.to_thread(current_state),
            "repository": await asyncio.to_thread(remote_url),
            "branch": branch_name(),
            "restart_mode": restart_mode(),
            "job": job.snapshot(),
        }

    @router.put("/updates/settings")
    async def update_settings(data: UpdateSettingsInput, request: Request, user=Depends(admin_dependency)):
        settings = await load_settings()
        if data.enabled and not settings.get("enabled"):
            if not data.password or not verify_password(request, user, data.password):
                raise HTTPException(403, "Senha incorreta. Confirme sua senha para habilitar as atualizações.")
        settings.update({
            "enabled": data.enabled,
            "enabled_at": now_iso() if data.enabled else None,
            "changed_by": user["id"],
            "changed_at": now_iso(),
        })
        await save_settings(settings)
        check_cache.clear()
        return {"enabled": data.enabled}

    @router.get("/updates/check")
    async def check(force: bool = False, user=Depends(require_enabled)):
        cached = check_cache.get("result")
        if cached and not force and time.monotonic() - check_cache["at"] < CHECK_CACHE_SECONDS:
            return cached
        result = await asyncio.to_thread(check_for_updates)
        check_cache.update(result=result, at=time.monotonic())
        return result

    @router.post("/updates/apply", status_code=202)
    async def apply(user=Depends(require_enabled)):
        if job.state == "running":
            raise HTTPException(409, "Já existe uma atualização em andamento.")

        async def on_finished(snapshot: dict):
            settings = await load_settings()
            settings["last_update"] = {
                key: snapshot[key] for key in ("state", "started_at", "finished_at", "from_commit", "to_commit", "error")
            } | {"by": user["id"]}
            await save_settings(settings)

        job.__init__()
        job.state = "running"
        job.started_at = now_iso()
        background_tasks.add(task := asyncio.create_task(execute_update(on_finished)))
        task.add_done_callback(background_tasks.discard)
        return job.snapshot()

    @router.get("/updates/status")
    async def status(user=Depends(admin_dependency)):
        return job.snapshot()

    return router
