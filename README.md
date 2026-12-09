# رِيادة — Arabic entrepreneurship course (offline PWA)

**🌐 التطبيق مباشرة: https://aymenstudios.github.io/riyada/**

For trainees at **vocational training centres and institutes**, made for **CDE Djelfa**.
Design and development: **Aymen Abdelouahab** · Instagram: [@aymen_carbonaro](https://www.instagram.com/aymen_carbonaro/)

An interactive course in Arabic, in the style of Duolingo and Brilliant, built from `guide.pdf`.
No login and no server-side code: progress is saved in `localStorage` on the phone.

## Content
4 units, 24 lessons, 155 steps, plus a test at the end of each unit:
1. **Entrepreneurship basics**: motivation, SMART goals, competencies, time management, idea sources, the 5 questions (5W), creativity, evaluating opportunities, **SWOT**, **BMC**
2. **Strategic planning**: marketing 5P, product life cycle, costs, pricing, capital, **break-even point**
3. **Operations and resources**: hiring, managing employees, decent work and social security
4. **Company setup**: legal forms, the tax system, NESDA exemptions, setup steps, the NESDA evaluation grid

Step types: explanation, flip cards, multiple choice, true/false, sorting, ordering, matching, and 10 interactive tools
(break-even calculator with a chart, price calculator, SWOT, BMC, SMART, product life cycle, tax regime, exemptions, legal-form picker, NESDA grid).

Font: **IBM Plex Sans Arabic**, bundled in `fonts/` so it works offline (SIL Open Font License).

Also included: a 2-step welcome (name + daily goal), a home card with a "continue" button and a daily-goal ring, a completion certificate (PDF download, share, print), a **guide.pdf download** (kept for offline use after the first download), an install banner (Android) and install guide (iPhone), vibration feedback with its own setting, adjustable text size, points (XP), a daily streak, stars, a review of past mistakes, a glossary, sounds, vibration, dark mode, and install as an app.

## Run locally
```
python -m http.server 8765
```
Then open http://localhost:8765

## Publishing
These are static files only. Upload the whole folder to any HTTPS host (GitHub Pages, Netlify, Cloudflare Pages).
Open the link on your phone once, and from then on the app works offline and can be installed from the browser menu.

## After editing content
- Content is in `js/course.js`, and the interactive tools are in `js/widgets.js`.
- **Change `VERSION` in `sw.js`** (for example `riyada-v2`) so that users get the update.
