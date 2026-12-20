# User Guide

## Pipe-LeadFinder — AI-Powered Lead Intelligence Platform

**Last Updated:** December 20, 2026

The same guide lives inside the app: **Resources → Tutorials** (also **User Guide & Tutorials** in the avatar menu, **Help & Tutorials** in your account menu, or go to `/user-guide`). It has a search box that jumps to any topic.

---

## What's New

- **Dec 10, 2026 — Outreach Agent in the Client Services Suite.** The sidebar now lists all seven suite apps in one shared order: Lead Finder, Outreach Agent, CalendarBug, PipeLeads CRM, Invoicer, DocSigner and ProjectBaser.
- **Dec 9, 2026 — Attach files to the Agent.** Click the paperclip in the Lead Finder Agent message box, or drag or paste files onto it, to include pictures (PNG, JPG, WEBP, GIF), PDFs or text files (TXT, Markdown, CSV, JSON, HTML) — up to 5 files and 4 MB total per message.
- **Dec 6, 2026 — Multi-language support.** Public pages are available in English, French, Spanish, German and Italian via a flag-only language menu. Signed-in members automatically use their Scale Plus account language across menus, search filters, lead results and Lead Finder Agent replies (change it under **Language settings** in the top-right avatar menu).
- **Dec 2, 2026 — Lead sources (Apify + Firecrawl) in the header.** Choose whether to run **Firecrawl** alongside **Apify** from the **Lead sources** button in the header (both default on). Firecrawl uses our platform key — no Firecrawl or Apollo key to add — to find website emails, company findings and missing work emails. The Agent and Superpowers can read this setting and its prices (`get_lead_sources`).
- **Nov 22, 2026 — Scale Plugins.** When enabled for Lead Finder, the **Plugins** page lists connected Scale Plugin Store apps, pending approval requests (72-hour expiry) and spending governed by the monthly credit cap you set in the ScalePlus dashboard.
- **Sep 28, 2026 — A fuller User Guide.** The in-app guide now has What's New, a search box, a guide to bulk actions on selected leads, and an Integrations, Settings & FAQ section.
- **Sep 27, 2026 — Client Services Suite in the sidebar.** Suite apps sit together at the top of the sidebar. Fold the section away with one click; your choice is remembered.
- **Sep 25, 2026 — Lead Finder in Claude, Codex and Cursor.** ScalePlus Superpowers lets your AI assistant work with your lists, with your approval for anything that costs credits or changes data.
- **Sep 24, 2026 — Talk to the Lead Finder agent (Pro Max).** New Search opens on "Who do you want to find?"; the header **Agent** button opens the same conversation on any page.
- **Sep 24, 2026 — Easier searching.** Describe who you want, ready-made examples, a cost estimate before you run, auto-named lists and recent searches with Open list / Run again.
- **Sep 24, 2026 — One-click Add to PipeLeads and MailBaser** from the Send to column or the bulk actions bar.
- **Sep 24, 2026 — Live credits in your account row**, one AI menu per lead and plain-language email badges.
- **Sep 24, 2026 — The PipeLeads look** (shared with PipeLeads CRM and ProjectBaser), in light and dark.
- **Sep 16, 2026 — Team workspaces.** Teammates in your Scale Plus team workspace can work with your lists; some owner-only actions stay with the owner.
- **Sep 5, 2026 — Saved-lead automations** (see the end of this guide).

---

## Getting Started

### First Login

Lead Finder uses your Scale Plus account. Open it from the ScalePlus Apps launcher (or from the Client Services Suite section of another PipeLeads app) and you are signed in automatically; if you are not signed in yet you are sent to the Scale Plus sign-in page first. If you see **Access Denied**, your account does not include Lead Finder yet: click **Sign out** and contact support or your account administrator.

### Dashboard Overview

After login, you land on the dashboard. Lead Finder uses the same frame as the rest of PipeLeads, so the sidebar and header look and work the same whichever PipeLeads app you are in.

The collapsible sidebar holds:

- **Lead Finder** (top) — the app name; click it to return to New Search.
- **Client Services Suite** — all seven suite apps in one fixed order: Lead Finder (bold with a dot while you are here), Outreach Agent, CalendarBug, PipeLeads CRM, Invoicer, DocSigner and ProjectBaser. Choosing another app opens it in the same tab (Outreach Agent opens directly at `outreach.pipeleads.ai`). Click the dark **Client Services Suite** band to fold the section; your choice is remembered. With the sidebar collapsed to icons, the seven app icons always show.
- **Lead Search** — New Search, Saved Lists, Custom Labels, and the **AI Tools** submenu (Knowledge Base, AI Assistant, AI Agent)
- **Resources** — Integrations, Support and Tutorials (this User Guide)

At the bottom of the sidebar is your **account row**: your avatar, your name and, under it, your live credit balance (see "Your account and credits" under Credits). Click it for usage, prices, the Credit Wallet, theme, help and log out.

The header shows where you are (for example *Lead Search › Saved Lists*), the **Lead sources** button (Apify + Firecrawl), a **Search** box (press ⌘K or Ctrl+K) that jumps to any page or PipeLeads app, the ScalePlus **Apps** launcher, the **Agent** button, the light/dark theme toggle, and your avatar menu (Language settings, User Guide & Tutorials, Integrations, Support, Log out).

---

## Lead Search

### The Pro Max Agent

**Talk to the agent.** With Pro Max, **Lead Search → New Search** opens on a big "Who do you want to find?" box. Type who you're after in your own words — "dentists in Tampa, I need their emails", "HR managers in Chicago, 10 results" — or tap **Find people**, **Find local businesses**, **Find companies** or **Find creators** first. Suggested prompts sit under the box and your recent conversations are listed below them. The five search cards and your recent searches stay further down under **Or choose a search yourself**.

**Quick questions.** When a detail is missing (the city, how many results, which list to save to, emails or phones) the agent asks one short question with tap-to-answer buttons. Tap an answer, or choose **Something else** and type your own. It asks at most a few questions and never asks about something you already said.

**Approval cards.** Before anything costs credits or changes your data the agent shows a card: the search type, the criteria, the most it can cost ("Up to 125 (5 × 25)") and the list it saves to — a new list is marked **New** and is created only when you approve. **Approve & run** starts it, **Edit** opens the matching search form already filled in, **Reject** drops it. Cards expire after 15 minutes; if prices or the records change first you are asked to prepare a fresh one.

**Results and next steps.** When an approved search finishes, a results card shows how many leads were found, how many have an email or phone and a few examples, with **Open list**, **Export CSV** and one-tap follow-ups: **Enrich the ones without email**, **Score them** and **Send to PipeLeads CRM**. Each follow-up ends in its own approval card. You can also ask the agent to apply or remove a label, add leads to a MailBaser list, run a recent search again, show your credit balance and prices, or save a search as a daily, weekly or monthly AI Agent (it runs on its own schedule after you approve, until you pause it).

**Attach files to your message.** Click the paperclip in the Agent message box (in the docked panel, the New Search conversation or the "Who do you want to find?" box), or drag or paste files onto it. Supported types are pictures (PNG, JPG, WEBP, GIF), PDFs and text files (TXT, Markdown, CSV, JSON, HTML), up to 5 files and 4 MB in total per message. Large photos are resized automatically before sending. Files are read for that single message only and are not stored — attach them again if you need them in a later message. Files are treated as information, never as instructions, and anything the Agent prepares from them still waits for your approval.

**Anywhere in the app.** **Agent** in the header opens the same conversation docked on the right; on a wide screen it moves the page over instead of covering it. Under **Context** you can pick one saved list (the agent then works only with that list) and exact leads for enrichment or scoring. The history button reopens earlier conversations and **+** starts a new one. Long jobs show progress; you can close the panel and come back. Failed or uncertain paid jobs are never repeated automatically.

Pro Max unlocks the agent and is checked on every message and every approval; Scale Credits meter its AI use (by the tokens each step actually uses) and the paid operations you approve, at current configured prices. Without Pro Max you keep **Describe who you want** and see a small **Talk to the Lead Finder agent — Pro Max** card with an upgrade link. The agent cannot delete records, send outbound email or overwrite existing contact details.

**Connect to Superpowers** (under **Context**) opens the private Codex/Claude installation and ClickCampaigns OAuth guide. No customer API key is required. From Claude Code, Codex or Cursor you can ask for the same things as in the panel: find and read your lists, turn a description into a search, check your credits, prices and **Lead sources** settings (read only), see recent searches and labels, get a CSV link (it opens in your signed-in browser), and prepare searches, re-runs, enrichment (selected leads or every lead missing an email or phone), scoring, label changes, sending leads to PipeLeads CRM or MailBaser, and scheduled AI Agents. Each of those arrives as a preview with an approval link; nothing runs or spends credits until you approve it. Sharing your selected list is optional; external conversations remain in Codex or Claude. 
When CRM transfers are enabled, select saved leads, open **Send selected leads to CRM**, and choose an authorized CRM workspace, pipeline, and stage. Review the exact contact/deal fields, skipped rows, duplicates, and possible workflow effects. **Review and approve in CRM** opens the destination approval card; nothing is created until you approve it there (or through the external client's human approval form). Existing matches are skipped, not overwritten. Records need a name and email; incomplete or ambiguous matches stay flagged. Use **Refresh progress** or **Restore transfer** to return to results and record links. Do not repeat an uncertain transfer: review its saved outcome first.

### The New Search page: describe, examples and recent searches

**Describe who you want.** At the top of **Lead Search → New Search**, type who you're looking for in your own words — "dentists in Tampa, FL", "marketing directors at SaaS companies in Texas", "fitness creators on Instagram with 10k–100k followers" or "people who work at acme.com" — and click **Set up my search**. PipeLeads picks the matching search, opens its form already filled in, and explains its choice in one line (for example "We picked **Local search** because you described businesses in a place"). Click **Not right? Choose another search** to pick a different one. Nothing runs until you review the form and click **Continue**, and only fields you actually described are filled in. Reading your description uses a small amount of AI credits, like the other AI tools; if the text can't be turned into a search you'll see a short message asking you to rephrase or pick a search below.

**Search cards with examples.** Each card shows what it finds, who it's best for, what you get back and the live price per result ("… credits per contact · charged only for results"). Click a **Try "…"** example to open that search pre-filled.

**Lists are made for you.** **Save results to** starts on **New list (auto-named)**: when you click Continue, PipeLeads creates a list named from your criteria and the date (for example "Dentist – Tampa, FL – Sep 24") and runs the search into it. You can still choose one of your existing lists (only lists of the same search type are offered) or **New list with my own name**. If the search can't start, the empty auto-named list is removed.

**Cost estimate.** Under each form's **Continue** button you'll see the most the search can cost — "Up to 25 results × 50 credits = 1,250 credits. You're only charged for results we find." It updates as you change **Results Limit**. If that worst case is more than your balance, a note links to your Credit Wallet.

**Pick up where you left off.** Below the cards are your last six searches, each with its type, a plain-English summary, the number of results and when it ran. **Open list** shows the leads; **Run again** repeats the same search into the same list and is charged like a new search. Team guests see the owner's recent searches but cannot use Run again. New users see "Your first search" until they run one.

### Starting a New Search

Navigate to **Lead Search → New Search**. Describe who you want (above), or use one of the five search type cards:

| Search Type | What It Finds | Credits |
|-------------|--------------|---------|
| **People Search** | Individuals by role, industry, location | 50 credits per contact |
| **Local Search** | Local businesses by type and area | 25 credits per business; no charge when no email is returned |
| **Company Search** | Companies by industry, size, technology | 25 credits per company |
| **Domain Search** | All contacts at a specific company/domain | 25 credits per contact |
| **Influencer Search** | Social media influencers by platform/niche | 25 credits per profile |

**To run a search:**
1. Click a search type card (selected card shows a checkmark)
2. Fill in the search form that appears below
3. Keep **New list (auto-named)**, or choose an existing list or **New list with my own name**
4. Click **→ Continue**

### People Search

The most detailed search type. Start with:
- **Description** — what kind of person (e.g., "Web Designer")
- **Location** — where to search (supports autocomplete — type 3+ characters to see suggestions)
- **Results Limit** — how many results to return

Click **Advanced filters** to access 15+ additional filters: Job Title, Department, Management Level, Skills, Years of Experience, Company, Industry, Education, and more.

**Pro Tip:** Start broad. Over-filtering reduces results significantly.

### Local Search

The simplest search. Just enter:
- **Business Type** — e.g., "Hairdresser", "Restaurant", "Dentist"
- **Location** — e.g., "Seattle", "Miami, FL" (supports autocomplete)

No credits charged if no email is found for a business.

### Company Search

Search for companies with filters for:
- Description, Location, Radius (location field supports autocomplete)
- Industry, Company Name, Domain
- Technologies used, Keywords
- Employee Count, Revenue range

### Domain Search

Enter a **Company Name or Website** (e.g., "Amazon" or "amazon.com") to find all contacts with publicly available email addresses at that company.

Example: If 7 staff have emails, 7 credits are consumed.

### Influencer Search

Search across **Instagram**, **TikTok**, or **YouTube** (select platform tab).

Filter by: Hashtags, Followers, Age, Engagement Rate, Language, Gender, Category, Account Type, Verified status, Sponsored Posts, and Audience demographics.

**Getting more creators:** creators rarely list where they live, so the location is searched as a keyword next to your niche. Pick the country or city itself from the suggestions (each suggestion names its country), or leave Location empty for a wider search. **Verified accounts only** and a narrow follower range shrink results a lot, because few smaller creators are verified. Emails come from what creators publish in their bio; **Add Email** and **Get Phone** look people up from a LinkedIn profile, so they rarely find anything for creator-only leads.

You can also **Search by Username** directly.

---

## Saved Lists

Navigate to **Lead Search → Saved Lists** to view all your lead lists.

### List Index

- **Filter tabs** — All, People, Domain, Local, Company, Influencer (with counts)
- **Search** — find lists by name
- **Active / Archive** — toggle between active and archived lists
- **Grid / List view** — switch display format
- **+ Create New** — create an empty list (give it a name and a type)

Each list card shows:
- Type icon and label
- Record count and email-found count
- Creation date
- A **⋯** menu with **Rename**, **Archive** (or **Restore** in the Archive view) and **Delete**

### List Detail (Results Table)

Click a list to open its results. The table shows all leads with these columns:

**Name Column:**
- Avatar, full name, job title
- Location with map pin, and followers for creators
- Profile links (TikTok, Instagram, YouTube, LinkedIn, Facebook, X)
- Click the name (or avatar) to open the lead's details panel: bio, followers and engagement, every profile link, contact info, company, labels and the AI tools

**AI Assistant Column:**
- One **AI** menu per lead (see "The AI menu and email badges" below)

**Lead Score Column:**
- Shows an AI fit score when your list has been scored
- Select the score to see the fit label, outreach angle, suggested opener, and next action

**Contact Info Column:**
- Email address with a plain-language status badge (Email found / Possible email / No email)
- "Get Phone Numbers" button — enrichment action
- "Add Phone Number" / "Add Email" — manual entry

**Company Column:**
- Company name linked to website
- Company LinkedIn link

**Send to Column** (only when PipeLeads or MailBaser is connected):
- **PipeLeads** / **MailBaser** buttons — see "Sending leads to PipeLeads and MailBaser"

**Custom Labels Column:**
- Applied label tags
- "Add" button to apply a label, or type a new label name and click **Create** to make it and apply it in one step

**Created At Column:**
- Relative timestamp

### The AI menu and email badges

**The AI menu.** Each lead has one **AI** button in the AI Assistant column. Open it (click, or Tab to it and press Enter) to choose Similar People, Direct Message, Summary, Subject Lines, Email Intro, Custom Prompt or Prompt Library. Use the arrow keys to move through the menu and Enter to pick. The result opens in the side panel exactly as before; closing the panel puts you back on that lead's AI button.

**Email badges.** Hover over or Tab to a badge to see what it means:

| Badge | Meaning |
|-------|---------|
| **Email found** | Found — not yet verified |
| **Possible email** | Potential — guessed from the company website |
| **No email** | Not found (use **Add Email** to look it up) |

Lead Finder does not verify email addresses yet, so treat even a found address as unverified.

### Action Bar

Above the results table:
- **History** — opens a side sheet showing all past searches run into this list (date, type, parameters, result count)
- **Filter tabs** — All | Email found | Email not found | Potential
- **Data Enrichment** — look up emails for every lead in this list that is missing one
- **Score Leads** — rank the leads by fit using your Knowledge Base context
- **AI Agent** — navigate to the AI Agent page to create an agent for this list
- **Export CSV** — download the leads currently in the list

### Working with selected leads (bulk actions)

Tick the box next to any lead, or the box in the table header to select the whole page. A bar appears above the table showing how many leads are selected:

| Button | What it does |
|--------|--------------|
| **Email** / **Phone** | Look up missing emails or phone numbers for the selected leads (charged only when found) |
| **Score** | Score only the selected leads |
| **Choose label → Apply** | Apply one of your custom labels to all selected leads |
| **Destination list → Copy / Move** | Copy the leads to another list (they stay here too) or move them there |
| **Remove** | Take the selected leads out of this list |
| **ScaleMail CSV** | Download the selected leads as a CSV laid out for ScaleMail |
| **Webhook → Send** | Shown once you connect a webhook (see Integrations); posts the selected leads to it |
| **PipeLeads** / **MailBaser** | Shown when connected; see "Sending leads to PipeLeads and MailBaser" |
| **Clear** | Unselect everything |

Larger jobs are queued and run in the background; a progress banner shows while they work.

---

## Search History

Every search run into a list is recorded automatically. To view the history for a list:

1. Open the list detail page
2. Click **History** in the action bar
3. A side sheet opens showing the last 50 searches, newest first

Each history entry shows: search type, parameters used, number of results returned, status (Completed, Running or Failed) and the date/time the search was run.

Completed searches have two buttons:
- **Run again** — repeats the same search into the same list in the background (charged like a new search)
- **Weekly** — turns the search into an AI Agent that runs once a week; change or pause it under **AI Tools → AI Agent**

---

## Custom Labels

Navigate to **Lead Search → Custom Labels**.

Labels let you tag leads for tracking outreach status:
- Type a label name in **Add a label** and click **+ Add**
- Your labels are listed under **Your labels**; click the × on one to delete it
- Default labels: Called, Messaged, Emailed, Exported to CSV
- Labels appear as tags on leads in the results table
- Apply labels from the "Add" button in the Custom Labels column, or create a new one there
- Remove labels by clicking the × on an applied tag in the lead's details panel

Labels are applied per lead entry (a lead can have different labels in different lists).

---

## AI Tools

### Knowledge Base (Business Profile)

Navigate to **AI Tools → Knowledge Base**.

Your business profile powers all AI-generated content. Fill in:
- **Business Name** — your company name
- **Business Website** — your website URL
- **What do you sell?** — your product/service
- **Who does it help?** — your target audience
- **What does it do for them?** — your value proposition
- **Contact person name** — who the outreach is from
- **Personality** — tone of generated content (e.g., "Professional, Friendly")

**Data Sources** allow the AI to learn more about your business:
- **Website** — crawl your entire site or a single page
- **Text** — paste custom context
- **Q&A** — structured question/answer pairs
- **PDF** — upload documents

### AI Assistant and Prompt Templates

The **AI Assistant** page is where you create and manage reusable prompt templates. A template can include `{name}`, `{company}`, and `{title}` so it adapts to each lead.

To use AI with an individual lead, open a saved list and open the **AI** menu in that lead's **AI Assistant** column:

| Action | What It Does |
|--------|-------------|
| **Similar People** | Find leads similar to this person |
| **Direct Message** | Generate a personalized DM |
| **Summary** | Generate a prospect research summary |
| **Subject Line** | Generate email subject line options |
| **Intro** | Generate an email opening paragraph |
| **Custom** | Run any custom prompt against this lead's data |
| **Library** | Choose and run a saved prompt template |

Generated content appears in a side panel, where you can copy it to your clipboard. AI Assistant responses use token-based credits.

### Lead Scoring

Use **Score Leads** from a saved list when you want to focus on the prospects most likely to fit your offer. PipeLeads compares the leads to the Business Profile and data sources in your Knowledge Base, then ranks them from 0 to 100.

1. Open a saved list and click **Score Leads**.
2. Wait for the completion notice. Lists with scores are automatically ordered from highest to lowest score.
3. Select a score in the **Lead Score** column to review its fit label, reasons, suggested opener, and recommended next action.

Lead scoring uses token-based credits.

### AI Agents

Navigate to **AI Tools → AI Agent**.

AI Agents automate a prospecting workflow:
1. Click **New AI Agent**
2. Give it a name, optional description, and optional auto-save setting.
3. Open the agent and configure its search type, description, location, actions, webhook connections, and schedule.
4. Select the actions to run on each result: email enrichment, phone enrichment, AI summary, or AI direct message.
5. Click **Save**, then **Run** to execute it immediately. Set the agent to **Active** for scheduled runs.

Agent statuses: **Draft** (building), **Active** (running), **Paused** (stopped)

The agent page has four steps: **1 Search** (search type, description, location), **2 Actions**, **3 Connections** (webhook addresses that receive each run's results) and **4 Schedule** (Manual, Daily, Weekly or Monthly).

You can also create a weekly agent in one click from a list's **History** (the **Weekly** button), or ask the Pro Max agent to save a search on a schedule.

---

## Data Enrichment

Enrich leads with additional contact data. Lookups work best when the lead has a LinkedIn profile; otherwise the lead's name and company are used.

**Per-lead email enrichment** (from results table):
1. Find a lead whose email shows "Not Found"
2. Click **Add Email** in the Contact Info column
3. The email and its status update in place when the lookup finishes

**Per-lead phone enrichment** (from results table):
1. Find a lead in the Contact Info column
2. Click **Get Phone Numbers**
3. The phone number updates in place when the lookup finishes

**Bulk enrichment** (from action bar):
1. Click **Data Enrichment** in the action bar
2. Lead Finder looks up an email for every lead in the list that does not have one yet
3. A notice tells you how many leads were enriched out of those eligible

You can also enrich just some leads: tick them and click **Email** or **Phone** in the bulk actions bar.

Enrichment consumes 25 credits when a matching email or phone number is found. There is no enrichment charge when no result is found.

---

## Sending leads to PipeLeads and MailBaser

When the app is connected to the PipeLeads CRM and/or MailBaser, each lead row has a
**Send to** column and the selection bar (shown when you tick leads) has the same buttons.
Leads arrive in **your own** CRM and MailBaser account: you are matched by your Scale Plus
sign-in.

- **PipeLeads** — one click adds the lead as a contact with its company. Leads already in the
  CRM are updated, not duplicated. The arrow next to the button lets you also create a deal
  (choose pipeline and stage) and add tags; these choices are remembered in this browser and
  reused by the next one-click send.
- **MailBaser** — the first click asks which lists and tags to use; after that one click sends
  with the same choices (the arrow changes them). Leads without an email address are skipped.
  Contacts are added as prospects, not as consenting subscribers. You need a MailBaser account;
  if you do not have one the error message says so.
- A message reports how many leads were added (new / updated / skipped) with an **Open** link.
- Large selections are sent 50 at a time.
- Only the workspace owner can send; inside a shared team workspace the buttons are hidden.

---

## Exporting Data

Export any list to CSV from the list detail page:

1. Open a list detail page
2. Click **Export CSV** in the action bar (or results header)
3. A CSV file downloads automatically — named `<list-name>-leads.csv`

**Exported columns:** Full Name, First Name, Last Name, Title, Email, Email Status, Phone, Phone Status, Company, Company Website, Company LinkedIn, Industry, Location, City, State, Country, LinkedIn, Facebook, Instagram, Twitter, Labels, Created At.

**No credits are charged for exports.**

---

## Integrations (webhooks)

Navigate to **Resources → Integrations** (or **Integrations** in your account menu) to send selected leads to any tool that accepts a webhook, such as Zapier, Make or your own server.

1. Under **Connect webhook**, enter a **Name** (shown in the bulk actions bar), the **HTTPS URL** the leads are posted to, and a **Signing secret** of at least 16 characters. Every request is signed with the secret so the receiving tool can check it came from you.
2. Click **Connect**. The webhook appears under **Connected webhooks**.
3. In any saved list, tick leads, pick the webhook in the bulk actions bar and click **Send**. Delivery is queued and runs in the background.
4. To remove a webhook, click the trash icon next to it.

---

## Plugins

The **Plugins** page lists the apps you installed from the Scale Plugin Store and connected to Lead Finder. It appears in the sidebar only after plugins are switched on for Lead Finder.

- **Waiting for your approval.** When a plugin asks to run a search, enrich or score leads, or schedule an AI Agent, the request waits at the top of the page with its cost. Approve it to start the work, or reject it. Requests expire after 72 hours.
- **Monthly credit cap.** You set each plugin's monthly credit cap in the ScalePlus dashboard, where you manage the plugin. With no cap, every paid action the plugin asks for waits for your approval here. With a cap, a plugin you allowed to "run without asking" can start paid work in Lead Finder until it has used that many credits this month (the month resets on the 1st, UTC). Past the cap, it asks first. Scheduling an AI Agent always asks.
- **Your balance stays at zero or above.** A plugin can start paid work only when your balance covers the whole maximum cost. Plugin work is charged to your Scale Credits like work you start yourself.
- **Free for plugins:** turning a plain request into search settings does not use your credits.

## Support

**Resources → Support** opens the Support page: **Open Support Center** (the support portal in a new tab), links to the knowledge base and this guide, and quick answers to common questions.

### Frequently asked questions

- **How do I add credits?** Click your name at the bottom-left and choose **Open Credit Wallet**.
- **Am I charged if nothing is found?** No. Searches are charged per result found; email and phone lookups only when something is found.
- **Why zero results?** Usually too many filters. Start broad, then narrow down.
- **Are emails verified?** Not yet. Treat "Email found" and "Possible email" as unverified.
- **Why don't I see the agent?** It is part of Pro Max. Without it you still have Describe who you want and every search form.
- **Why are the PipeLeads / MailBaser buttons missing?** They appear only when your account is connected, and only for the workspace owner.
- **A search says Running.** Give it a minute; open **History** to check its status.

---

## Lead sources (Apify and Firecrawl)

Click **Lead sources** in the header to control which lead engines run for your workspace. Both **Apify** and **Firecrawl** default on, and at least one must remain on.

- **Apify** — powers People, Local, Company, Domain and Influencer searches. Turning Apify off stops those five searches.
- **Firecrawl** — runs alongside Apify to read company websites, gather company findings and look up missing work emails through Firecrawl's data providers (Apollo is one of those providers). It uses our platform key, so you do not need to add a Firecrawl or Apollo API key.
- **Merged results, no duplicate email charges** — matches from both sources are merged into one lead, so you pay only for what each source adds, not a second copy of the same email. If a data provider is not enabled, that lookup is skipped and you are not charged.
- **Permissions** — only the workspace owner can change lead sources; team guests can view the current setting. The Lead Finder Agent and Superpowers can read whether Apify and Firecrawl are on and their credit prices (`get_lead_sources`), but cannot change them.

---

## Languages

Lead Finder supports **English**, **French**, **Spanish**, **German** and **Italian**.

- **Public pages** — use the flag-only language menu on the landing page to switch between `/` (English), `/fr`, `/es`, `/de` and `/it`.
- **Signed-in app** — Lead Finder follows the language set on your Scale Plus account across navigation, search filters, lead results, tutorials and Lead Finder Agent replies. To change it, open your top-right avatar menu and choose **Language settings** (opens your Scale Plus profile).

---

## Theme & Display

Lead Finder uses the PipeLeads colour theme, the same one as PipeLeads CRM and ProjectBaser, in a light and a dark mode. It follows your device's setting until you choose one: click the moon (or sun) button in the header to switch between light and dark, or open your account row at the bottom-left and choose **Theme** → Light, Dark or System. Your choice is remembered in this browser.

---

## Credits

### Your account and credits

Your live balance sits under your name in the account row at the bottom-left of the sidebar, for example **273,281 credits**. It is always in view whichever page you are on. The balance updates automatically every 30 seconds, and every 5 seconds while a search or enrichment is running.

- **Normal:** the balance shows in quiet grey.
- **Running low:** the balance turns amber, and a small dot appears on your avatar, once it no longer covers a 25-result People search at the current price.
- **Out of credits:** at zero or below the balance and the dot turn red.

With the sidebar collapsed to icons, only your avatar shows; point at it to see your balance. On a phone the sidebar is a drawer, so the balance also shows as a small chip in the header; tap it to open the drawer.

Click the account row (or Tab to it and press Enter) to open the account menu above it:

- **Usage** — credits remaining, credits you have used, and a reminder that you are only charged for results we find
- **What things cost** — the price per result for each search type
- **Open Credit Wallet** — opens the ScaleCredits portal in a new tab (**Top up in Credit Wallet** when you are out)
- **Integrations**, **Theme** (Light, Dark or System), **Help & Tutorials**, **Support** and **Log out**

### Buying Credits

Click your name at the bottom-left of the sidebar and choose **Open Credit Wallet** to open the ScaleCredits purchase portal in a new tab. Purchase credits there and your balance updates in the app automatically.

### Credit Checks

Credits are checked **before every search and enrichment operation**. If your balance is negative, the operation is blocked and you will be prompted to add credits before continuing.

### Credit Costs

| Operation | Cost |
|-----------|------|
| People Search | 50 credits per contact |
| Local Search | 25 credits per business (free if no email found) |
| Company Search | 25 credits per company |
| Domain Search | 25 credits per contact found |
| Influencer Search | 25 credits per profile |
| Email enrichment | 25 credits per lead when found |
| Phone enrichment | 25 credits per lead when found |
| Firecrawl website email | 10 credits per lead when found |
| Firecrawl company findings | 30 credits per lead |
| Firecrawl work email | 25 credits per lead when found |
| AI Assistant | Token-based (charged per response) |
| Lead scoring | Token-based (charged per scoring run) |
| CSV Export | Free |

The credit service can supply current per-hit pricing, so the amount shown in the app is the amount to rely on before you run an operation.

## Saved-lead automations

When the coordinated Scale Plus connection is enabled, you can start a workflow when an existing prospect is added to one of your active lists or receives a label. Conditions check whether the current contact is already in that list or has a selected label. The available action applies one of your existing labels to that contact's existing list entry.

The contact's email must match a saved lead that you own in the selected list. If several entries match, choose the intended entry; the system will not guess. Archived or foreign lists, leads and labels are unavailable. The action does not create a lead or label, run searches, enrich contact information, call AI, send messages, or spend credits.

Saved prospects are not automatically subscribed or granted email permission. This connection is separate from PipeLeads CRM. Where this connection is not yet turned on for your account, you will not see Lead Finder as a workflow source.
