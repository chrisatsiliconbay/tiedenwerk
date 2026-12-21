# Daily summary email

Every morning the board emails the family one page: today, tomorrow, and the
deadlines of the next two weeks by category. The same page is on the board at
**Coming up > Daily summary**, to print, save as a PDF, download or email now.

It stays off until the settings below are on the server.

## Set it up

The board must run an image of this fork that has the feature.

1. In the family Gmail account, turn on
   [2-Step Verification](https://myaccount.google.com/signinoptions/two-step-verification),
   then create an [app password](https://myaccount.google.com/apppasswords).
   Google shows it once.
2. On the server, in `/opt/tiedenwerk`, put `compose.override.yml` from this
   folder, and `summary.env.example` as `summary.env`.
3. `chmod 600 summary.env`, then fill it in: the Gmail address, the app
   password (with or without its spaces) and who gets the email.
4. `docker compose up -d`
5. On the board, open **Coming up > Daily summary** and press **Email it now**.

## Good to know

- The time is the family's (Settings > Language > time zone), and follows
  daylight saving.
- If sending fails it is tried again every 15 minutes, four times in all, up
  to three hours after the set time. If the server was off all that while,
  that day has no email.
- The log says how it went, without addresses:
  `docker logs tiedenwerk-webapp 2>&1 | grep daily-summary`
- Changing the Google account's password revokes its app passwords: create a
  new one and put it in `summary.env`.
- To stop it, remove `compose.override.yml` and run `docker compose up -d`.
- Anyone signed in to the board can press **Email it now**. It only ever goes
  to the addresses in `summary.env`, at most three times in ten minutes.
- Another mail service: `SUMMARY_SMTP_HOST` and `SUMMARY_SMTP_PORT` (465 is
  TLS from the start; any other port has to offer STARTTLS).
