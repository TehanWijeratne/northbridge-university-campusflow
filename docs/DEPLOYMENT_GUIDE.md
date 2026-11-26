# Deployment Guide

The live demo needs three hosted pieces: **MongoDB Atlas** (database), **Cloudinary** (persistent images) and **Render** or **Railway** (API). The mobile app runs in Expo Go or as an Expo build and points at the hosted API.

> ⚠️ Render and Railway disks are wiped on every deploy and restart. Without Cloudinary keys, uploaded images will disappear, so configure Cloudinary for any hosted environment.

## 1. MongoDB Atlas

1. Create a free **M0** cluster at <https://cloud.mongodb.com>.
2. **Database Access** → add a database user with a strong password.
3. **Network Access** → add `0.0.0.0/0`. Render and Railway use changing outbound IPs; the user and password still protect the database.
4. **Connect → Drivers** → copy the connection string and add a database name:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/campusflow?retryWrites=true&w=majority`

## 2. Cloudinary

1. Sign up at <https://cloudinary.com> (the free tier is enough).
2. From the dashboard, copy **Cloud name**, **API key** and **API secret**.
   Images are stored under the `campusflow/` folder (`facilities/`, `staff/`, `complaints/`, `avatars/`).

## 3. Deploy the API

### Option A: Render (Blueprint, recommended)

1. Push this repository to GitHub.
2. In Render: **New → Blueprint** → choose the repo. Render reads [`render.yaml`](../render.yaml):
   - root directory `backend`
   - build `npm ci --include=dev && npm run build`
   - start `npm start`
   - health check `/api/health`
   - `JWT_SECRET` is generated automatically
3. Fill in the prompted secrets:

| Variable | Value |
|---|---|
| `MONGODB_URI` | Atlas string from step 1 |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | from step 2 |
| `PUBLIC_BASE_URL` | your service URL, e.g. `https://campusflow-api.onrender.com` |

4. Once deployed, open `https://<service>.onrender.com/api/health`. Expect `"database": "connected"` and `"storage": "cloudinary"`.

> Free Render services sleep after about 15 minutes of inactivity, and the first request afterwards takes about 30–60 seconds. Open the health URL a minute before a demo.

### Option B: Railway

1. **New Project → Deploy from GitHub repo**, set **Root Directory** to `backend`.
2. Build command `npm ci --include=dev && npm run build`; start command `npm start`.
3. Add the same variables as above, plus `NODE_ENV=production` and a long random `JWT_SECRET`.
4. **Settings → Networking → Generate Domain**, then check `/api/health`.

### Environment variables (reference)

| Variable | Required | Notes |
|---|---|---|
| `MONGODB_URI` | ✅ | Atlas connection string |
| `JWT_SECRET` | ✅ in production | Long random string; the server refuses to start in production without it |
| `JWT_EXPIRES_IN` | | default `7d` |
| `NODE_ENV` | | `production` on the host |
| `PORT` | | Injected by Render/Railway; default 5000 locally |
| `CORS_ORIGIN` | | `*` (mobile apps send no Origin header) or a comma-separated list |
| `CLOUDINARY_*` | ✅ for hosting | Without them, images go to local disk |
| `PUBLIC_BASE_URL` | | Used to build local-disk image URLs |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | for scripts | Used by `seed` and `create-admin` |

Never commit `.env`. It is git-ignored, and `.env.example` documents the keys.

## 4. Create the admin account and sample data

Run these **from your computer**, with `backend/.env` holding the **Atlas** `MONGODB_URI`:

```bash
cd backend
# Either: full demo data (WIPES existing CampusFlow collections)
npm run seed -- --yes
# Or: only an administrator account
npm run create-admin
```

Both read `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`. The seeded demo students use the password `Student@123`. Change or remove them before sharing a public demo.

## 5. Point the mobile app at the hosted API

```bash
cd mobile
cp .env.example .env
# edit .env:
EXPO_PUBLIC_API_URL=https://campusflow-api.onrender.com
npx expo start --clear     # --clear makes Expo pick up the new env value
```

Open the app in Expo Go. **Profile → Connected server** shows the URL the app is using, which helps confirm that the live demo is not hitting localhost.

### Optional: installable Android build

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview   # produces an .apk you can install
```

Set `EXPO_PUBLIC_API_URL` as an EAS environment variable (or in `.env`) before building.

## 6. Post-deployment checklist

- [ ] `/api/health` → `database: connected`, `storage: cloudinary`
- [ ] Register a new student in the app → lands on Home
- [ ] Admin login → Dashboard shows counts
- [ ] Create a facility **with a photo** → image URL starts with `https://res.cloudinary.com/`
- [ ] Book that facility as a student → approve as admin
- [ ] Submit a maintenance request with a photo → visible to admin
- [ ] Restart or redeploy the service → images still load (proves persistence)

## Troubleshooting

| Symptom | Fix |
|---|---|
| App shows "Can't reach CampusFlow servers" | Wrong `EXPO_PUBLIC_API_URL`, Render service asleep, or (locally) phone and computer on different Wi-Fi networks or a firewall blocking port 5000 |
| `MongoServerSelectionError` in the logs | Atlas Network Access is missing `0.0.0.0/0`, or there's a typo in the password (URL-encode special characters) |
| Images vanish after a redeploy | Cloudinary variables are not set on the host |
| `Missing required environment variable: JWT_SECRET` | Set `JWT_SECRET` on the host |
| `port 5000 is already in use` | Another API instance is running locally; stop it first |
