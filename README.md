# Fathima Hasna — Personal Portfolio

A modern, responsive portfolio for **Fathima Hasna**, IT Undergraduate and Administrative Professional. The front end is plain **HTML5, CSS3 and vanilla JavaScript** (no frameworks, no build step). A small **Node.js backend** receives and emails contact-form messages.

Palette: warm white, soft beige and dark navy with a terracotta accent, set in *Fraunces* (headings) and *Manrope* (body).

---

## 1. Run the site locally

You need [Node.js](https://nodejs.org) (version 18 or newer). No `npm install` is required — the server uses zero extra packages.

1. Open a terminal in this folder (`Default Project`).
2. Run:

   ```bash
   node server.js
   ```

3. Open **<http://localhost:3000>** in your browser.

The contact form only works through this local server. If you just double-click `index.html`, the page still displays, but sending a message will show the "please email me directly" fallback.

To stop the server, press `Ctrl + C` in the terminal.

---

## 2. What's included

| Section | What it shows |
|---|---|
| **Home** | Name, role line, intro, **Explore My Work** + **Download CV** buttons, location, profile photo with a *Currently studying* note and a floating **Professional Skills** card |
| **About** | Summary, interests (Information Technology, Web Development, Graphic Design, Professional Development), goals, "At a glance" card, and **Internship roles I'm targeting** (6 roles with their relevant skills) |
| **Skills** | Administrative Skills (6 icon cards), Technical Interests & Skills (3 icon cards), Professional Skills (8 skills). No invented percentages |
| **Projects** | 3 cards describing work in development / preparation / planned. They are deliberately not presented as finished projects |
| **Experience** | Vertical timeline: Secretary — Loyal Global Travels (Dec 2023 – Present) and Account Assistant — Star Home Solution (Sep 2023 – Dec 2023) |
| **Education** | BSc Applied Information Technology (SLTC Research University), Certificate in English (ICST University Park), Certificate in Graphic Design and Web Development (Kingspan College Mawanella) |
| **Contact** | Real email, phone, location and LinkedIn, plus a validated contact form connected to the backend |
| **Footer** | "Designed & Developed by Fathima Hasna", "© 2026 All Rights Reserved.", LinkedIn / Email / Phone icons |

Interactive features: sticky header, active nav highlight, mobile hamburger menu, smooth scrolling, scroll-reveal animations, inline form validation, server-side validation, spam protection, email notification, back-to-top button.

### Internship roles listed in About

| Position | Relevant skills |
|---|---|
| Software Developer Intern | Java, Python |
| Web Developer Intern | HTML, CSS, JavaScript, PHP |
| Python Developer Intern | Python, SQLite |
| UI/UX Design Intern | Figma, UI/UX |
| IT Support Intern | Troubleshooting, computer fundamentals |
| Data Analyst Intern | Python, Pandas, Power BI |

These are shown as **roles being sought** and the skills relevant to each — they are not claims that every skill is already mastered. Edit them in `index.html` under the comment `Internship roles I am seeking`.

---

## 3. Folder structure

```text
Default Project/
├── index.html                  ← All page text and content
├── style.css                   ← Colours, layout, animations
├── script.js                   ← Menu, animations, form validation + request
├── server.js                   ← Backend: serves the site and handles the form
├── package.json                ← Project info ("npm start" runs the server)
├── .env.example                ← Template for email settings
├── .gitignore                  ← Keeps .env and saved messages out of git
├── render.yaml                 ← Optional Render Blueprint for hosting
├── README.md
├── data/
│   └── .gitkeep                ← messages.json is saved here at runtime
└── assets/
    ├── cv/
    │   └── fathima-hasna-cv.pdf      ← Your CV (downloaded by "Download CV")
    ├── icons/
    │   └── favicon.svg
    └── images/
        ├── profile.jpg
        ├── project-web.svg
        ├── project-design.svg
        └── project-forensics.svg
```

---

## 4. What to personalise

Open `index.html` in Notepad, VS Code or any text editor. Use `Ctrl + F` to find the text below.

### 4.1 Photo
Replace `assets/images/profile.jpg` with another photo, **keeping the same file name**. A portrait (4:5) works best.

### 4.2 CV (Download CV button)
`assets/cv/fathima-hasna-cv.pdf` is your current CV. To update it, replace that file with the new PDF **using the same file name**, or change the `href` in the button:

```html
<a href="assets/cv/fathima-hasna-cv.pdf" class="btn btn--ghost" download>
```

> **Privacy note:** your CV PDF contains your home address, email and phone number, and anyone who visits the site can download it. If you would prefer not to publish your address, create a version of the CV without it and replace the file.

### 4.3 Contact details
Search `index.html` and replace every occurrence if a detail changes:

| Detail | Current value | Appears in |
|---|---|---|
| Email | `hasnafathii2398@gmail.com` | Contact list (`mailto:` link) and footer icon |
| Phone | `+94 72 325 6135` / `tel:+94723256135` | Contact list and footer icon |
| LinkedIn | `https://www.linkedin.com/in/fathima-hasna-3212b3332` | Contact list and footer icon |
| Location | `Hemmathagama, Sri Lanka` | Hero, About card, Contact list |

The **GitHub** row is commented out in the Contact list. When you have a GitHub profile, uncomment that block (remove `<!--` above it and `-->` below it) and replace `your-username` with your username.

### 4.4 Internship roles
In `index.html`, search for `Internship roles I am seeking`. Each card is one `<li class="role-card">` with a title and a list of skill chips. Add, remove or reword roles there.

### 4.5 Projects
The three cards under `4. PROJECTS` currently describe upcoming work. When a project is finished:

1. Put your project image in `assets/images/` and update `src="..."` plus the `alt` text.
2. Update the badge (`In development`, `In preparation`, `Planned`), title, description and technology chips.
3. Replace the `<p class="project-status">…</p>` line with a real link, for example:
   ```html
   <a href="https://github.com/your-username/project" class="btn btn--sm btn--ghost project-link" target="_blank" rel="noopener noreferrer">
     View Project
   </a>
   ```
   and add this to `style.css`:
   ```css
   .project-link { align-self: flex-start; margin-top: 16px; }
   ```

### 4.6 Colours and fonts
All colours are CSS variables at the top of `style.css`:

```css
--cream: #FBF7F1;   --beige: #EFE6D8;   --navy: #15233B;
--accent: #9C5C3C;  --accent-light: #E4B896;
```

Change a value once and it updates everywhere. Fonts are loaded from Google Fonts in the `<head>` of `index.html` (Georgia / Segoe UI are used if you are offline).

---

## 5. The contact-form backend

`server.js` is a small Node.js server with **no dependencies**.

### What it does

- Serves `index.html`, `style.css`, `script.js` and the `assets/` folder. `server.js`, `.env`, `package.json`, `data/` and other files are never publicly downloadable.
- Handles `POST /api/contact` with JSON `{ name, email, subject, message, website }`.
- Validates every field again on the server:
  - Name: 2–80 characters
  - Email: valid format, max 254 characters
  - Subject: 3–120 characters
  - Message: 10–3,000 characters
- Uses a hidden **honeypot** field (`website`) to silently reject bots.
- Rate-limits each connection to **8 messages per 15 minutes**.
- Saves every genuine message to `data/messages.json`.
- Emails it to you through [Resend](https://resend.com) when `RESEND_API_KEY` is configured.
- Adds security headers including a Content-Security-Policy.

`GET /api/health` returns `{ "ok": true }` — handy for checking that the server is awake.

### Email setup with Resend (recommended)

Without this step the form still works, but messages are **only saved on the server** (`data/messages.json`) and you will not be notified. On free hosting the disk is temporary, so set up email before sharing the site.

1. Create a free account at <https://resend.com> using **`hasnafathii2398@gmail.com`** (the same address messages should go to).
2. In Resend, open **API Keys → Create API Key**, copy the key (it starts with `re_`).
3. Create a file named **`.env`** in this folder (copy `.env.example`) and fill in:
   ```env
   RESEND_API_KEY=re_your_key_here
   CONTACT_TO=hasnafathii2398@gmail.com
   CONTACT_FROM="Portfolio <onboarding@resend.dev>"
   PORT=3000
   ```
4. Restart `node server.js`. The terminal should say *Email delivery is ON*.
5. Submit a test message through the form. It arrives at your Gmail from *Portfolio*; pressing **Reply** answers the visitor directly.

> `onboarding@resend.dev` works without owning a domain, but Resend only delivers it to the address that owns the Resend account — keep `CONTACT_TO` the same as your Resend login. If you later verify your own domain on Resend, change `CONTACT_FROM` to something like `Portfolio <hello@yourdomain.com>`.

Never upload or share the `.env` file — it is already listed in `.gitignore`.

### Changing email providers
If you prefer another provider (Brevo, SendGrid, Mailgun), replace the `sendEmail()` function in `server.js`; everything else stays the same.

---

## 6. Hosting the site (with the backend) on Render

The site needs a host that runs Node.js, so **GitHub Pages and Netlify Drop alone are not enough** for the contact form. [Render](https://render.com) offers a free plan that runs the whole project (website + backend).

### Step 1 — Put the project on GitHub

**Option A — GitHub Desktop (easiest)**

1. Install [GitHub Desktop](https://desktop.github.com) and sign in / create a free account.
2. **File → Add local repository** → choose this `Default Project` folder.
3. Click **Publish repository**, name it `fathima-hasna-portfolio`, **untick** "Keep this code private" (Render can deploy private repos too, but public is fine since no secrets are inside), and publish.

**Option B — Command line** (create an empty repository named `fathima-hasna-portfolio` on github.com first, without a README):

```bash
git remote add origin https://github.com/YOUR-USERNAME/fathima-hasna-portfolio.git
git push -u origin main
```

The local repository is already initialised with a first commit.

### Step 2 — Create the Render web service

1. Sign up at <https://render.com> using **GitHub**.
2. Click **New + → Web Service** and connect the `fathima-hasna-portfolio` repository.
3. Fill in:
   - **Name:** `fathima-hasna-portfolio`
   - **Region:** Singapore (closest to Sri Lanka)
   - **Branch:** `main`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Instance Type:** Free
4. Open **Environment Variables** and add:
   | Key | Value |
   |---|---|
   | `CONTACT_TO` | `hasnafathii2398@gmail.com` |
   | `CONTACT_FROM` | `Portfolio <onboarding@resend.dev>` |
   | `RESEND_API_KEY` | your Resend key (`re_…`) |
5. Click **Create Web Service** and wait 1–2 minutes for the first deploy.

Render gives you a link such as:

```text
https://fathima-hasna-portfolio.onrender.com
```

Open it, scroll to Contact, and send yourself a test message. It should appear in Gmail (check Spam the first time) and in the Render **Logs** tab.

> Render's free plan sleeps after 15 minutes without visitors. The first visit afterwards can take 30–60 seconds to wake up; the site works normally after that. Submitting the form also triggers the wake-up, so the first message may take a little longer.

### Step 3 — Share it

- Add the link to your **LinkedIn → Edit profile → Contact info → Website**.
- Add it to your CV: `Portfolio: https://fathima-hasna-portfolio.onrender.com`.
- Reply to the LinkedIn message with the link.

### Updating the live site later
Edit your files, save, then in GitHub Desktop write a short summary and click **Commit to main → Push origin**. Render redeploys automatically within a couple of minutes. Hard-refresh the site with `Ctrl + F5`.

### Custom domain (optional)
You can change the name in Render (**Settings → Name**) to something like `fathima-hasna` for `https://fathima-hasna.onrender.com`. A fully custom domain (e.g. `fathimahasna.com`) is optional and requires buying a domain.

### Alternatives
- **Railway / Glitch / Fly.io** work similarly (Node hosting with environment variables).
- **Netlify / GitHub Pages** can host only the front end. The design will work, but the contact form will show the "email me directly" message instead of sending — use them only if you switch the form to a service like Formspree.

---

## 7. Troubleshooting

| Problem | Fix |
|---|---|
| `node` is not recognised | Install Node.js LTS from <https://nodejs.org> and reopen the terminal |
| Port 3000 already in use | Close the other server window, or start with another port: `set PORT=3001 && node server.js` (Windows) |
| Form says "please email me directly" | The page was opened as a file or the backend is not running. Use `node server.js` and open `http://localhost:3000` |
| "Too many messages from this connection" | Rate limit reached (8 messages / 15 min). Wait a few minutes |
| Email not arriving | Check the Render env variables (typos, spaces), confirm `CONTACT_TO` is the Resend account email, look in Spam, and read the Render **Logs** tab |
| Styles or fonts look wrong | Hard-refresh (`Ctrl + F5`); check your internet connection for Google Fonts |
| Page blank after upload | Make sure `index.html` is at the top level of the repository, not inside an extra folder |

---

## 8. Privacy notes

- **Public by design now:** email `hasnafathii2398@gmail.com`, phone `+94 72 325 6135`, LinkedIn and the downloadable CV PDF (which also contains your home address).
- **Never public:** `.env`, `data/messages.json` (visitor messages) and the backend source are blocked by `server.js` and ignored by git.
- Messages sent through the form are seen only by you (in Gmail and in `data/messages.json` on the server).
