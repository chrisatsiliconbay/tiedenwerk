# Family TV Calendar: Build Plan

Gravitt family plan for our fork, `chrisatsiliconbay/tiedenwerk`. Kinboard is now called Tiedenwerk upstream; "Kinboard" below means the same app.

## Decisions so far
| Item | Decision |
|---|---|
| Base app | Fork `chrisatsiliconbay/tiedenwerk` of upstream `svenger87/tiedenwerk` (formerly Kinboard), AGPL-3.0 |
| Hosting | Docker Compose on the Proxmox server (dedicated VM or LXC) |
| Router | OPNsense VM |
| Public address | `kin.gravitthome.duckdns.org` (DuckDNS) |
| TLS | Let's Encrypt via DuckDNS DNS challenge |
| TV | Fire TV Cube, sideloaded WebView wrapper APK, installed with Downloader |
| TV network | IoT VPN/VLAN, reaches the Kinboard VM over the LAN through an OPNsense rule |
| Phones (parents) | Claude custom connector at `https://kin.gravitthome.duckdns.org/api/mcp` |
| Phones (kids) | Kinboard web app, joined with the family code |
| Build/deploy | Claude Code |

## Phase 1: Get it running locally (on Proxmox)
1. ~~Fork upstream on GitHub~~ Done: `github.com/chrisatsiliconbay/tiedenwerk` (fork of `svenger87/tiedenwerk`).
2. Create a Proxmox VM (Debian 12, 4 GB RAM, 2 vCPU, 40 GB) with Docker and the Compose plugin.
3. Clone the fork, copy `.env.example` to `.env`, generate secrets, and run `docker compose up -d`.
4. Open `http://<vm-ip>:<port>` from a laptop, create the family, add the 4 members and colors.
5. Connect the shared Google "Family" calendar (two-way sync).

**Done when:** the board loads on the LAN and shows the family calendar.

## Phase 2: Public endpoint for Claude
1. DuckDNS: confirm `gravitthome.duckdns.org` points at the home IP. `kin.gravitthome.duckdns.org` resolves to the same IP automatically.
2. Reverse proxy: Caddy (OPNsense plugin or a small LXC) with the DuckDNS DNS module for the cert.
3. OPNsense: port-forward TCP 443 to the proxy only. Never forward 8006 (Proxmox).
4. Proxy rules: publicly allow only `/api/mcp`, `/.well-known/oauth-*`, `/api/oauth/register`, `/api/oauth/token`, `/icons/`, and the consent page plus its assets. Everything else answers only to LAN/VPN source IPs.
5. In Kinboard Settings, turn on "Allow AI assistants".
6. Each parent: Claude (web or desktop) > Settings > Connectors > Add custom connector > the `/api/mcp` URL > approve on the consent page with the family PIN.
7. Test from a phone: "What's on the family calendar Thursday?" and "Add a dentist appointment for <kid> Tuesday 3pm."

**Risk:** the ISP may block inbound 443. Test early with an outside check.

## Phase 3: Fire TV app
1. New folder `firetv/` in the fork: a minimal Android app (Kotlin, one Activity, full-screen WebView, keeps the screen awake, reloads on network errors).
2. Board URL set at build time (`BOARD_URL`), defaulting to the internal LAN address.
3. Leanback launcher banner and icon, so it shows on the Fire TV home row.
4. GitHub Actions workflow that builds a signed release APK on each tag and attaches it to the GitHub Release.
5. Install on the Cube with Downloader from the release URL (or a short link).
6. OPNsense rule: allow the TV's IoT network to reach the Kinboard VM port only.

## Phase 3b: Kinboard as the Fire TV screensaver
1. Add an Android `DreamService` to the `firetv/` wrapper that shows the board's TV view in a WebView.
2. Fire OS has no menu to pick third-party screensavers, so set it once over ADB from a PC on the LAN (enable ADB debugging in Developer options first):
   `adb shell settings put secure screensaver_components <package>/<DreamService class>`
3. Optional: shorten the start delay with `adb shell settings put system screen_off_timeout` and `secure sleep_timeout`.
4. Shift the layout a few pixels every few minutes to avoid burn-in.
5. Fire OS updates can reset the screensaver to Amazon's; re-run the ADB command if so.
Reference: the open-source Aerial Views screensaver uses this same method on Fire TV.

## Phase 4: TV layout and remote control
**Built:** `/tv` (Today, This week, Tasks, Coming up tiles; arrows/OK/Back; idle rotation every 20 s after 2 min; dims during the Creatures bedtime). Point the Fire TV app at `http://192.168.1.240:3001/tv` (remote Menu button) to use it.

1. A "TV mode" route (`/tv` or `?display=tv`) with a 1920x1080, 10-foot layout: today, the week ahead, tasks.
2. D-pad focus navigation: visible focus ring, arrow keys move between tiles, OK opens, Back closes.
3. Auto-rotate between views when idle, and dim at night.

## Phase 5: Daily summary (chris's feature)
**Built:** steps 1-3, as a plain template (today, tomorrow, coming-up deadlines by category). The morning email goes to the addresses in the server's `summary.env`; `/daily-summary` prints, saves as PDF, downloads or emails it now. Setup: `family/daily-summary/README.md`. Step 4 (a Claude-written "gaps and conflicts") is still open.

1. A morning job in the existing cron container builds the day: events by person, tasks, tomorrow's early items.
2. Sends it by email over SMTP to each family member's address.
3. "Download today's summary" button produces a printable page/PDF.
4. Optional: a Claude API step adds "gaps and conflicts" (double-booked pickups, nobody covering an appointment).

## Phase 6: Photo of a schedule to calendar (from the Claude phone app)
No app code needed; it rides on Phase 2.
1. Parent snaps a photo in the Claude app: "add these to the family calendar."
2. Claude reads the image and calls Kinboard's MCP calendar write tool; Kinboard syncs the events to Google.
3. Set up a Claude Project ("Family Calendar") with instructions: member names and colors, default reminders, which calendar to use, always show the parsed list and ask before saving.
4. Test with a school flyer, a sports schedule, and a Dr. appointment card.

## Phase 7: Gmail and phone notifications (native Google Calendar)
No app code needed; it rides on Kinboard's two-way Google sync.
1. Each family member subscribes to the shared Google "Family" calendar.
2. Each person: Google Calendar > Settings > Family calendar > Event notifications: add Email (e.g. 1 day before) and Notification (e.g. 30 min before). Defaults are per person, per calendar.
3. Optional: "Daily agenda" email in the same settings page.
4. Check that events created by Kinboard/Claude use the calendar's default reminders, not "no reminders". Fix in the sync code if not.

## Phase 8: Tracking categories
Every event and task gets one category tag. Each category has a color/icon on the TV, its own Claude Project rules, and its own "deadline" fields.

| Category | What it tracks | Deadline fields (feed the peek) | Claude photo import handles |
|---|---|---|---|
| **Meals** | Weekly dinner plan, who cooks, lunches to pack | Grocery order cutoff, "thaw tonight" prep reminders | Recipe or menu photo > meal plan + shopping list items |
| **School** | Classes, early dismissals, no-school days, events | Homework/project due dates, permission slips, forms, fees, picture day | School flyer, newsletter, syllabus |
| **Chores** | Recurring chores per kid, points, streaks, allowance | Chore due today / overdue | Chore chart photo > recurring tasks |
| **Dr. appts** | Doctor, dentist, ortho, vision per person | Forms to fill, fasting, prescription refills, "book 6-month cleaning" follow-ups | Appointment card or portal screenshot |
| **Sports** | Practices, games, tournaments, location | Registration and payment deadlines, uniform/equipment, snack duty, carpool assignment | Team schedule PDF/photo, league email |

**Built (PR "category views and deadlines peek"):** the category is the title prefix (`Sports: …`), not a database column, so no migration and nothing new for the MCP tools to learn; `/categories` shows each category's next 30 days and flags Sports/Dr. events with no `Driver:` line. Deadlines are open tasks with a due day plus calendar entries whose title says something is due. Steps 1-3 below were the original plan, kept for reference.

Build steps:
1. Add a `category` field to events and tasks (enum above), with defaults per Google sub-calendar if we split them.
2. Add a `deadlines` table: title, category, person, due date, linked event, done flag. Deadlines are separate from events so a form due Friday for a game Sunday shows both.
3. Teach the MCP tools the category and deadline fields so Claude can file things correctly from a photo.
4. Sports and Dr. events get a "who drives" field, shown on the TV and checked by the gap finder.

## Phase 9: "Coming up" deadlines peek
**Built:** `/coming-up` (phones) and `/coming-up?display=tv` (10-foot, three columns), with countdown chips from the board's countdowns. Steps 3-4 (daily email, screensaver rotation, Sunday gap check) wait for Phases 4 and 5.

1. A TV tile and phone view showing the next 14 days of deadlines, grouped Overdue / This week / Next week, colored by category, with the person's avatar.
2. Countdown chips for big dates ("5 days to winter break", birthdays, tournaments).
3. Included in the daily summary email and in the screensaver rotation.
4. Weekly gap check every Sunday evening (Claude API): unassigned drivers, double bookings, deadlines with no owner, meals not planned.

## Phase 10: Kids' features
1. Morning and bedtime routine checklists per kid, checked off with the remote on the TV or on their phone (idea from FamQuest).
2. Chore streaks, points, a family leaderboard, and allowance tied to points (from Beacon; allowance is in upstream Kinboard).

## Phase 11: TV extras
1. Meal plan tile (tonight + rest of week) and shopping list on the TV.
2. Weather tile and "leave by" times for sports and Dr. events with a location.
3. Photo slideshow mixed into the screensaver (from a shared album folder), alternating with the board (Skylite UX / DAKboard style).
4. Birthday and holiday tiles.
5. Home Assistant widgets (doors, thermostat), if you run Home Assistant (from LX Family).

## Phase 12: Phone sync without Google (optional)
CalDAV/CardDAV so iPhones and Android phones can subscribe natively (from Tribu). Only needed if anyone won't use the Google calendar.

## Phase 13: Review card inside Claude (MCP App)
Upgrade from the text review table in the `family-calendar-intake` skill to a tappable form.
1. Add an MCP Apps UI resource to Kinboard's `/api/mcp` server: a "review import" card listing parsed items with category chips, person avatars, event/deadline toggle, driver picker, and Save selected.
2. Claude fills the card from the photo; the parent taps to fix and saves; the card calls Kinboard's write tools directly.
3. Verify it renders in the Claude mobile apps before relying on it; the skill's text table remains the fallback.

## Sharing the Claude skill
- Keep the skill in the fork at `claude/skills/family-calendar-intake/SKILL.md` so changes are versioned.
- Individual Claude plans can't share skills directly. Each parent uploads the zip: claude.ai/plugins > Add > Upload plugin.
- Each parent also adds the Kinboard custom connector (Phase 2, step 6); the skill does nothing without it.

## Suggested build order
1-2 (running + Claude) > 3 + 3b (TV app + screensaver) > 8 + 9 (categories + deadlines peek) > 4 (TV layout) > 6 + 7 (photo import + notifications setup) > 5 (daily email) > 10 > 11 > 12.

## Upstream sync
Keep our changes in new files and folders where possible (`firetv/`, TV mode route) so pulling upstream updates stays easy. AGPL: if the board is ever offered to people outside the household, publish the modified source.
