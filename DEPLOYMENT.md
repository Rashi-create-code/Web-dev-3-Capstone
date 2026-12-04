# Deployment guide

Order matters: **database > backend (Render) > frontend (Vercel) > connect them**.

```
Browser ──► Vercel (React)  ──► Render (Express API) ──► MongoDB Atlas
```

## 0. Push the project to GitHub

```bash
git init
git add .
git commit -m "Capstone: Cartly e-commerce"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```
`.env` files are git-ignored, so no secrets are uploaded. Keep the folders `backend/` and `frontend/` at the repo root.

## 1. Database: MongoDB Atlas (free)

1. Create an account at https://www.mongodb.com/atlas and create a free **M0** cluster.
2. **Database Access** > Add a database user (username + password). Save the password.
3. **Network Access** > Add IP address > **Allow access from anywhere** (`0.0.0.0/0`). Render's free plan has no fixed IP.
4. **Connect** > Drivers > copy the connection string and put your password in, and add a database name:
   `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/ecommerce_inventory?retryWrites=true&w=majority`
   (If the password has special characters like `@` or `#`, URL-encode them.)

**Load demo data once, from your own computer:**
```bash
cd backend
# put the Atlas string as MONGO_URI in backend/.env
npm install
npm run seed
```
The seed script wipes the collections it uses, so run it on a fresh database only.

## 2. Backend on Render (backend only)

1. Go to https://render.com > **New +** > **Web Service** > connect your GitHub repo.
2. Fill in:

| Setting | Value |
|---|---|
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance type | Free |
| Health Check Path | `/health` (under Advanced) |

3. Add **Environment Variables**:

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGO_URI` | your Atlas connection string |
| `JWT_ACCESS_SECRET` | any long random string |
| `JWT_REFRESH_SECRET` | a different long random string |
| `CLIENT_ORIGIN` | `*` for now (you will change it in step 4) |

   Generate secrets with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
4. Click **Create Web Service**. When the deploy is live, open `https://<your-service>.onrender.com/health`.
   You should see `"API is healthy"`. This URL is your **backend URL**.

(Alternative: the included `render.yaml` is a Blueprint that pre-fills these settings: **New + > Blueprint**.)

> Render's free plan sleeps after ~15 minutes of inactivity, so the first request after a break can take 30-60 seconds. Open the `/health` URL before your demo to wake it up.

## 3. Frontend on Vercel

1. Go to https://vercel.com > **Add New... > Project** > import the same GitHub repo.
2. Configure:

| Setting | Value |
|---|---|
| Root Directory | `frontend` (click Edit and select the folder) |
| Framework Preset | Vite (detected automatically) |
| Build Command | `npm run build` |
| Output Directory | `dist` |

3. Open **Environment Variables** and add:

| Key | Value |
|---|---|
| `VITE_API_URL` | your Render URL, e.g. `https://cartly-api.onrender.com` (no trailing slash, no `/api/v1`) |

4. Click **Deploy**. Your site will be at `https://<project>.vercel.app`.

`frontend/vercel.json` already contains the rewrite rule that makes page refreshes and direct links
(e.g. `/orders/123`) work on a single page app.

> `VITE_*` variables are baked in at build time. If you change `VITE_API_URL` later, **redeploy** the frontend.

## 4. Connect them (CORS)

1. Back in Render > your service > **Environment**, change `CLIENT_ORIGIN` to your Vercel URL, exactly, with no trailing slash:
   `https://<project>.vercel.app`
   (Several origins can be listed, separated by commas, for example a custom domain too.)
2. Render redeploys automatically. Open the Vercel site and log in with `customer1@shop.test` / `Password@123`.

## 5. Checklist before submission

- [ ] `https://<render>/health` returns "API is healthy"
- [ ] Login works on the Vercel site (customer, seller, admin)
- [ ] Products load with images, search and filters work
- [ ] Add to cart > checkout > order appears in *My orders*
- [ ] Seller can confirm/ship the order, and the customer sees the status change
- [ ] README has the live frontend link, live backend link and GitHub link

## Troubleshooting

| Problem | Fix |
|---|---|
| Site shows "Cannot reach the server" | Render is asleep (wait a minute and retry), or `VITE_API_URL` is wrong. Redeploy after changing it. |
| Browser console: CORS error | `CLIENT_ORIGIN` on Render must equal the Vercel URL exactly (https, no trailing slash). |
| Render deploy fails with "MongoDB Connection Error" | Atlas Network Access must allow `0.0.0.0/0`, and the password in `MONGO_URI` must be URL-encoded. |
| Fatal Config Error: Missing required environment variables | Add `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` and `MONGO_URI` in Render. |
| 404 when refreshing a page on Vercel | Make sure Root Directory is `frontend` so `vercel.json` is used. |
| Login says "Too many authentication attempts" | The API limits auth calls to 20 per 15 minutes per IP. Wait or try later. |
| No products shown | You have not run `npm run seed` against the Atlas database. |
