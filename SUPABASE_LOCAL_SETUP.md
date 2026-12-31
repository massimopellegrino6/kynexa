# KineXa — Guida Setup Locale Supabase (`supabase_local`)

Questa guida descrive come eseguire il primo vertical slice persistente su **Supabase/PostgreSQL locale** mantenendo intatta la **Demo Mode** (`localStorage`) come fallback e default.

> Nessun progetto Supabase cloud viene creato o contattato. In modalità `supabase_local` l’applicazione accetta esclusivamente URL loopback (`http://127.0.0.1:54321` o `http://localhost:54321`).

---

## 1. Prerequisiti locali

- Node.js >= 20 e `npm install` già eseguito
- Docker Desktop (o daemon Docker compatibile) attivo
- Supabase CLI installata (`supabase --version`)

---

## 2. Avvio stack locale e reset migrazioni

Dalla root del repository:

```bash
supabase start
supabase db reset
```

`supabase db reset` applica tutte le migrazioni da `supabase/migrations/` (inclusa `20270101000600_personalization_and_adoptions.sql`) senza inserire alcun dato demo nelle migrazioni SQL.

Al termine di `supabase start`, recupera le chiavi locali con:

```bash
supabase status
```

Annota:
- `API URL` (`http://127.0.0.1:54321`)
- `anon key` (oppure publishable key locale)
- `service_role key` (**solo** per lo script Node di bootstrap, mai con prefisso `VITE_`)

---

## 3. Configurazione `.env.local`

Copia `.env.local.example` in `.env.local` (non tracciato da Git):

```bash
cp .env.local.example .env.local
```

Compila `.env.local`:

```env
VITE_DATA_SOURCE=supabase_local
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<anon-key-da-supabase-status>
VITE_LOCAL_DEMO_AUTH_PASSWORD=<password-dev-locale-almeno-8-caratteri>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key-da-supabase-status>
```

---

## 4. Bootstrap idempotente degli account e dati dimostrativi locali

Esegui:

```bash
npm run bootstrap:supabase-local
```

Lo script `scripts/bootstrap-local-supabase.mjs`:
- verifica che `SUPABASE_URL` sia strettamente locale (`127.0.0.1` / `localhost`);
- crea o aggiorna gli 8 utenti locali in `auth.users` con `email_confirm: true` e li collega a `public.accounts` tramite `auth_user_id`;
- popola in modo idempotente organizzazioni (`Rifugio delle Colline`, `Associazione Casa dell'Olmo`), membership, cani in adozione, appelli, questionari versionati pubblicati, candidature, timeline, note riservate, affidi, follower, aggiornamenti storia e profilo KineXa Life (`Anakin`).

Puoi rieseguire il comando più volte senza duplicazioni.

---

## 5. Verifica test database (pgTAP) e test integrazione locale

1. Suite pgTAP PostgreSQL (RLS, trigger, isolamento tenant, disclosure note private, RPC):
   ```bash
   supabase test db
   ```
2. Test integrazione client DAL contro Supabase locale reale:
   ```bash
   npm run test:supabase-local
   ```
3. Suite test unitari/architetturali offline:
   ```bash
   npm test
   ```

---

## 6. Avvio applicazione web

```bash
npm run dev
```

Apri `http://localhost:3000`:
- Con `VITE_DATA_SOURCE=supabase_local`, i flussi di login demo (`DemoModeMenu`), preferenze "Per te", candidature Adozioni (senza account e in workspace ente), note riservate, chiarimenti, preaffido, proposta/affido, attivazione profilo Life (`Lupo`) e segui storia leggono e scrivono direttamente su PostgreSQL locale tramite Supabase Auth + RLS + RPC.
- Se Supabase locale non è avviato o la configurazione è incompleta, l’app mostra un errore esplicito con i pulsanti **Riprova Supabase locale** e **Passa a Demo Mode locale**.

---

## 7. Tornare alla Demo Mode pura (`localStorage`)

Puoi tornare alla Demo Mode offline in qualsiasi momento:
- rimuovendo o rinominando `.env.local`, oppure
- impostando `VITE_DATA_SOURCE=local_demo`, oppure
- cliccando **Passa a Demo Mode locale** dal banner di stato se Supabase locale non è attivo.
