#!/usr/bin/env python3
"""Initialize host-wide model settings or resolve one native workflow dispatch."""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import tomllib


# Used only by `init`; resolve never substitutes these for a missing setting.
BOOTSTRAP = b'''# Models for portable workflow roles on this Codex host.
execution = "gpt-6.2-sol"
advanced = "gpt-6.2-astra"
'''
ROLE_LANES = {
    "pw_coordinator": "execution",
    "pw_worker": "execution",
    "pw_reviewer": "execution",
    "pw_designer": "advanced",
    "pw_reviewer_high": "advanced",
}
MODEL_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9._:/-]*", re.ASCII)
VALID_EFFORTS = {"low", "medium", "high", "xhigh", "max", "ultra"}
PORTABLE_ROLE_FIELDS = {"name", "description", "model_reasoning_effort", "sandbox_mode", "developer_instructions"}


class SettingsError(Exception):
    pass


def settings_path() -> Path:
    home = Path(os.environ.get("CODEX_HOME") or "~/.codex").expanduser()
    if not home.is_absolute():
        raise SettingsError("CODEX_HOME must name an absolute host path so all repositories use the same settings.")
    return home / "portable-workflow" / "models.toml"


def init_settings(path: Path) -> bool:
    """Publish a complete file without replacing an existing file, including on races."""
    if path.exists() or path.is_symlink():
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(dir=path.parent, prefix=".models-")
    temporary = Path(name)
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(BOOTSTRAP)
            handle.flush()
            os.fsync(handle.fileno())
        try:
            os.link(temporary, path)
        except FileExistsError:
            return False
    finally:
        temporary.unlink()
    return True


def read_settings(path: Path) -> dict[str, str]:
    try:
        with path.open("rb") as handle:
            settings = tomllib.load(handle)
    except FileNotFoundError as exc:
        raise SettingsError(f"shared settings missing at {path}. Run `python3 .codex/portable-workflow/models.py init` once on this host.") from exc
    except (UnicodeError, tomllib.TOMLDecodeError) as exc:
        raise SettingsError(f"invalid TOML at {path}. Repair the shared execution and advanced assignments: {exc}") from exc
    expected = set(ROLE_LANES.values())
    if set(settings) != expected:
        raise SettingsError(f"{path} must contain exactly two top-level keys, execution and advanced.")
    for lane, model in settings.items():
        if not isinstance(model, str) or not MODEL_ID.fullmatch(model):
            raise SettingsError(f"{lane} in {path} must be a quoted native Codex model ID without spaces.")
    return settings


def read_role(name: str) -> dict:
    path = Path(__file__).resolve().parents[1] / "agents" / f"{name}.toml"
    try:
        with path.open("rb") as handle:
            role = tomllib.load(handle)
    except (OSError, UnicodeError, tomllib.TOMLDecodeError) as exc:
        raise SettingsError(f"cannot read role at {path}; reconcile the installed role: {exc}") from exc
    effort = role.get("model_reasoning_effort")
    instructions = role.get("developer_instructions")
    sandboxes = {
        "pw_worker": {"workspace-write"},
        "pw_coordinator": {"workspace-write", "read-only"},
    }.get(name, {"read-only"})
    sandbox = role.get("sandbox_mode")
    if (role.get("name") != name or "model" in role or "model_provider" in role
            or not isinstance(effort, str) or effort not in VALID_EFFORTS
            or not isinstance(sandbox, str) or sandbox not in sandboxes
            or not isinstance(instructions, str) or not instructions.strip()):
        raise SettingsError(f"invalid model-neutral role at {path}; reconcile its name, effort, sandbox and instructions.")
    return role


def dispatch(path: Path, name: str, designer_high: bool, available_models: list[str] | None) -> dict:
    if designer_high and name != "pw_designer":
        raise SettingsError("--designer-high applies only to pw_designer.")
    lane = ROLE_LANES[name]
    model = read_settings(path)[lane]
    if available_models is not None and model not in available_models:
        raise SettingsError(f"{name} requests {model} from {lane} in {path}, which is absent from the supplied native model inventory. Verify availability on this client or ask the owner to update {lane}.")
    role = read_role(name)
    return {
        "role": name,
        "lane": lane,
        "source": str(path),
        "sandbox_mode": role["sandbox_mode"],
        "role_instructions": role["developer_instructions"],
        "native_only_role_settings": sorted(role.keys() - PORTABLE_ROLE_FIELDS),
        "requires_enforced_role_sandbox": name == "pw_coordinator" and role["sandbox_mode"] == "read-only",
        "spawn_parameters": {
            "fork_turns": "none",
            "model": model,
            "reasoning_effort": "high" if designer_high else role["model_reasoning_effort"],
        },
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("init", help="create host settings once; preserve any existing file")
    resolve = commands.add_parser("resolve", help="print read-only native dispatch inputs as JSON")
    resolve.add_argument("role", choices=ROLE_LANES)
    resolve.add_argument("--designer-high", action="store_true", help="request high effort for a difficult designer assignment")
    resolve.add_argument("--available-model", action="append", help="one ID from the client's authoritative inventory; repeat for every available ID")
    args = parser.parse_args()
    try:
        path = settings_path()
        if args.command == "init":
            if init_settings(path):
                print(f"Created {path}")
            else:
                read_settings(path)
                print(f"Existing settings preserved at {path}")
        else:
            print(json.dumps(dispatch(path, args.role, args.designer_high, args.available_model), indent=2))
    except (SettingsError, OSError, RuntimeError) as exc:
        print(f"PORTABLE WORKFLOW MODELS: {exc}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
