# ExpenseManager Deployment Guide

Follow these steps in order to deploy the **Backend (Render)**, **Database (MongoDB Atlas)**, **Authentication (Firebase)**, and **Frontend Apps (Vercel)**.

---

## Step 1: Set Up MongoDB Atlas

1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with **Read and write to any database** permissions and save the username/password.
3. Under **Network Access**, allow your local IP (for testing) and Render outbound access (`0.0.0.0/0` if using dynamic Render IPs).
4. Click **Connect -> Drivers** and copy your connection string (`MONGODB_URI`), replacing `<username>` and `<password>`.

---

## Step 2: Set Up Firebase Authentication

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Go to **Authentication -> Sign-in method** and enable **Email/Password**.
3. **Web App Config (for User Web & Admin Web)**:
   * Go to **Project Settings -> General -> Your apps -> Add app (Web)**.
   * Copy `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, and `appId`.
   * These go into `VITE_FIREBASE_*` environment variables (publicly safe).
4. **Admin SDK Private Key (for Backend ONLY)**:
   * Go to **Project Settings -> Service accounts -> Generate new private key**.
   * From the downloaded JSON file, copy `project_id`, `client_email`, and `private_key` into `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` in `backend/.env` and Render.
   * **Never** commit the JSON file or place these keys in frontend `.env` files.

---

## Step 3: Deploy the Backend on Render

1. Push this repository to GitHub.
2. In [Render](https://render.com/), create a **New Blueprint** (uses `render.yaml`) or **New Web Service** connected to your repo:
   * **Build Command**: `npm install && npm run build:shared && npm --workspace=backend run build`
   * **Start Command**: `npm --workspace=backend run start`
   * **Health Check Path**: `/api/health`
3. Add all required Environment Variables:
   * `NODE_ENV=production`
   * `MONGODB_URI=<your atlas connection string>`
   * `FIREBASE_PROJECT_ID=<your project id>`
   * `FIREBASE_CLIENT_EMAIL=<your client email>`
   * `FIREBASE_PRIVATE_KEY=<your private key with \n newlines>`
   * `CORS_ORIGINS=https://your-user-app.vercel.app,https://your-admin-app.vercel.app`
4. Verify `https://<your-render-url>/api/health` returns `{ "success": true, "data": { "status": "ok", "database": "connected", "auth": "firebase" } }`.

---

## Step 4: Deploy User Web & Admin Web on Vercel

Deploy them as **two separate Vercel projects** from the same GitHub repository:

### Project 1: User Website
* **Root Directory**: `apps/user-web` (enable *"Include source files outside of the Root Directory"* in Vercel Project Settings).
* Vercel reads `apps/user-web/vercel.json` automatically (SPA rewrites + security headers + monorepo build).
* Environment Variables:
  * `VITE_API_BASE_URL=https://<your-render-url>/api`
  * `VITE_FIREBASE_API_KEY=...`
  * `VITE_FIREBASE_AUTH_DOMAIN=...`
  * `VITE_FIREBASE_PROJECT_ID=...`
  * `VITE_FIREBASE_STORAGE_BUCKET=...`
  * `VITE_FIREBASE_MESSAGING_SENDER_ID=...`
  * `VITE_FIREBASE_APP_ID=...`

### Project 2: Admin Website
* **Root Directory**: `apps/admin-web` (enable *"Include source files outside of the Root Directory"*).
* Vercel reads `apps/admin-web/vercel.json` automatically.
* Set the same `VITE_API_BASE_URL` and `VITE_FIREBASE_*` environment variables.

---

## Step 5: Post-Deployment Security & Admin Setup

1. **Firebase Authorized Domains**:
   * In Firebase Console -> **Authentication -> Settings -> Authorized domains**, add both your User Web and Admin Web Vercel domains.
2. **Render `CORS_ORIGINS`**:
   * Ensure `CORS_ORIGINS` on Render exactly matches both deployed `https://...vercel.app` URLs (no trailing slashes).
3. **Create Your First Administrator Account**:
   * First create your admin email/password account in Firebase Authentication (via Firebase Console -> Users -> Add user).
   * From a terminal configured with your production `backend/.env` (`MONGODB_URI` + Firebase Admin keys), run:
     ```bash
     npm --workspace=backend run create:admin -- admin@yourdomain.com
     ```
   * Sign in to your deployed Admin Website with that account.
