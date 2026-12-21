# CLAUDE.md

Upstream Tiedenwerk keeps its agent notes in `webapp/AGENTS.md`; read that for code conventions. This file holds only our fork's notes, so upstream merges stay clean.

<!-- BEGIN gravitt-family-notes: fork-specific section, keep separate from upstream content -->
## Gravitt family fork notes (chrisatsiliconbay/tiedenwerk)

Family TV calendar built on Tiedenwerk (formerly Kinboard). Fork: `github.com/chrisatsiliconbay/tiedenwerk`, upstream: `github.com/svenger87/tiedenwerk`.

Read `docs/BUILD_PLAN.md` first. Work one phase at a time, in the "Suggested build order".

### Working style (chris / SiliconBay Labs)
- One step or command at a time; verify each before moving on.
- Ask one question at a time and wait for the answer.
- Commit small, descriptive commits; never commit `.env`, tokens or keystores.

### Environment
- Claude Code runs on chris's Windows PC (SiliconBay). Clone the fork there: `git clone https://github.com/chrisatsiliconbay/tiedenwerk.git`.
- Add upstream for syncing: `git remote add upstream https://github.com/svenger87/tiedenwerk.git`.
- Deploy to the Proxmox VM over SSH: `docker context create kinvm --docker "host=ssh://<user>@<vm-ip>"`, then `docker --context kinvm compose up -d`. No Docker Desktop needed on the PC.
- Compose files and `.env.example` for the app live in `webapp/docker/`.
- Host: Proxmox VM (Debian 12) running Docker Compose. Router: OPNsense VM.
- Public URL: https://kin.gravitthome.duckdns.org (only Claude/OAuth paths public; see plan Phase 2).
- Never expose Proxmox port 8006. Only TCP 443 is forwarded.
- TV: Fire TV Cube (Fire OS). Wrapper app lives in `firetv/`; APK built by GitHub Actions.

### Secrets (in `.env` / GitHub secrets only)
DUCKDNS_TOKEN, Google OAuth client ID/secret, SMTP credentials, ANTHROPIC_API_KEY (optional), Android keystore + passwords.

### Keep upstream merges easy
Put our code in new files/folders (`firetv/`, TV route, categories, deadlines) where possible. License is AGPL-3.0.

### Claude skill
`claude/skills/family-calendar-intake/SKILL.md` must match the app's real MCP tool names; update it when tools change. Until the app is running and reachable, calendar intake saves to Google Calendar instead.
<!-- END gravitt-family-notes -->
