# AutoScope Admin Console

The web console AutoScope staff use to run the marketplace: verify providers, review listings, handle reports, disputes and SOS tows, manage users and staff, run payouts and send announcements. It talks to the live AutoScope API (`/api/v1`); there is no sample data.

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm run dev      # http://localhost:5173, API calls go to staging through a proxy
npm run build    # production build in dist/
```

Copy `.env.example` to `.env` to change where the API is:

- `VITE_API_TARGET`: the API the dev server forwards `/api` to. Defaults to staging.
- `VITE_API_BASE_URL`: for a production build served from another domain, the API's address. That domain must also be in the backend's `CORS_ORIGINS`.

## Signing in

Only accounts with a staff role can sign in: email or phone, password, then the 6-digit code the API sends. There are two roles:

| Role | Can use |
| --- | --- |
| Super admin (`admin`) | Everything, including Money (commission, payout schedule, payouts and payout jobs), giving staff access, removing accounts and downloading the audit log |
| Support (`support`) | Inbox, Users, Orders and jobs, Announcements and the Audit log |

A Super admin gives someone access from their account page (Users → open the person → Make Support staff / Make Super admin).

## Pages

| Page | Route | What it does |
| --- | --- | --- |
| Overview | `/` | What's waiting for a decision, recent staff actions, users, listings and orders; sales charts for Super admins |
| Inbox | `/inbox` | One list of everything waiting for a person: SOS tows, disputes, verifications, new listings, reports. Pick one and decide on the right |
| Users | `/users` | Search everyone; open a person to suspend, reactivate, make staff or remove |
| Listings | `/listings` | Every listing by status, with a fraud filter; take a live listing down |
| Risk flags | `/risk` | Accounts with a pattern of trouble, worst first |
| Orders and jobs | `/orders` | Every transaction with its escrow state and commission |
| Money | `/money` | Super admin. Sales, payouts (hold, release, run the payout jobs now), commission per category, payout schedule |
| Announcements | `/announcements` | Send or schedule push, email and SMS to chosen roles and cities |
| Staff | `/staff` | Super admin. Who can sign in to the console and with which role |
| Audit log | `/audit` | Every sign-in and staff action; CSV download for Super admins |

Every admin endpoint in the API (34 of them) is used by one of these pages.

## Structure

```
src/
  api/          client.js (tokens, refresh, errors), session.js, admin.js (one function per endpoint)
  auth/         AuthContext.jsx: sign-in state, the two staff roles, page access
  components/   Layout (sidebar), ui.jsx (buttons, chips, dialogs, empty and error states), Icon
  lib/          formatting (kobo → naira), data loading, theme, inbox counts
  pages/        one file per page; inbox-cases.jsx holds the inbox's decision panels
  styles.css    the whole look, light and dark
```

The look matches the AutoScope mobile app: purple sidebar with the pin logo, one orange action per view, peach selection, Outfit. Light by default, with a dark mode switch in the sidebar. See `DESIGN.md` and `PRODUCT.md`.
