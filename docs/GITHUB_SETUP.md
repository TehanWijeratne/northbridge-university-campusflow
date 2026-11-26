# GitHub Setup

**Repository:** <https://github.com/TehanWijeratne/northbridge-university-campusflow>
**Default branch:** `main`. Render deploys from this branch.

## How the project is connected

```bash
git remote -v
# origin  https://github.com/TehanWijeratne/northbridge-university-campusflow.git (fetch)
# origin  https://github.com/TehanWijeratne/northbridge-university-campusflow.git (push)
```

If you ever need to connect a fresh copy of the folder:

```bash
git remote add origin https://github.com/TehanWijeratne/northbridge-university-campusflow.git
git branch -M main
git push -u origin main
```

Authentication uses the GitHub CLI (`gh auth login`) or Git Credential Manager. Don't put a personal access token in a remote URL or in any file.

## Security checks before every push

Run these from the project root:

```bash
git status                      # no .env files should be listed
git ls-files | grep -i "\.env"  # only backend/.env.example and mobile/.env.example
git diff --cached               # read what you are about to commit
```

Search the staged changes for anything secret-looking:

```bash
git diff --cached | grep -nEi "mongodb(\+srv)?://[^<]*:[^<]*@|api_secret|BEGIN .*PRIVATE KEY|ghp_|password\s*[:=]\s*['\"][^<]"
```

The command should print nothing. Placeholders such as `<username>:<password>` are fine.

### What `.gitignore` keeps out

| Ignored | Why |
|---|---|
| `.env`, `.env.*`, `.env*.local` (except `.env.example`) | Real secrets and local settings |
| `node_modules/` | Installed packages (recreated with `npm install`) |
| `backend/dist/` | Compiled output (Render builds its own) |
| `backend/uploads/` | Locally stored test images |
| `mobile/.expo/`, `mobile/dist/`, `web-build/` | Expo caches and build output |
| `*.log`, `.DS_Store` | Noise |

## If a secret is ever committed

Deleting the file in a new commit is **not enough**: the value stays in the Git history and may already have been copied.

1. **Rotate it immediately.**
   - Atlas: Database Access → edit the user → new password, then update `MONGODB_URI` in `.env` and Render.
   - Cloudinary: Settings → API Keys → generate a new key pair and delete the old one.
   - JWT: set a new `JWT_SECRET` in Render. This signs everyone out.
2. Remove the file (`git rm --cached <file>`), make sure it's in `.gitignore`, and commit.
3. Only if needed, rewrite history with a tool like `git filter-repo`. This is destructive, so coordinate before doing it.

## Commit history

Initial history pushed to GitHub:

1. Backend: Express + MongoDB API (auth, six modules, uploads, tests)
2. Mobile app (Expo Router) for students and admins
3. Documentation
4. Backend hardening for MongoDB Atlas, Cloudinary and Render deployment
5. News & Events module in the API (with tests)
6. Mobile: blue and white redesign, onboarding, desktop layout, News & Events, API URL configuration
7. Documentation: environment setup, deployment guide, GitHub setup, status and testing updates

Use short, descriptive commit messages ("Add X", "Fix Y") and commit related changes together.
