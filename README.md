# Mewcha (መውጫ) · a way out

**Biruh-Enat Women's Tech Innovation Hackathon 2026 · Track 01: Reporting GBV & Accessing Support**

Mewcha hides help inside ordinary life. On her phone it is **Qen (ቀን)**, a real, working Ethiopian calendar: today's date, holidays, fasting days, a date converter and PIN-locked private notes. Nothing in it is fake, so nothing has to be explained. Behind one code it is a complete way out. A woman experiencing violence can:
- ask for help safely, even with an abuser watching
- reach every service she needs through consent-based referrals
- receive emergency and recovery grants in a private **assistance wallet**, or as a voucher code if she has no phone
- follow a path to her own income

Caseworkers, service providers, partner service points and programme leads each have their own secure portal. Vetted **temporary emergency hosts** can offer a short, caseworker-arranged stay while a qualified provider is found.

> Full-stack system running on **synthetic data only** (hackathon rule). Every person and organisation in the demo is fictional. Payments, USSD and SMS are **simulated**; no real money moves and no telecom gateway is connected.

## See it

| | |
|---|---|
| ![Danger PIN: the phone looks normal while the caseworker gets a silent alert](docs/screenshots/01-danger-pin-silent-alert.png) | ![AI case assistant with human review](docs/screenshots/02-ai-case-assistant.png) |
| **Danger PIN:** the phone shows only her ordinary notes, and the caseworker's dashboard gets an alert | **AI case assistant:** summary, warning signs, next steps, Amharic call opening |
| ![Consent-based referral](docs/screenshots/04-consent-referral.png) | ![Service provider portal](docs/screenshots/05-provider-portal.png) |
| **Consent-based referral:** a minimal summary, sent only after she agrees | **Provider portal:** One-Stop Centre sees only what she agreed to share |
| ![AI help guide](docs/screenshots/03-ai-help-guide.png) | ![Impact dashboard](docs/screenshots/07-impact.png) |
| **AI help guide:** answers only from verified sources | **Impact:** anonymous totals for decision-makers |
| ![Voucher code at a partner service point](docs/screenshots/06-branch-cash-code.png) | ![Basic phone USSD](docs/screenshots/08-ussd.png) |
| **No phone or account:** one-time voucher code at a partner service point (simulated) | **Basic phone:** simulated USSD menu, English and Amharic |

| ![Recovery grants](docs/screenshots/11-recovery-grants.png) | |
| **Assistance wallet and recovery grants:** she asks, a caseworker approves or rejects | |

<p align="center"><img src="docs/screenshots/09-mobile-amharic.png" width="760" alt="The Qen calendar cover, her ordinary private notes, and the private support area behind the secret PIN"></p>
<p align="center"><em>What anyone sees (calendar, ordinary notes) and what only she can open.</em></p>

## For reviewers: a 5-minute tour

1. Run `npm run setup` and `npm run dev`. Open http://localhost:5173 and click **Start presenter view**.
2. **Survivor phone:** it opens as the Qen calendar. Tap **Notes**, turn on private notes with PIN `1234`. Then **hold the calendar icon (top left) for 3 s**: an alert appears on the right.
3. In Notes, enter PIN `1234` to see her ordinary notes, tap **Lock**, then enter `5678`: read the safety plan, then tap **Ask** to use the AI guide, then **I need help** and send the encrypted form. Later, tap **Request recovery support** (rent, school costs, a small business).
4. Sign in to the caseworker console as `hana` and unlock case files with `mewcha-demo-key`. Then on the phone, press Esc (quick exit), open Notes and enter the **danger PIN `4321`**: only ordinary notes appear, and a red alert appears on the console.
5. Open the case and work it: **Generate brief**, mark the call, approve an emergency grant to her assistance wallet, approve or reject her **recovery request**, assign a safe house, and send a **referral** with her consent.
6. Switch the right panel to **Provider** (`osc`): accept, then complete. Then **Caseworker**: issue a **voucher code** for Bethlehem (no app account). Then **Service point** (`teller`): redeem it. Then **Impact** (`admin`).
7. Switch the left panel to **Basic phone** and dial `*889#` with the keyboard. It is a calendar service: `1` today's date, `2` next holiday, `3` reminders. `3` → `5678` → `1` requests help; `9` on the first menu switches to Amharic.
8. Open `/volunteer` to apply as a temporary host, then **Admin → Host volunteers** to review, record verification and training, and approve. Then **Caseworker**: open a case and use **Temporary host**.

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
| Partner service point | `/branch` | `teller` |
| Programme admin | `/admin` | `admin` |
| Round-up fund | `/fund` | none |

Staff password: **`Mewcha#2026`**

**PINs:**
- `1234` is the normal PIN.
- `5678` is the secret PIN.
- `4321` is the danger PIN, which is the normal PIN backwards.
- If she can't remember any PIN, she can **hold the logo for 3 seconds** on the PIN screen.

**Reset demo** (on the launcher or the presenter view) restores the starting data. Linked phones stay linked.

Checks:
```bash
npm run lint       # clean
npm test           # 58 API checks (with the server running)
```

---

## The survivor journey

| Step | What happens | Where in the code |
|---|---|---|
| Cover app | Qen, a working Ethiopian calendar computed on the phone (offline). Installable PWA named "Qen" with a calendar icon. | `phone/cover/*`, `lib/ethiopic.js`, `public/qen-sw.js` |
| Link phone | "Turn on private notes" once, with her normal PIN. | `routes/survivor.js /link` |
| PIN | The **server** decides the mode. Normal and danger return the **identical** response. | `routes/survivor.js /login` |
| Danger PIN | Opens the same ordinary notes, and an alert appears on the caseworker dashboard. It is **not** sent to police or by SMS automatically; a trained person decides what to do. | `ops.js raiseAlert` |
| Hold-for-help | No PIN needed: hold the app icon for 3 s. The screen shows nothing, and an alert is sent. | `PhoneApp.jsx`, `/s/hold` |
| Zero-trace | Tab title and icon show only "Qen"; neutral storage keys; private screens never change the URL or history; quick exit ends the server session and clears session storage. | `PhoneApp.jsx` |
| Safety plan | Shown the first time, in Amharic and English. She only remembers "PIN backwards". | `SafetyPlan.jsx` |
| Assistance wallet | Emergency and recovery grants approved by her caseworker, visible only in the private area (simulated money). | `GET /s/private` |
| Recovery request | She asks for rent, school costs, training, transport or a small business. A human approves or rejects. | `RecoveryForm.jsx`, `/s/recovery` |
| Help form | 6 questions. Priority is scored **on the phone**, and answers are **encrypted on the phone**. | `HelpForm.jsx`, `lib/risk.js` |
| AI help guide | Answers only from approved information and the verified directory. Questions are not stored. | `ai.js guide`, `knowledge.js` |
| Quick exit | Triple-tap, shake or Esc. This also downgrades the session **on the server**. | `/s/leave-private` |
| Basic phone | A calendar service (today, next holiday, PIN-locked reminders), simulated, in the standard USSD aggregator format (`CON`/`END`), English and Amharic. | `routes/public.js /ussd` |
| Service point | She says the code phrase at a partner service point. Staff open a discreet, encrypted case. | `BranchPage.jsx` |

## The support side

- **Caseworker console:**
  - live alerts with a chime, and cases sorted by priority
  - answers decrypted **only in her browser**
  - **AI case assistant** (summary, warning signs, suggested steps, an Amharic call opening) with human review
  - safe call, emergency grant, recovery-grant decisions, safe house, consent-based referrals, and a path to training and independence
- **Grants in 3 ways (all simulated):**
  - **assistance wallet** in her private area
  - **voucher code** (no phone, account or ID; any partner service point, 72 hours, one use, stored as a hash)
  - mobile money to a number she says is safe
- **Consent-based referrals** to One-Stop Centres, legal aid, health, counselling and skills training:
  - only verified services can receive them
  - she must agree first
  - only a minimal summary is shared, so she tells her story once
  - each referral is tracked from sent to accepted to completed
- **Service provider portal:** providers see only referrals to their own service, and only what she agreed to share.
- **Temporary emergency hosts** (`/volunteer`, Admin → Host volunteers, caseworker case view). A short bridge to an established shelter or qualified organisation; Mewcha does not operate shelters.
  - status: `pending → under_review → verification_required → training_required → approved`, plus `rejected` and `suspended`; applying never approves anyone
  - verification and training are **recorded administrative steps** in this prototype; no real checks or training take place
  - no exact address is collected; there is no host login or public directory
  - a caseworker records a placement with her agreement, a suitability note, a transition plan and a review date; nothing is matched automatically
  - the case view shows the host’s name and phone only while that placement is open; admin screens never show which case a host is helping
  - "moved to provider" needs a provider's own acceptance of a referral that includes safety; a recorded safe house does not count
- **Shelter referrals:** demo shelter staff sign in at `/provider` as `acacia`, `olive` or `juniper` (same demo password) and see only their own referrals. Accepting means "willing to receive her", not that she arrived; only the caseworker records arrival ("Record arrival", or the temporary-host transition). For an existing database run `npm --prefix server run accounts:shelters` once.
- **Referrals and her case view:** only the caseworker starts a referral or placement. A referral is shared only after her consent (recorded in a safe call, or given in her private area). Providers see only referrals sent to them and move them `sent → accepted → completed` (or `declined`). Her private area shows the real status and history, lets her withdraw consent, and lets her ask for an update or help sooner. It never shows host details or internal notes.
- **Admin:**
  - anonymous impact numbers (channels, priority, time to first action, referral completion, emergency and recovery grants)
  - verified service directory with capacity
  - audit log

---

## Architecture

```
 Survivor app ─┐                                         ┌─ Caseworker console (unwraps key, decrypts)
 USSD gateway ─┤  HTTPS + httpOnly cookies               ├─ Provider portal  (consented summary only)
 Service point ┼─────────────► Express API ─► libSQL ────┼─ Service point    (voucher codes)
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
- **End-to-end case files.** Answers are encrypted on her phone or the service point computer. The server stores ciphertext and a priority level only. The private key is stored wrapped and is unwrapped in the caseworker's browser with a passphrase.
- **Duress is invisible.** All three PINs are checked every time, so timing reveals nothing. Responses are byte-identical, and a duress session can never reach the private API (it returns 404).
- **Least privilege.** Every route requires a specific role. Providers are limited to their own referrals. The admin sees only anonymous totals.
- **No sensitive data in the wrong place.** Shelter addresses never appear in the system. Voucher codes are stored as hashes. The audit log records who did what, never the case content. AI questions are not stored.

### Honest limits (what this prototype does not do)
- Money, USSD and SMS are simulated. Real payouts need a licensed payment partner.
- Alerts reach the caseworker dashboard only. Nothing is sent to police or by SMS automatically.
- A grant paid by mobile money can trigger an SMS on her phone. Default to the assistance wallet or a voucher, and pay by mobile money only to a number she says is safe.
- The demo uses fixed PINs and "danger = backwards". In a pilot she chooses her own codes with the caseworker, so a public rule can't be learned by abusers.
- One shared cover can become known. The pilot design lets each woman choose a cover that fits her life (calendar, recipes, study).
- Spyware or a shared Google account defeats any disguise. The safety plan points her to the basic phone or a service point instead.
- A disguised app is not invisible: someone who takes her phone and knows what to look for may still find it. The safety plan says so, and quick exit, auto-lock (3 min) and the danger PIN reduce the risk; they do not remove it.
- Languages today: Amharic and English. Afaan Oromoo and Tigrinya are planned with native-speaker and GBV-practitioner review; we chose not to ship unreviewed machine translation on a safety topic.
- All Amharic text needs review by native speakers and GBV practitioners before real use.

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
| Survivor | `GET/POST /api/s/notes` · `DELETE /notes/:id` | Her ordinary private notes (same for normal and danger PIN) |
| Public | `GET /api/volunteer/options` · `POST /apply` | Temporary host application |
| Admin | `GET /api/admin/volunteers` · `POST /:id/action` | Host review and approval |
| Survivor | `POST /api/s/referrals/:id` · `POST /api/s/requests` | Consent, decline, withdraw; ask for an update |
| Caseworker | `GET /api/cw/hosts` · `POST /api/cw/cases/:id/placements` · `POST …/:pid` | Temporary host placements |
| Survivor (secret PIN only) | `GET /private` · `POST /recovery` · `POST /help` · `POST /guide` · `POST /safety-plan-seen` · `POST /leave-private` | Hidden area. Any other session gets 404 |
| Caseworker | `GET /api/cw/overview` · `GET /cases/:id` · `GET /key` · `GET /services` | Queue, case file (ciphertext), wrapped key, directory |
| Caseworker | `POST /cases/:id/contacted` · `/grant` · `/recovery/:rid` · `/shelter` · `/pathway` · `/referrals` · `/ai-brief` · `POST /alerts/:id/ack` | Case actions |
| Provider | `GET /api/provider/referrals` · `POST /referrals/:id` | Own referrals only: accept / complete / decline |
| Service point | `GET /api/branch/org-key` · `POST /referral` · `POST /cash/check` · `POST /cash/redeem` | Discreet referral, voucher redemption |
| Admin | `GET /api/admin/impact` · `GET/PATCH /services` · `GET /audit` | Anonymous impact, directory, audit log |
| Staff | `POST /api/auth/login` · `POST /logout?role=` · `GET /me?role=` | One session cookie per role |

## Quality

- `npm run lint` passes clean (oxlint).
- `npm test` runs **83 end-to-end API checks** and 25 referral and placement workflow checks: PIN modes, the identical duress response, ordinary notes, encryption-only storage, role permissions, consent, wallet and recovery grants, temporary-host safeguards, voucher codes, English and Amharic USSD, AI guardrails and the impact page.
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
- agreements with a licensed payment partner, a USSD aggregator and service providers, and regulatory review for vouchers without ID
- written agreements before naming any organisation as a partner. Organisations we plan to approach: AWSAD (shelters, skills), EWLA (legal aid), UN Women and UNFPA (programme standards), the Ministry of Labour and Skills, and Women and Social Affairs bureaus. **None has agreed yet.**
- the host application on a separate domain from the survivor app, with partner-run ID and reference checks
- a professional security audit and penetration test, key management and backup, and caseworker training
- data-protection impact assessment, data retention rules, and `DEMO_MODE=false`
