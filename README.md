# Kartik Agrawal — Portfolio

Kartik Agrawal's portfolio is a static HTML, CSS, and JavaScript website with no build step. It showcases his background, coding skills, GitHub and LeetCode stats, projects, experience timeline, and a contact form.

**Live site:** https://kartikagrawal20.vercel.app

## File Layout

- `index.html` — Main portfolio page (Hero, About, Goal, Skills, GitHub & stats, Projects carousel, Contact form)
- `experience.html` — Experience timeline page
- `style.css` — All styles and responsive layouts
- `data.js` — All editable content (profile details, stats, skills, projects, and experience entries)
- `assets/` — Images used by the site (including `assets/projects/` for project screenshots)

## Editing Content

All site content is stored in `data.js` inside the `DATA` object. Update the values directly (such as `skills`, `githubStats`, `githubManual`, `linkedinFollowers`, `leetcode`, `projects`, and `experience`) and save the file. Empty values are hidden automatically where applicable.

## Contact Form Setup

1. Go to [web3forms.com](https://web3forms.com) and request a free access key linked to your email address.
2. Paste your access key into the `web3formsKey` line in `data.js`.

When `web3formsKey` is left empty, submitting the form falls back to opening the visitor's email client via `mailto:`.

## Deployment

Connect this GitHub repository to Vercel and choose the framework preset **"Other"** (no build command required). Every push to the `main` branch automatically redeploys the site.

## Projects

- **Samajh** — [Live demo](https://samajh-frontend-nqre.vercel.app/)
- **Hubverse** — [Live demo](https://hubverse-market.vercel.app/)
- **SpendLeaf** — [Source code](https://github.com/kartikagrawal2200/spendleaf)
- **EcoLearn** — [Live demo](https://ecolearn-sandy.vercel.app/) | [Source code](https://github.com/kartikagrawal2200/Environment-CHE-110-project)
