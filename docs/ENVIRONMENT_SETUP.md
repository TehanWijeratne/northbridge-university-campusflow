# Environment Setup

CampusFlow reads all of its configuration from **environment variables**. Secrets never go into source code, Git, documentation or chat messages.

| Where it runs | Where the values live | Committed to Git? |
|---|---|---|
| API on your computer | `backend/.env` | No (git-ignored) |
| API on Render | Render dashboard → your service → **Environment** | No (stored by Render) |
| Mobile app (Expo) | `mobile/.env` | No (git-ignored) |
| Templates showing the keys | `backend/.env.example`, `mobile/.env.example` | Yes, placeholders only |

> **Golden rules**
> - Type real values **only** into `backend/.env`, `mobile/.env` or the Render dashboard.
> - Do not paste passwords, connection strings or API secrets into chats, issues, screenshots or docs.
> - If a secret is ever exposed (committed, pasted or screenshotted), **rotate it**: create a new one in Atlas or Cloudinary and delete the old one. Don't keep using it.

---

## 1. Backend: `backend/.env`

### Create the file

From the project root:

```powershell
# Windows PowerShell
Copy-Item backend\.env.example backend\.env
```
```bash
# macOS / Linux / Git Bash
cp backend/.env.example backend/.env
```

Open `backend/.env` in VS Code. Check that its tab shows the name **`.env`**, not `.env.example`.

### Fill in the values

| Variable | Required | Where to get it | Example of the *shape* (not a real value) |
|---|---|---|---|
| `MONGODB_URI` | Yes | Atlas → your cluster → **Connect** → **Drivers** | `mongodb+srv://<username>:<password>@<cluster-host>/campusflow?retryWrites=true&w=majority` |
| `JWT_SECRET` | Yes | Generate it (command below) | 96 random hex characters |
| `JWT_EXPIRES_IN` | | | `7d` |
| `CLOUDINARY_CLOUD_NAME` | For uploads | Cloudinary Console → **Settings → API Keys** (also on the Dashboard) | `<cloud-name>` |
| `CLOUDINARY_API_KEY` | For uploads | Same page | `<api-key>` |
| `CLOUDINARY_API_SECRET` | For uploads | Same page (click the eye icon to reveal it) | `<api-secret>` |
| `PORT` | | | `5000` (leave it out on Render) |
| `NODE_ENV` | | | `development` locally |
| `CORS_ORIGIN` | | Only if a web build calls the API from another origin | empty (`*` is accepted in development only) |
| `STUDENT_EMAIL_DOMAINS` | | Domains allowed to sign up as students | `student.northbridge.edu` |
| `PUBLIC_BASE_URL` | | Only for local-disk images | leave empty |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | for scripts | You choose | used by `npm run create-admin` / `npm run seed` |
| `SEED_STUDENT_PASSWORD` | for `seed` | You choose (8+ characters) | password of every sample student created by `npm run seed` (and by `dev:memory`) |
| `DNS_SERVERS` | no | Only if needed | comma-separated DNS servers (e.g. `1.1.1.1,8.8.8.8`) for the `mongodb+srv` lookup when the local DNS refuses it |

**Generate a JWT secret** (prints a fresh random value; paste it straight into `.env`):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### MongoDB Atlas: step by step

1. <https://cloud.mongodb.com> → create a free **M0** cluster.
2. **Database Access → Add New Database User**: choose *Password*, set a username, and click **Autogenerate Secure Password**. Copy it straight into a password manager or into `.env` (next steps).
3. **Network Access → Add IP Address**:
   - for local development: **Add Current IP Address**
   - for Render: `0.0.0.0/0`. Render's outgoing IPs change; your username and password still protect the database.
4. **Database → Connect → Drivers** → copy the connection string.
5. In `backend/.env`, set `MONGODB_URI=` to that string, then:
   - replace `<db_password>` with the password from step 2
   - add the database name `campusflow` after `.mongodb.net/`, so it reads `….mongodb.net/campusflow?retryWrites=…`
   - if the password contains `@ : / ? # [ ] %`, **URL-encode** them (for example `@` → `%40`), or generate a password without symbols.

### Cloudinary: step by step

1. <https://cloudinary.com> → sign up (free tier).
2. Console → **Settings (gear) → API Keys**.
3. Copy **Cloud name** → `CLOUDINARY_CLOUD_NAME`, **API Key** → `CLOUDINARY_API_KEY`, and **API Secret** → `CLOUDINARY_API_SECRET` in `backend/.env`.
4. Uploaded images appear under **Media Library → campusflow/** (`facilities/`, `staff/`, `complaints/`, `avatars/`, `news/`).

The API secret is used **only by the backend** to sign uploads. The mobile app sends photos to the CampusFlow API, which forwards them to Cloudinary, so the app never sees any Cloudinary key.

### Check it works

```bash
cd backend
npm run dev
```

Expected log, which shows host and database name only (credentials are never printed):

```
[db] connecting to mongodb+srv://<cluster-host>/campusflow ...
[db] connected (database "campusflow")
[api] file storage: Cloudinary
```

Then open <http://localhost:5000/api/health>. It should show `"database":"connected","storage":"cloudinary"`.

If something is wrong, the server stops with a hint, for example *"the database username or password in MONGODB_URI is wrong"* or *"Atlas may be blocking this machine"*.

### Load data into Atlas (optional)

```bash
cd backend
npm run create-admin        # only an admin (uses ADMIN_EMAIL / ADMIN_PASSWORD)
# or
npm run populate            # adds sample facilities, events and news; deletes nothing
npm run seed -- --yes       # DELETES all CampusFlow data, then loads the full sample set
                            #    (needs ADMIN_PASSWORD and SEED_STUDENT_PASSWORD)
```

---

## 2. Mobile app: `mobile/.env`

```powershell
Copy-Item mobile\.env.example mobile\.env
```

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_API_URL` | **Production** API, i.e. your Render URL such as `https://<service-name>.onrender.com` (no trailing slash). Required for production builds. |
| `EXPO_PUBLIC_USE_PRODUCTION_API` | `true` → Expo Go uses the Render API above. `false` (default) → Expo Go uses your computer. |
| `EXPO_PUBLIC_DEV_API_URL` | Optional local API address, e.g. `http://192.168.1.20:5000`. Leave empty to auto-detect the computer running Expo. |

> **Note:** Every `EXPO_PUBLIC_*` value is **built into the app** and anyone with the app can read it. Put only public URLs here, never keys or passwords.

After editing `mobile/.env`, restart Expo with a cleared cache:

```bash
cd mobile
npx expo start -c
```

In the app, **Profile → Connected server** shows which API is in use and whether it's `development` or `production`. If the production URL is missing or points to `localhost`, the sign-in screen shows a warning.

### Which API does the app use?

| How you run the app | `EXPO_PUBLIC_USE_PRODUCTION_API` | API used |
|---|---|---|
| `npx expo start` + Expo Go | `false` (default) | `EXPO_PUBLIC_DEV_API_URL`, or your computer on port 5000 |
| `npx expo start` + Expo Go | `true` | `EXPO_PUBLIC_API_URL` (Render) |
| Production build (`expo export`, EAS build) | any | `EXPO_PUBLIC_API_URL` (Render) |

---

## 3. Render (production API)

Enter the backend values in **Render dashboard → your service → Environment**. The step-by-step guide is in [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md). Do not set `PORT`, because Render provides it. Do not upload a `.env` file.

## 4. What Git ignores

`.gitignore` files exclude `.env`, `.env.*` (except `.env.example`), `.env*.local`, `node_modules/`, `backend/dist/`, `backend/uploads/` (local test images), `mobile/.expo/`, build outputs and logs. Run `git status` before every commit. A `.env` file must never appear in it.
