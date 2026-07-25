# DevLumiq Suite — Credits

DevLumiq Suite (Landing, ATS, and HRMS) is built on the following open-source libraries.
All licenses are respected and acknowledged below.

See also [ats/CREDITS.md](./ats/CREDITS.md) for the full ATS dependency list.

---

## Core stack

| Package | License |
|---------|---------|
| [Next.js](https://nextjs.org) | MIT |
| [React](https://react.dev) | MIT |
| [TypeScript](https://www.typescriptlang.org) | Apache-2.0 |
| [Prisma](https://www.prisma.io) | Apache-2.0 |
| [Tailwind CSS](https://tailwindcss.com) | MIT |

---

## UI & UX

| Package | License |
|---------|---------|
| [Framer Motion](https://www.framer.com/motion/) | MIT |
| [Lucide Icons](https://lucide.dev) | ISC |
| [TanStack Table](https://tanstack.com/table) | MIT |
| [FullCalendar](https://fullcalendar.io) | MIT |
| [dnd-kit](https://dndkit.com) | MIT |
| [Tiptap](https://tiptap.dev) | MIT |

---

## Data & export

| Package | License |
|---------|---------|
| [Chart.js](https://www.chartjs.org) | MIT |
| [jsPDF](https://github.com/parallax/jsPDF) | MIT |
| [SheetJS (xlsx)](https://sheetjs.com) | Apache-2.0 (CDN build — see note below) |

---

## Auth & security

| Package | License |
|---------|---------|
| [bcryptjs](https://github.com/dcodeIO/bcrypt.js) | MIT |
| [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) | MIT |
| [jose](https://github.com/panva/jose) | MIT |
| [@node-saml/node-saml](https://github.com/node-saml/node-saml) | MIT |
| [isomorphic-dompurify](https://github.com/kkomelin/isomorphic-dompurify) | MIT |

---

## Email & payments

| Package | License |
|---------|---------|
| [Nodemailer](https://nodemailer.com) | MIT |
| [Stripe Node SDK](https://stripe.com/docs/api) | MIT |

---

## Spreadsheets (HRMS)

SheetJS Community Edition is installed from the **official CDN tarball** (`cdn.sheetjs.com`, Apache-2.0), not the outdated public npm `xlsx@0.18.5` package. See `hrms/package.json`.

---

Copyright (c) 2026 Devanshu Saini. See [LICENSE](./LICENSE) for terms.
