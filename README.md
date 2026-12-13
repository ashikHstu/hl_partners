# Partner Ledger

Create a business, share its 6‑character code, and let every partner record contributions and costs in real time.
For each business you see: **current budget**, **total contributed**, **combined cost**, and per partner **contributed / share of cost / remaining**.

## How the numbers work
- Current budget = total contributed − total cost
- Share of cost = total cost ÷ number of partners (costs are split equally)
- Partner remaining = partner's contribution − share of cost (a red "Still to add" means they have put in less than their share)
- All partners' remaining amounts add up to the current budget.

## Run locally first (no Firebase)
```
npm install
npm run dev
```
`.env` ships with `VITE_BACKEND=local`, so data is kept in your browser. To test sharing, sign in with one name,
create a business, sign out, then sign in with another name and join using the code.

## Switch to Firebase later
All data access lives in `src/data/` (`local.js` and `firebase.js` expose the same functions). The pages never import Firebase.
Do the steps below, then set `VITE_BACKEND=firebase` in `.env` and restart `npm run dev`. No page code changes.

## Add Firebase (step by step)
1. Go to https://console.firebase.google.com → **Add project**.
2. **Project settings → Your apps → Web (</>)** → register an app → copy the `firebaseConfig` values.
3. Copy `.env.example` to `.env` and paste the values (`VITE_FIREBASE_API_KEY=...`, etc.).
4. **Build → Authentication → Get started → Sign-in method**: enable **Google** and **Anonymous**.
   **Authentication → Settings → Authorized domains**: your deploy domain is added here (localhost is already allowed).
5. **Build → Firestore Database → Create database** (production mode, pick a region).
6. **Firestore → Rules**: paste the contents of `firestore.rules` and **Publish**.
7. Run:
   ```
   npm install
   npm run dev
   ```
8. Deploy (optional):
   ```
   npm i -g firebase-tools
   firebase login
   firebase init hosting   # public dir: dist, single-page app: yes (keep existing firebase.json)
   npm run build && firebase deploy
   ```

## Data model (Firestore)
```
businesses/{CODE}                 name, currency, partners[{id,name}], ownerUid, memberUids[], createdAt
  contributions/{id}              partnerId, amount, date, note, createdBy, createdByName, createdAt
  expenses/{id}                   title, category, amount, date, note, createdBy, createdByName, createdAt
```
The document ID is the business code. Anyone signed in who knows the code can open it and join;
only members can read or write its contributions and costs (see `firestore.rules`).
