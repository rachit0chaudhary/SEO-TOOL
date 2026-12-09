**AI SEO Content Generation Tool**

Full Project Documentation for Cursor AI

Stack: MongoDB · Express · React · Node.js · Tailwind CSS

Version 1.0 · Phase 1 MVP · March 2026

| 1\. Project Vision & Goals |
| :---- |

## **What we are building**

A lightweight SaaS tool that allows users to generate SEO-optimised blog articles from scratch using Claude Sonnet 4, then humanise the content to bypass AI detection tools before publishing. The tool stores every article with its full version history, AI detection scores, and cost metadata in MongoDB.

| Core problem we are solving Content teams and SEO agencies need high-volume, SEO-structured blog content that reads as human-written. Existing tools either generate content without SEO structure, or humanise without quality generation. We combine both in one streamlined pipeline with cost transparency. |
| :---- |

### **Phase 1 MVP scope — what we are building now**

* User registration and login with userId and password (JWT auth)

* Dashboard showing articles generated, humanised, and detection scores

* Article generation using Claude Sonnet 4 via three-stage prompt chain

* Three-tier humanisation using ZeroGPT Beginner, ZeroGPT PRO, and Originality.ai PRO APIs

* Three-tier AI detection using the same ZeroGPT and Originality.ai APIs

* Article history with raw version, humanised version, and user-edited version all stored

* Inline article editor with save and version preservation

### **What we are NOT building in Phase 1**

* Blog automation or scheduling

* WordPress / CMS publishing integration

* Competitor URL scraping (added in Phase 2\)

* Team or multi-user workspace

* Subscription billing or Stripe integration

* Social sharing or export features

| 2\. Tech Stack & Third-Party APIs |
| :---- |

## **Core stack decisions**

| Layer | Technology | Why chosen | Notes |
| :---- | :---- | :---- | :---- |
| Frontend | React \+ Vite | Fast HMR, lightweight | No Next.js — not needed for MVP |
| Styling | Tailwind CSS | Rapid UI, no CSS files | Utility-first, consistent tokens |
| Backend | Node.js \+ Express | Simple REST API | No GraphQL complexity |
| Database | MongoDB \+ Mongoose | Flexible article schema | MongoDB Atlas free tier |
| Auth | JWT \+ bcrypt | No OAuth overhead | Simple userId/password |
| State | React Context \+ useState | Low traffic tool | No Redux needed |
| HTTP client | Axios | Request interceptors | For JWT attachment |
| Env | dotenv | API key management | Never commit .env |

## **Third-party API stack**

| API | Purpose | Cost per article | Tier |
| :---- | :---- | :---- | :---- |
| Anthropic Claude Sonnet 4 | Content generation | $0.026 | Required |
| DataForSEO | Keyword metrics \+ LSI | $0.002 | Required |
| ZeroGPT Beginner Transformer | Humanize (default) | $0.01265 | Humanize |
| ZeroGPT PRO Transformer | Humanize+ (mid tier) | $0.01540 | Humanize+ |
| Originality.ai PRO Transformer | Humanize Pro+ | $0.01540 | Humanize Pro+ |
| ZeroGPT Beginner Detection | AI detect (default) | $0.0374 | Detect |
| ZeroGPT PRO Detection | AI detect+ (mid tier) | $0.0539 | Detect+ |
| Originality.ai PRO Detection | AI detect Pro+ | $0.0539 | Detect Pro+ |

| Total pipeline cost at default tier Claude $0.026 \+ DataForSEO $0.002 \+ ZeroGPT Beginner Humanize $0.01265 \= $0.04065 per article. At 60 articles/day this is $2.44/day or $73.17/month. Use Anthropic Batch API (50% off) to reduce Claude cost to $0.013, bringing total to $0.027/article. |
| :---- |

| 3\. Project Folder Structure |
| :---- |

## **Root structure**

ai-seo-tool/

  /client              → React frontend (Vite)

  /server              → Node.js Express backend

  .env                 → environment variables (never commit)

  .gitignore

  README.md

## **Backend folder structure: /server**

server/

  /config

    db.js              → MongoDB Atlas connection

    constants.js       → plan tiers, rate limits, API endpoints

  /controllers

    authController.js  → register, login, getMe

    articleController.js → generate, humanise, detect, save, list, get, update

    dashboardController.js → stats aggregation

  /middleware

    authMiddleware.js  → JWT verification on protected routes

    rateLimiter.js     → per-user daily article cap

    errorHandler.js    → global error handler

  /models

    User.js            → Mongoose user schema

    Article.js         → Mongoose article schema (full spec below)

  /routes

    authRoutes.js      → POST /auth/register, POST /auth/login

    articleRoutes.js   → all /articles/\* endpoints

    dashboardRoutes.js → GET /dashboard/stats

  /services

    claudeService.js   → Anthropic SDK wrapper

    seoService.js      → DataForSEO client

    humaniserService.js → ZeroGPT \+ Originality.ai transformer calls

    detectorService.js → ZeroGPT \+ Originality.ai detection calls

    pipelineService.js → orchestrates all stages in order

    costTrackerService.js → computes and logs cost per article

  /prompts

    generationPrompt.js  → Claude content generation prompt template

    humaniserPrompt.js   → fallback humaniser system prompt

  /utils

    tokenCounter.js    → estimates token count before API call

    validateInputs.js  → request validation helpers

  server.js            → Express app entry point

## **Frontend folder structure: /client**

client/

  /src

    /api

      axiosInstance.js   → base URL, JWT interceptor

      authApi.js         → login, register calls

      articleApi.js      → generate, humanise, detect, save, list

      dashboardApi.js    → stats fetch

    /components

      /layout

        Sidebar.jsx      → left navigation

        TopBar.jsx       → user info, logout

        Layout.jsx       → wraps sidebar \+ content

      /dashboard

        StatsCard.jsx    → metric card (generated, humanised, scores)

        ActivityChart.jsx → articles over time chart

      /articles

        ArticleTable.jsx → article list with status badges

        ArticleCard.jsx  → single article row

        TabSelector.jsx  → Raw / Humanised tab toggle

      /generate

        GenerateForm.jsx → keyword, tags, meta, tone, word count inputs

        ProgressSteps.jsx → live pipeline stage indicator

      /editor

        ArticleEditor.jsx → editable rich text area

        HumaniseButtons.jsx → three-tier humanise selector

        DetectButtons.jsx   → three-tier detection selector

        DetectionScore.jsx  → score badge and breakdown

      /common

        Button.jsx, Input.jsx, Badge.jsx, Modal.jsx, Spinner.jsx

    /context

      AuthContext.jsx    → user session, login/logout

      ArticleContext.jsx → current article state

    /hooks

      useArticle.js      → generate, humanise, detect actions

      useDashboard.js    → stats data fetching

    /pages

      LoginPage.jsx

      RegisterPage.jsx

      DashboardPage.jsx

      ArticlesPage.jsx

      GeneratePage.jsx

      ArticleDetailPage.jsx

    /utils

      formatDate.js, truncate.js, costFormat.js

    App.jsx              → router setup

    main.jsx             → entry point

  index.html

  vite.config.js

  tailwind.config.js

| 4\. MongoDB Database Schema |
| :---- |

## **User model — User.js**

const UserSchema \= new mongoose.Schema({

  username:     { type: String, required: true, unique: true, trim: true },

  email:        { type: String, required: true, unique: true, lowercase: true },

  password:     { type: String, required: true },  // bcrypt hashed

  createdAt:    { type: Date, default: Date.now },

  // Usage tracking

  articlesGeneratedToday: { type: Number, default: 0 },

  lastGenerationDate:     { type: Date },

  totalArticlesGenerated: { type: Number, default: 0 },

  totalCostIncurred:      { type: Number, default: 0 },

});

## **Article model — Article.js**

const ArticleSchema \= new mongoose.Schema({

  userId:        { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

  // User inputs

  keyword:       { type: String, required: true },

  tags:          \[{ type: String }\],

  metaDescription: { type: String },

  tone:          { type: String, default: "conversational" },

  targetAudience: { type: String },

  wordCount:     { type: Number, default: 1100 },

  // Content versions — never overwrite, always preserve

  rawContent:       { type: String },  // Claude output — immutable after generation

  humanisedContent: { type: String },  // after humaniser API — immutable after set

  editedContent:    { type: String },  // user manual edits — always overwrite

  // SEO data from DataForSEO

  seoData: {

    searchVolume:  Number,

    difficulty:    Number,

    relatedKeywords: \[String\],

  },

  // Humanisation tracking

  humanisationTier: { type: String, enum: \["beginner","pro","pro\_plus"\], default: "beginner" },

  humanisedAt:      { type: Date },

  // AI detection results

  detectionScore:   { type: Number },  // 0-100, lower \= more human

  detectionTier:    { type: String, enum: \["beginner","pro","pro\_plus"\] },

  detectionTool:    { type: String },  // "zerogpt\_beginner" | "zerogpt\_pro" | "originality\_pro"

  detectedAt:       { type: Date },

  // Status machine

  status: { type: String,

    enum: \["pending","generated","humanised","detected","edited","published"\],

    default: "pending" },

  // Cost tracking (USD)

  costs: {

    claudeInputTokens:  Number,

    claudeOutputTokens: Number,

    claudeCost:         Number,

    seoCost:            Number,

    humanisationCost:   Number,

    detectionCost:      Number,

    totalCost:          Number,

  },

  // Metadata

  generatedTitle:   { type: String },

  actualWordCount:  { type: Number },

  createdAt:        { type: Date, default: Date.now },

  updatedAt:        { type: Date, default: Date.now },

});

| 5\. Backend REST API Routes |
| :---- |

## **Auth routes — /api/auth**

| Method | Endpoint | Auth required | Description |
| :---- | :---- | :---- | :---- |
| POST | /api/auth/register | No | Create new user account |
| POST | /api/auth/login | No | Login, returns JWT token |
| GET | /api/auth/me | Yes | Get current user profile |

## **Article routes — /api/articles**

| Method | Endpoint | Auth required | Description |
| :---- | :---- | :---- | :---- |
| POST | /api/articles/generate | Yes | Run full generation pipeline, returns article |
| POST | /api/articles/:id/humanise | Yes | Humanise with selected tier |
| POST | /api/articles/:id/detect | Yes | Run AI detection with selected tier |
| PUT | /api/articles/:id/edit | Yes | Save user edits to editedContent field |
| GET | /api/articles | Yes | List all articles for logged-in user |
| GET | /api/articles/:id | Yes | Get single article with all versions |
| DELETE | /api/articles/:id | Yes | Delete article |

## **Dashboard route — /api/dashboard**

| Method | Endpoint | Auth required | Description |
| :---- | :---- | :---- | :---- |
| GET | /api/dashboard/stats | Yes | Returns aggregate stats for logged-in user |

## **Request and response examples**

**POST /api/articles/generate — request body**

{

  "keyword": "carpooling service",

  "tags": \["carpool app", "ride sharing", "commute together"\],

  "metaDescription": "Discover how RideBuddy helps you cut commute costs...",

  "tone": "conversational",

  "targetAudience": "Urban working professionals aged 22-40",

  "wordCount": 1100

}

**POST /api/articles/:id/humanise — request body**

{

  "tier": "beginner"   // "beginner" | "pro" | "pro\_plus"

}

**POST /api/articles/:id/detect — request body**

{

  "tier": "beginner"   // "beginner" | "pro" | "pro\_plus"

}

| 6\. Content Generation Pipeline |
| :---- |

## **Pipeline stages — pipelineService.js**

Every article generation call runs through these 5 stages in sequence. Each stage feeds its output into the next. If any stage fails, the pipeline stops and returns the error with the stage name.

1. Stage 1 — SEO enrichment via DataForSEO

   * Input: primary keyword

   * Output: search volume, keyword difficulty, LSI keywords array

   * Cache: Redis or in-memory cache keyed by keyword, TTL 24 hours

   * Cost: $0.002

2. Stage 2 — Outline generation via Claude Sonnet 4

   * Input: all user inputs \+ SEO data from Stage 1

   * Output: H1, H2/H3 structure, FAQ plan, section list

   * Tokens: \~500 input / \~400 output

3. Stage 3 — Full article generation via Claude Sonnet 4

   * Input: all user inputs \+ SEO data \+ outline from Stage 2

   * Output: full article in markdown with H1/H2/H3, bullets, FAQ, conclusion

   * Tokens: \~900 input / \~1,467 output (at 1,100 words)

4. Stage 4 — SEO optimisation pass via Claude Sonnet 4

   * Input: full article from Stage 3

   * Output: article with improved keyword density, readability, internal link slots

   * Tokens: \~1,867 input / \~1,467 output

5. Stage 5 — Cost tracking and save

   * Compute total token usage across all 3 Claude calls

   * Compute costs: Claude \+ DataForSEO

   * Save article to MongoDB with status "generated"

   * Update user totalArticlesGenerated and totalCostIncurred

| Prompt caching — important Enable Anthropic prompt caching on the system prompt of every Claude call. The system prompt is identical for every article, so every call after the first gets a cache hit at 10% of input token price. This saves approximately 40% on total Claude input costs. |
| :---- |

## **Humanisation pipeline — humaniserService.js**

Called separately after generation when user clicks the humanise button. Three tiers map to three API providers.

| Tier | API endpoint | Cost / 1,100 words | Max words / call |
| :---- | :---- | :---- | :---- |
| beginner | ZeroGPT Beginner Transformer | $0.01265 | 5,000 words |
| pro | ZeroGPT PRO Transformer | $0.01540 | 10,000 words |
| pro\_plus | Originality.ai PRO Transformer | $0.01540 | 10,000 words |

After humanisation: save humanisedContent to article document, update status to "humanised", log humanisationCost.

## **AI detection pipeline — detectorService.js**

Called after humanisation when user clicks the detect button. Returns a score from 0-100 (lower \= more human).

| Tier | API endpoint | Cost / 1,100 words | Score format |
| :---- | :---- | :---- | :---- |
| beginner | ZeroGPT Beginner Detection | $0.0374 | 0-100 percentage |
| pro | ZeroGPT PRO Detection | $0.0539 | 0-100 percentage |
| pro\_plus | Originality.ai PRO Detection | $0.0539 | 0-100 percentage |

| 7\. Environment Variables |
| :---- |

## **.env file — server**

\# Server

PORT=5000

NODE\_ENV=development

\# MongoDB

MONGODB\_URI=mongodb+srv://\<user\>:\<password\>@cluster.mongodb.net/ai-seo-tool

\# JWT

JWT\_SECRET=your\_long\_random\_secret\_here

JWT\_EXPIRES\_IN=7d

\# Anthropic Claude

ANTHROPIC\_API\_KEY=sk-ant-api03-xxxxxxxxxx

CLAUDE\_MODEL=claude-sonnet-4-20250514

\# DataForSEO

DATAFORSEO\_LOGIN=your\_login

DATAFORSEO\_PASSWORD=your\_password

\# ZeroGPT

ZEROGPT\_API\_KEY=your\_zerogpt\_key

\# Originality.ai

ORIGINALITY\_API\_KEY=your\_originality\_key

\# Rate limiting

MAX\_ARTICLES\_PER\_DAY=50   \# per user daily cap

## **.env file — client**

VITE\_API\_BASE\_URL=http://localhost:5000/api

| 8\. Frontend Screens & Components |
| :---- |

## **Screen 1 — Login / Register page**

* Simple centered card with username/email, password fields

* On login: POST /api/auth/login, store JWT in localStorage, redirect to dashboard

* On register: POST /api/auth/register, auto-login, redirect to dashboard

* JWT stored in AuthContext, attached to all subsequent requests via Axios interceptor

## **Screen 2 — Dashboard page**

* 4 metric stat cards: Total articles generated, Total humanised, Average AI detection score, Total API cost

* Content activity line chart: articles generated per day (last 30 days)

* Recent articles list: last 5 articles with status badges

* Quick action button: Generate new article

## **Screen 3 — Articles page**

* Two tabs at top: All Articles and Generate New

* All Articles tab: table with columns for Title, Keyword, Status, Detection Score, Date, Actions

* Status badges: pending (gray), generated (blue), humanised (purple), detected (amber), edited (teal)

* Each row has View, Edit, and Delete action buttons

* Filter by status dropdown on the right

## **Screen 4 — Generate page (main workflow screen)**

This is the core screen where users create articles. Layout: left panel inputs, right panel output.

**Left panel — input form**

* Primary keyword (required text input)

* Tags / related keywords (tag input with add/remove chips)

* Meta description (textarea, 160 char limit with counter)

* Tone selector (dropdown: conversational, formal, authoritative, casual)

* Target audience (text input)

* Word count (slider: 500 to 3000, step 100, default 1100\)

* Generate Article button (purple, full width)

**Right panel — output area (appears after generation)**

* Pipeline progress steps: SEO Data / Outline / Article / Optimise / Done

* Two tabs: Raw Content and Humanised Content

* Article content rendered as formatted HTML from markdown

* Humanise button group with three options: Humanise ($0.013) / Humanise+ ($0.015) / Pro+ ($0.015)

* AI Detect button group (enabled after humanisation): Detect / Detect+ / Pro+

* Detection result badge showing score percentage and human/AI classification

* Edit button that opens the inline editor

* Save Article button that persists editedContent to MongoDB

## **Screen 5 — Article detail / editor page**

* Header: article title, keyword badge, date, status badge

* Three content tabs: Raw / Humanised / Edited (only show tabs that have content)

* Content area: editable rich text when in edit mode, read-only when viewing

* Edit mode toggle button in top right of content area

* Humanise and Detect button panels at bottom (same as Generate screen)

* Detection score card showing score, tool used, and date detected

* Cost breakdown card: Claude cost, SEO cost, humanisation cost, detection cost, total

* Auto-save on blur after 2 seconds of inactivity

| 9\. Authentication Flow |
| :---- |

## **JWT implementation**

6. User sends POST /api/auth/login with username and password

7. Server verifies password with bcrypt.compare()

8. Server signs JWT with userId payload and JWT\_SECRET, expires in 7 days

9. Client stores token in localStorage as "seo\_tool\_token"

10. Axios interceptor attaches token to every request: Authorization: Bearer \<token\>

11. authMiddleware.js on protected routes: verify token, attach req.user \= decoded payload

12. On 401 response: AuthContext clears token, redirects to login

## **Rate limiting — rateLimiter.js**

Every call to POST /api/articles/generate passes through this middleware before reaching the controller. It checks the user's articlesGeneratedToday counter in MongoDB. If the date has rolled over since lastGenerationDate, reset the counter to 0\. If the counter is at or above MAX\_ARTICLES\_PER\_DAY, return 429 with a clear error message.

| 10\. Cursor AI Instructions |
| :---- |

## **How to use this document with Cursor**

This document is the single source of truth for the entire project. Before writing any code, Cursor should read this document fully and use it as the project specification. Every file it creates must follow the folder structure in Section 3, every route must match Section 5, and every database field must match Section 4\.

### **Build order — follow this sequence exactly**

13. Set up root project: initialise /server (npm init, install deps) and /client (npm create vite)

14. Create .env files in /server and /client with all keys from Section 7

15. Build /server/config/db.js and connect to MongoDB Atlas

16. Build User.js and Article.js Mongoose models from Section 4 spec

17. Build authMiddleware.js and rateLimiter.js

18. Build claudeService.js with Anthropic SDK — test with a simple prompt first

19. Build seoService.js with DataForSEO client

20. Build humaniserService.js and detectorService.js for all three tiers each

21. Build pipelineService.js that chains all stages

22. Build all controllers and wire to routes

23. Test all backend routes with Postman before touching frontend

24. Build React frontend starting with AuthContext and Axios interceptor

25. Build pages in order: Login, Dashboard, Articles, Generate, ArticleDetail

26. Connect frontend to backend, test full end-to-end flow

### **Key rules for Cursor to follow**

* Never use async/await without try/catch in any service or controller

* All API keys come from process.env — never hardcode

* Every controller function must call next(error) on failure, not res.status().json() directly

* Store prompt templates in /server/prompts/ — never inline in controllers

* The rawContent field in MongoDB is immutable after generation — never overwrite it

* The humanisedContent field is immutable after first set — user edits go to editedContent

* Every response that costs money must log the cost to the Article document costs field

* Rate limit middleware must run before the generate controller, not inside it

* Use mongoose .lean() on read-only queries for performance

* Frontend Axios instance must have baseURL from VITE\_API\_BASE\_URL env var

| Critical — do not build all at once Cursor works best when given one file or one feature at a time. Use the build order above. Ask Cursor to build one service, test it, then move to the next. Do not ask Cursor to build the entire backend in one prompt — it will miss edge cases. |
| :---- |

| 11\. API Cost Summary |
| :---- |

## **Per article cost breakdown at 1,100 words**

| Component | API used | Cost/article | Monthly (1,800 articles) |
| :---- | :---- | :---- | :---- |
| Content generation | Claude Sonnet 4 | $0.026 | $46.80 |
| SEO keyword data | DataForSEO | $0.002 | $3.60 |
| Humanisation (default) | ZeroGPT Beginner | $0.013 | $23.40 |
| AI detection (optional) | ZeroGPT Beginner | $0.037 | $66.60 if all articles |
| Total (no detection) |  | $0.041 | $73.80 |
| Total (with detection) |  | $0.078 | $140.40 |

| Cost optimisation tip — Batch API Enable Anthropic Batch API for Claude calls. This gives 50% off all input and output tokens and is processed within 24 hours. If your users can wait a few minutes rather than getting instant results, use the Batch API and cut your Claude cost from $0.026 to $0.013 per article — saving $23.40/month at full volume. |
| :---- |

| 12\. Quick Reference — API Keys & Docs |
| :---- |

| Resource | URL |
| :---- | :---- |
| Anthropic Console (API keys) | console.anthropic.com |
| Anthropic API docs | docs.anthropic.com |
| Claude model string | claude-sonnet-4-20250514 |
| DataForSEO dashboard | app.dataforseo.com |
| DataForSEO API docs | docs.dataforseo.com |
| ZeroGPT API dashboard | zerogpt.com/dashboard |
| ZeroGPT API docs | zerogpt.com/api-docs |
| Originality.ai dashboard | app.originality.ai |
| Originality.ai API docs | docs.originality.ai |
| MongoDB Atlas | cloud.mongodb.com |
| Tailwind CSS docs | tailwindcss.com/docs |

AI SEO Content Generation Tool · Phase 1 MVP · Cursor Project Document · March 2026