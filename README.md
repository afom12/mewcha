# Mewcha (መውጫ) · a way out

**Biruh-Enat Women's Tech Innovation Hackathon 2026 · Track 01: Reporting GBV & Accessing Support**

Mewcha is a survivor-centred platform hidden inside a banking app. A woman experiencing violence can:
- ask for help safely, even with an abuser watching
- reach every service she needs through consent-based referrals
- get emergency money, even without a bank account
- follow a path to her own income

Caseworkers, service providers, bank branches and programme leads each have their own secure portal.

> Full-stack system running on **synthetic data only** (hackathon rule). Every person and organisation in the demo is fictional. It is a concept for Enat Bank and is not affiliated with the bank.

## See it

| | |
|---|---|
| ![Danger PIN: the phone looks normal while the caseworker gets a silent alert](docs/screenshots/01-danger-pin-silent-alert.png) | ![AI case assistant with human review](docs/screenshots/02-ai-case-assistant.png) |
| **Danger PIN:** the phone shows a normal bank app, and the caseworker gets a silent alert | **AI case assistant:** summary, warning signs, next steps, Amharic call opening |
| ![Consent-based referral](docs/screenshots/04-consent-referral.png) | ![Service provider portal](docs/screenshots/05-provider-portal.png) |
| **Consent-based referral:** a minimal summary, sent only after she agrees | **Provider portal:** One-Stop Centre sees only what she agreed to share |
| ![AI help guide](docs/screenshots/03-ai-help-guide.png) | ![Impact dashboard](docs/screenshots/07-impact.png) |
| **AI help guide:** answers only from verified sources | **Impact:** anonymous totals for decision-makers |
| ![Cash code at the branch](docs/screenshots/06-branch-cash-code.png) | ![Basic phone USSD](docs/screenshots/08-ussd.png) |
| **No bank account:** one-time cash code paid at any branch | **Basic phone:** real USSD protocol, no internet |

<p align="center"><img src="docs/screenshots/09-mobile-amharic.png" width="300" alt="Amharic on a phone"> <img src="docs/screenshots/10-safety-plan.png" width="520" alt="Safety plan"></p>

## For reviewers: a 5-minute tour

1. Run `npm run setup` and `npm run dev`. Open http://localhost:5173 and click **Start presenter view**.
2. **Survivor phone:** activate with PIN `1234`. On the PIN screen, **hold the bank logo for 3 s**. A silent alert appears on the right.
3. Enter PIN `5678`: read the safety plan, then tap **Ask** to use the AI guide, then **I need help** and send the encrypted form.
4. Sign in to the caseworker console as `hana` and unlock case files with `mewcha-demo-key`. Then on the phone, log out and enter the **danger PIN `4321`**: the phone looks normal, and a red alert appears.
5. Open the case and work it: **Generate brief**, mark the call, approve a grant, assign a safe house, and send a **referral** with her consent.
6. Switch the right panel to **Provider** (`osc`): accept, then complete. Then **Caseworker**: issue a **cash code** for Bethlehem (no bank account). Then **Branch** (`teller`): pay it out. Then **Impact** (`admin`).
7. Switch the left panel to **Basic phone** and dial `*889#` with the keyboard.

Every screen works on a phone, a tablet, a half-width window and a full desktop.

---

## Run it

Requires **Node.js 20+**.

```bash
npm run setup      # installs the web app and the server
npm run dev        # starts the API (:8787) and the web app (:5173) together
```

Open **http://localhost:5173**, then click **Start presenter view**.

| Who | Where | Login |
|---|---|---|
| Survivor, mobile app | `/phone` | phone `0900000001`, PINs below |
| Survivor, basic phone | `/ussd` | dial `*889#` |
| Caseworker | `/dashboard` | `hana`, then unlock case files with `mewcha-demo-key` |
| Service provider | `/provider` | `osc` (One-Stop Centre) or `legal` (Legal aid) |
| Bank branch | `/branch` | `teller` |
| Programme admin | `/admin` | `admin` |
| Round-up fund | `/fund` | none |

Staff password: **`Mewcha#2026`**

**PINs:**
- `1234` is the normal PIN.
- `5678` is the secret PIN.
- `4321` is the danger PIN, which is the normal PIN backwards.
- If she can't remember any PIN, she can **hold the bank logo for 3 seconds** on the PIN screen.

**Reset demo** (on the launcher or the presenter view) restores the starting data. Linked phones stay linked.

Checks:
```bash
npm run lint       # clean
npm test           # 43 API checks (with the server running)
```

---

## The survivor journey

| Step | What happens | Where in the code |
|---|---|---|
| Link phone | Activated once with her normal PIN, like any banking app. | `routes/survivor.js /link` |
| PIN | The **server** decides the mode. Normal and danger return the **identical** response. | `routes/survivor.js /login` |
| Danger PIN | The app looks normal, and a silent alert reaches the caseworker. | `ops.js raiseAlert` |
| Hold-for-help | No PIN needed. The screen shows nothing, and an alert is sent. | `LockScreen.jsx`, `/s/hold` |
| Safety plan | Shown the first time, in Amharic and English. She only remembers "PIN backwards". | `SafetyPlan.jsx` |
| Hidden pot | Visible statements say "School fees savings". The private area holds the real ledger. | `/s/pot` |
| Help form | 6 questions. Priority is scored **on the phone**, and answers are **encrypted on the phone**. | `HelpForm.jsx`, `lib/risk.js` |
| AI help guide | Answers only from approved information and the verified directory. Questions are not stored. | `ai.js guide`, `knowledge.js` |
| Quick exit | Triple-tap, shake or Esc. This also downgrades the session **on the server**. | `/s/leave-private` |
| Basic phone | Real USSD aggregator protocol (`CON`/`END`). A live short code needs no code changes. | `routes/public.js /ussd` |
| Branch | She says the code phrase. The teller opens a discreet, encrypted case. | `BranchPage.jsx` |

## The support side

- **Caseworker console:**
  - live alerts with a chime, and cases sorted by priority
  - answers decrypted **only in her browser**
  - **AI case assistant** (summary, warning signs, suggested steps, an Amharic call opening) with human review
  - safe call, emergency grant, safe house, consent-based referrals, and a path to training and independence
- **Emergency money in 3 ways:**
  - hidden savings (bank customers)
  - **cash code** (no account or ID, any branch, 72 hours, one use, stored as a hash)
  - mobile money
- **Consent-based referrals** to One-Stop Centres, legal aid, health, counselling and skills training:
  - only verified services can receive them
  - she must agree first
  - only a minimal summary is shared, so she tells her story once
  - each referral is tracked from sent to accepted to completed
- **Service provider portal:** providers see only referrals to their own service, and only what she agreed to share.
- **Admin:**
  - anonymous impact numbers (channels, priority, time to first action, referral completion, grants)
  - verified service directory with capacity
  - audit log

---

## Architecture

```
 Survivor app ─┐                                         ┌─ Caseworker console (unwraps key, decrypts)
 USSD gateway ─┤  HTTPS + httpOnly cookies               ├─ Provider portal  (consented summary only)
 Branch portal ┼─────────────► Express API ─► libSQL ────┼─ Branch portal    (cash codes)
 Fund page   ──┘               │  RBAC per route         └─ Admin            (anonymous totals)
                               ├─ Server-Sent Events (topic names only) → live updates
                               └─ AI: Gemini (if key) → offline engine fallback
```

| Layer | Choice |
|---|---|
| Web | React 19, Vite, Tailwind CSS v4, self-hosted fonts (works offline) |
| API | Node.js, Express, Zod validation, Helmet (strict CSP), rate limits |
| Database | libSQL: a local file for development and stage, Turso in production |
| Auth | Staff: bcrypt + JWT in httpOnly SameSite=strict cookies, one per role. Survivor: device token + 3 bcrypt PINs, 30-minute session, lockout after 5 failures |
| Crypto | Web Crypto: RSA-OAEP-2048 + AES-GCM-256 for case files. PBKDF2 (210k) wraps the private key |
| Live | Server-Sent Events. They carry topic names only, and each client re-fetches what its role may see |
| AI | Google Gemini with strict guardrails. A deterministic offline engine is the fallback, so the demo never breaks |

### Security model
- **End-to-end case files.** Answers are encrypted on her phone or the branch computer. The server stores ciphertext and a priority level only. The private key is stored wrapped and is unwrapped in the caseworker's browser with a passphrase.
- **Duress is invisible.** All three PINs are checked every time, so timing reveals nothing. Responses are byte-identical, and a duress session can never reach the private API (it returns 404).
- **Least privilege.** Every route requires a specific role. Providers are limited to their own referrals. The admin sees only anonymous totals.
- **No sensitive data in the wrong place.** Shelter addresses never appear in the system. Cash codes are stored as hashes. The audit log records who did what, never the case content. AI questions are not stored.

### AI guardrails (do no harm)
- The AI **never** decides priority, credibility, money, shelter or reporting. Priority is a transparent rule set, and a human makes every decision.
- The caseworker brief runs only after the caseworker has decrypted the case. It is labelled as a draft, and nothing is stored.
- The survivor guide answers **only** from approved content and the verified directory. If it doesn't know, it points her to her helper.
- To use Gemini, add `GEMINI_API_KEY` to `server/.env`. Without a key, the offline engine gives the same structure.

---

## API reference

| Role | Endpoint | Purpose |
|---|---|---|
| Public | `GET /api/health` · `GET /api/events` | Status and AI engine · live update stream (topic names only) |
| Public | `GET /api/public/org-key` | Case-file public key (for encryption on the device) |
| Public | `POST /api/ussd` | USSD gateway (`sessionId`, `serviceCode`, `phoneNumber`, `text` → `CON`/`END`) |
| Public | `GET /api/public/fund` · `POST /fund/round-up` · `POST /fund/purchase` | Community round-up fund |
| Survivor | `GET /api/s/device` · `POST /link` · `POST /login` · `POST /hold` · `POST /logout` | Device linking, 3-PIN login, hold-for-help |
| Survivor | `GET /api/s/bank` | Ordinary bank view (normal / danger / secret) |
| Survivor (secret PIN only) | `GET /private` · `POST /pot` · `POST /help` · `POST /guide` · `POST /safety-plan-seen` · `POST /leave-private` | Hidden area. Any other session gets 404 |
| Caseworker | `GET /api/cw/overview` · `GET /cases/:id` · `GET /key` · `GET /services` | Queue, case file (ciphertext), wrapped key, directory |
| Caseworker | `POST /cases/:id/contacted` · `/grant` · `/shelter` · `/pathway` · `/referrals` · `/ai-brief` · `POST /alerts/:id/ack` | Case actions |
| Provider | `GET /api/provider/referrals` · `POST /referrals/:id` | Own referrals only: accept / complete / decline |
| Teller | `GET /api/branch/org-key` · `POST /referral` · `POST /cash/check` · `POST /cash/redeem` | Discreet referral, cash-code payout |
| Admin | `GET /api/admin/impact` · `GET/PATCH /services` · `GET /audit` | Anonymous impact, directory, audit log |
| Staff | `POST /api/auth/login` · `POST /logout?role=` · `GET /me?role=` | One session cookie per role |

## Quality

- `npm run lint` passes clean (oxlint).
- `npm test` runs **43 end-to-end API checks**: PIN modes, the identical duress response, encryption-only storage, role permissions, consent, cash codes, USSD, AI guardrails and the impact page.
- **GitHub Actions** (`.github/workflows/ci.yml`) runs install, lint, build, API start and tests on every push.
- Browser-tested across the full journey at 390 px (phone), 768 px (tablet), 960 px (half desktop) and 1600 px.

---

## Deploy (one service)

1. Create a Turso database and copy its URL and token.
2. On Render (or any Node host):
   - build command: `npm run setup && npm run build`
   - start command: `npm start`
3. Set these environment variables: `NODE_ENV=production`, `JWT_SECRET`, `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `GEMINI_API_KEY` (optional), and `DEMO_MODE` (true for the showcase).
4. The server serves the built web app and the API from one HTTPS URL.

## Before any real pilot
This is production architecture running with synthetic data. Real use would also need:
- co-design with survivors and GBV service providers, including a review of all wording and the help-guide content
- agreements with Enat Bank and service providers, and regulatory review for cash codes without ID
- a professional security audit and penetration test, key management and backup, and caseworker training
- data-protection impact assessment, data retention rules, and `DEMO_MODE=false`
