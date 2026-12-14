# Profile Bio link — apni website host karo

Ye asli deployable website hai. Host karne ke baad Google/Chrome mein khulegi, log signup/login karke plan buy kar sakenge.

## Plans
Free $0/month · Normal $2/month · Pro $5/month (is order mein)

## Local chalao
```bash
npm start              # http://localhost:3000 (koi install nahi, zero dependency)
npm start              # http://localhost:3000
```
Node 22.5+ chahiye (built-in SQLite `data.db` file banti hai — backup rakhna).

## Hosting (Render / Railway / VPS)
1. Ye folder GitHub par push karo, ya zip upload karo.
2. **Render:** New Web Service → repo chuno → Build: `npm start              # http://localhost:3000 (koi install nahi, zero dependency)
3. Environment variables set karo:
   - `BASE_URL=https://tumhara-domain.com`
   - `OWNER_USERNAME=sahil` (tumhara signup username — Admin sirf isi ko)
   - `GOOGLE_CLIENT_ID=...` (Google Cloud Console mein apne domain ko Authorized JavaScript origin mein add karo: `https://tumhara-domain.com`)
   - `RAZORPAY_KEY_ID=...` aur `RAZORPAY_KEY_SECRET=...` (Razorpay Dashboard → Settings → API Keys, Live keys; website approval ke baad milengi. USD/international payments bhi enable karna $2/$5 ke liye, warna currency INR karke amount badlo server.js PLANS mein.)
4. Apna domain host se connect karo (DNS CNAME/A record host batayega), HTTPS on rakho — fingerprint (WebAuthn) sirf HTTPS par chalta hai.
5. Google Search mein laane ke liye: Google Search Console mein domain add karke sitemap/URL submit karo.

## Admin (hidden)
Dashboard logo par **5 baar tap** → pehli baar permanent Admin password daalkar fingerprint add karo → uske baad Admin **sirf fingerprint** se khulega (password se nahi). Admin password Saniya ne chat mein diya hai; badalna ho to `ADMIN_PASSWORD_HASH` env set karo.

## Security
Password PBKDF2 hash, session httpOnly cookie, rate limits, disposable email block, Razorpay signature server-side verify hone par hi plan 30 din active hota hai, security headers. Secrets sirf env mein rakho, code mein kabhi nahi.
