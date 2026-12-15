# dotfiles

Personal agent and dev configuration for Windows, with an install path for Debian and Ubuntu Linux.

The baseline is curated by hand and nothing syncs automatically. When the live setup improves, I refresh the baseline with an export and review the diff before committing it (see [Updating the baseline](#updating-the-baseline)).

## 🚀 New machine

_Run in PowerShell:_

```powershell
git clone https://github.com/owainjhughes/dotfiles
cd dotfiles
.\install.ps1
```

The script installs the tools that are missing (git, Node and VS Code via [winget](https://learn.microsoft.com/en-us/windows/package-manager/winget/); Claude Code and Codex via npm) and copies every config into place. It then asks which folders the write-boundary hook should allow, restores the third-party skills from the lock file, and installs the VS Code extensions.

_On Debian or Ubuntu, run in a shell instead:_

```bash
git clone https://github.com/owainjhughes/dotfiles
cd dotfiles
./install.sh
```

`install.sh` does the same job with apt. It takes Node from [NodeSource](https://github.com/nodesource/distributions), because Ubuntu's own package is too old for Claude Code, and VS Code from Microsoft's apt repo. VS Code config goes to `~/.config/Code/User`. The script skips `herdr-agent-state.ps1` and removes its hook entry from `settings.json`, because that file is herdr's PowerShell integration and herdr manages its own. `install.sh` has no export. I refresh the baseline from Windows only, so the scrub steps stay in `install.ps1`.

> [!NOTE]
> If winget had to install Node or VS Code, `npm` and `code` are not on PATH in the terminal that installed them. Open a new terminal and run `.\install.ps1` again. It skips the tools already installed, recopies the config, and asks for the allowed roots again.

_The remaining steps are interactive logins, so run them yourself:_

```powershell
gh auth login
claude    # log in on first run
codex     # log in on first run
```

## What's tracked

| Repo path | Installs to | What |
|---|---|---|
| `claude/CLAUDE.md` | `~\.claude\CLAUDE.md` | Global Claude Code instructions: the working contract, simplicity rules, README style, and the commit and git-autonomy policy |
| `claude/declauding-standard.md` | `~\.claude\declauding-standard.md` | The list of writing tics that `CLAUDE.md` imports |
| `claude/settings.json` | `~\.claude\settings.json` | Plugins and marketplaces (Claude Code installs them on first run), hook wiring, effort level, and empty commit and PR attribution |
| `claude/hooks/ask-git-gate.js` | `~\.claude\hooks\` | Agents commit, push and open PRs freely on feature branches. A commit or push to main, master, develop or staging asks first |
| `claude/hooks/comment-gate.js` | `~\.claude\hooks\` | Blocks the first stop of a chain when the working tree has new comment lines, so the agent justifies or deletes each one |
| `claude/hooks/herdr-agent-state.ps1` | `~\.claude\hooks\` | Reports session state to herdr when the session runs inside a herdr pane, and exits immediately otherwise |
| `claude/hooks/comment-baseline.js` | `~\.claude\hooks\` | Records the comment lines already in the working tree at session start, so the comment gate only flags lines that the session adds |
| `claude/hooks/comment-scan-lib.js` | `~\.claude\hooks\` | Comment scanner shared by the comment gate, the baseline hook and the declaude gate |
| `claude/hooks/herdr-pane-title.js` | `~\.claude\hooks\` | Copies the session's task summary into the herdr pane title and agents panel |
| `claude/hooks/session-lock.js` | `~\.claude\hooks\` | Allows one session per main checkout. An edit from a second session asks first, and linked worktrees are exempt |
| `claude/hooks/write-boundary.js` | `~\.claude\hooks\` | Blocks file edits and Bash commands that touch paths outside the allowed roots. The repo copy has no roots, so install asks for them and export strips them again |
| `claude/hooks/agent-model-gate.js` | `~\.claude\hooks\` | Denies a subagent call that names no model or would run on the parent model |
| `claude/hooks/pr-gate.js` | `~\.claude\hooks\` | Denies pull request creation unless the user typed `/implement` or `/incident` in the session |
| `claude/hooks/shell-delete-guard.js`, `script-delete-guard.js` | `~\.claude\hooks\` | Check shell commands and script code for dangerous deletes and nested shells |
| `claude/hooks/session-title.js` | `~\.claude\hooks\` | Sets the session name from `~\.claude\session-titles\<session_id>.txt` |
| `claude/hooks/declaude-gate.js` | `~\.claude\hooks\` | Runs the declauding linter on prose and comments before they ship. The hook reads the linter from `c:/installers/declauding` |
| `claude/declauding/` | `C:\installers\declauding\declauding\` | The declauding skill: the linter scripts and the register of writing tics that the declaude gate runs. `install.sh` does not copy it, because the hook reads a Windows path |
| `claude/local-marketplace/` | `~\.claude\local-marketplace\` | Local plugin marketplace that holds the `session-label` plugin. `settings.json` and `codex/config.toml` point at it by absolute path |
| `claude/skills/` | `~\.claude\skills\<name>\` | Skills written here and shipped with the repo (`implement`, `understand`, `bro`, `deliver`, `flywheel-review`, `minor`, `review-edit`, `review-noedit`, `daily-summary`, `dry-search`, `incident`, `socratic-tutor`) |
| `codex/AGENTS.md` | `~\.codex\AGENTS.md` | Codex instructions that mirror the Claude policies |
| `codex/config.toml` | `~\.codex\config.toml` | Codex config |
| `agents/skill-lock.json` | `~\.agents\.skill-lock.json` | Manifest of third-party skills. Install restores each one from its GitHub source, so the repo holds no copies of them |
| `vscode/settings.json`, `vscode/keybindings.json` | `%APPDATA%\Code\User\` | VS Code editor config |
| `vscode/extensions.txt` | Not copied | Extension list. Install passes each line to `code --install-extension` |
| `git/gitconfig` | `~\.gitconfig` | Git identity and defaults |

## Updating the baseline

_When the live setup has improved, from the repo root:_

```powershell
.\install.ps1 -Export
git diff
```

Export copies the live files back into the repo, refreshes the extension list, and removes the shipped skills from the lock file. It also removes machine-local state from `claude/settings.json` and `codex/config.toml`: the current model, the `autoMode` work-environment notes, and the project trust levels, hook hashes and marketplace revisions that Codex writes back on its own. Export does not run git, so you review the diff and commit the parts you want. Two consecutive exports produce the same result, so a line in `git diff` means the live config changed.
