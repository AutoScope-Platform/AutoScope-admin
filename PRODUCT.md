# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A small in-house AutoScope team (founders, operations and support) who keep the marketplace safe and the money moving. They work mostly on laptops, and sometimes open the console on a phone for a quick check, such as a live SOS request or a dispute.

## Product Purpose

The AutoScope admin console is where staff run the platform behind the AutoScope mobile app (a Nigerian marketplace for cars, parts, mechanics, towing and insurance). Staff verify providers (KYC), review listings, handle reports and disputes, manage users and staff, watch orders and live towing emergencies, set commission and payouts, send announcements, and check the audit log. Success means queues stay short, no money moves wrongly, and every action is traceable.

## Operating Context

- Built from the AutoScope FSD, section 3.13 (Administration) and the admin parts of other modules.
- Every screen reads and writes the live AutoScope API (`/api/v1/admin/...`); there is no sample data.
- Staff sign in with the same accounts system as the app: email and password, then a one-time code. Staff always need the code.
- Two staff roles exist on the backend: **Super admin** (everything, including money controls, staff management and audit export) and **Support** (moderation, KYC, disputes, announcements, no money controls).
- Money is Naira, stored in kobo (minor units); commission is stored in basis points.

## Capabilities and Constraints

- React 19 + Vite + React Router; no UI framework. Hand-built charts and icons.
- The backend is the source of truth for permissions; the console only hides what a role can't use.
- Open business decisions (FSD 10.2): commission rate per category, which payments use escrow. These are configurable in the console, not hard-coded.

## Brand Commitments

- Binding (from the user): the console must look like one product with the AutoScope mobile app: the same brand colours (purple, one orange action, peach selections) and the Outfit font. Light mode by default, with a light/dark switch.
- Binding: it must look like a real, hand-made operations tool, not a generic AI-generated dashboard.
- Voice: plain, calm English for non-technical staff. No jargon where a plain word works.

## Evidence on Hand

- Live data on the staging server. No real customer volumes yet; do not invent numbers, trends or testimonials.

## Product Principles

1. Real data or nothing: show an honest empty or error state rather than a made-up number.
2. Money actions are deliberate: confirm what will move, to whom, and say whether it can be undone.
3. Queues first: what needs a person's attention today is always the first thing on screen.
4. Every action leaves a trace: say what will be recorded in the audit log.

## Accessibility & Inclusion

Readable at a glance on a laptop in daylight; keyboard usable; WCAG AA contrast in both themes.
