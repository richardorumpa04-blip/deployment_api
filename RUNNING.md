# Quick start (no repetitive npm install + npm start)

This project includes simple helper scripts to make running the app easy on Windows / Laragon without manually running `npm install` and `npm start` every time.

Files added to the project root:

- `start.ps1` — PowerShell script that:
  - runs `npm install` if `node_modules` is missing,
  - starts `npm start` in a background process and saves the PID to `.crud-app.pid`.

- `stop.ps1` — PowerShell script that reads `.crud-app.pid` and stops the background process.

- `start.bat` and `stop.bat` — simple wrappers that call the corresponding PowerShell scripts (useful when double-clicking or invoking from cmd).

Usage (PowerShell recommended):

```powershell
cd e:\laragon\www\Deployment\crud-app
# Start the app (installs deps if needed) — runs in background and writes .crud-app.pid
.\start.ps1

# To stop the app started by the script
.\stop.ps1
```

Or from cmd / explorer, double-click `start.bat` to start and `stop.bat` to stop.

Notes & caveats:

- The script saves the background process PID to `.crud-app.pid` in the project folder. If you manually start the server (for example in a terminal), the scripts won't manage that process.
- If you prefer a production service manager (recommended for production), consider `pm2` (cross-platform) or setting up a Windows service (e.g. NSSM). The scripts here are for developer convenience.
- If your MySQL credentials differ from the defaults, set the environment variables (`DB_HOST`, `DB_USER`, `DB_PASS`, `DB_NAME`, `JWT_SECRET`) or update `db/config.js` before starting.

If you want, I can add a `pm2`-based script next so the app restarts automatically on crashes and can be managed via `pm2` commands. Want that?
