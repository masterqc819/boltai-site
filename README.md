# BoltAi website

Static GitHub Pages site for Yannick's BoltAi stack. No build step.

## Status
Local preview only until Yannick approves screenshots. Do not publish before approval.

## Architecture
- GitHub Pages: this static site (free).
- Cloudflare Worker `https://long-hall-50c4.yannicklaflamme25.workers.dev`: auth, LiveChat, admin users/stats, relay.
- GitHub `masterqc819/boltai-files`: APK/Gen1 releases + `latest.json` updater manifest. This site only reads the manifest; it must never overwrite it.
- Preferred publish target after approval: new public repo `masterqc819/boltai-site`, Pages from `main` root. This keeps the updater repo untouched.

## Local preview
```bash
cd ~/workspace/hypercore-site
python3 -m http.server 4173
# open http://127.0.0.1:4173/
```

## Publish after Yannick approves
1. Create public repo `masterqc819/boltai-site`.
2. Push these files to `main` root.
3. Repo Settings → Pages → Deploy from branch → `main` / root.
4. Verify `https://masterqc819.github.io/hypercore-site/`.

## Hostinger custom domain: coreclips.xyz
Confirmed active in hPanel, expires 2027-07-01, currently parking nameservers.
HELD until Yannick approves screenshots — do not change DNS yet.

When approved, in Hostinger hPanel → Domains → coreclips.xyz → DNS Zone Editor:
- Delete conflicting A records for `@` only. Do not touch MX/TXT/SPF/DKIM email records.
- Add four A records, host `@`:
  - `185.199.108.153`
  - `185.199.109.153`
  - `185.199.110.153`
  - `185.199.111.153`
- Add CNAME host `www` → `masterqc819.github.io`
- In GitHub repo Settings → Pages → Custom domain: enter the domain, Save. This creates the `CNAME` file.
- Wait for DNS check, then enable **Enforce HTTPS**.
- Set `customDomain` in `config.js` to the domain.

DNS can take minutes to 24 hours. Email keeps working because MX records are untouched.

## Security notes
- Admin panel renders only after server role `admin`; `/api/users` and `/api/admin/stats` are called with Bearer token.
- User rendering whitelists username/email/role/dates. Password/hash/token fields are never rendered.
- Cluster RPC 50052 must never be port-forwarded; LAN or authenticated relay only.
