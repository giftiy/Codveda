# Level 1 · Task 1: Development environment

| Tool | Purpose | Check |
| --- | --- | --- |
| Node.js 22.18+ | Runs the servers and build tools | `node --version` |
| npm | Installs packages, runs scripts | `npm --version` |
| Git | Version control | `git --version` |
| VS Code | Code editor | `code --version` |
| PostgreSQL 17 | Database for Levels 2 and 3 | `psql --version` |

Check everything at once:

```bash
node check-environment.mjs
```

## Install on Windows

```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
winget install Microsoft.VisualStudioCode
winget install PostgreSQL.PostgreSQL.17
```

`psql` is not added to `PATH` by the installer. It lives in
`C:\Program Files\PostgreSQL\17\bin`; the check script looks there too.

## Configure Git and connect the repository

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"

git init -b main
git remote add origin https://github.com/giftiy/Codveda.git
```

## Git commands used in this project

| Command | What it does |
| --- | --- |
| `git status` | Show changed files |
| `git add <path>` | Stage changes for the next commit |
| `git commit -m "message"` | Save the staged changes |
| `git log --oneline` | Show history |
| `git switch -c <name>` | Create a branch and move to it |
| `git pull` / `git push` | Download / upload commits |

## Terminal commands

| Task | PowerShell | Bash |
| --- | --- | --- |
| Current folder | `pwd` | `pwd` |
| List files | `ls` | `ls -la` |
| Change folder | `cd name` | `cd name` |
| Create a folder | `mkdir name` | `mkdir name` |
| Copy a file | `cp a b` | `cp a b` |
| Print a file | `cat file` | `cat file` |
| Search in files | `Select-String text *.js` | `grep text *.js` |
