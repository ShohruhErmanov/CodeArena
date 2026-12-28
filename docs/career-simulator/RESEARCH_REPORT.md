# Research report: how juniors are hired and how software teams work

Research date: **2026-12-26**. Phase 0 of the Junior Developer Life Simulator. No production code was changed.

## How to read this

Every statement carries one of three marks:

- **[P]** primary: read on the company's, institution's or author's own page on the research date.
- **[S]** secondary: a news site, a job board, a blog, or a search engine's extract of a page that could not be opened.
- **[A]** assumption: a decision for the game. Nobody claims it is a fact about the real world.

What could not be read, so that nobody mistakes a gap for a finding:

| Source | Problem | Consequence |
|---|---|---|
| Google "How we hire" | The page is built by scripts; only its menu could be read | Google facts are [S] |
| Atlassian early-careers guide | Asked for human verification, which was not bypassed | Atlassian facts are [S], from search extracts of the official page |
| Meta "Hiring process" | Only the title could be read | Meta facts are [S], from search extracts of the official page |
| hh.ru vacancies | Answered 451; hh.uz worked | Vacancy texts from hh.ru are not used |
| hh.uz | Archived vacancies hide their description | Only title, pay, experience and schedule are used |
| SOWA Digital | No Uzbek employer of this name was found. `sowa.digital` is a marketing consultancy in Prague [P] | Not used. A correct link from the owner is welcome |
| Yandex intern vacancy | Archived (410) | Its stages are [S] |

No interview with a recruiter or engineering manager was held.

## 1. Hiring processes compared

| Company | Stages | Mark |
|---|---|---|
| GitLab | Application, screening call (30 to 40 min), assessment for some roles, technical interview for some roles, team interviews, references, offer with background screening [1] | P |
| Amazon, students and graduates | Online assessment is the first step. Full-time: coding about 70 min, work styles 15, work simulation 60. Internship: coding 70, work styles 15. Then interviews if moved forward [2] | P |
| Grafana Labs, backend | Recruiter call, hiring manager 45 min, coding exercise with two engineers 60 min, system design 60 min, reflection and offer [3] | P (2023) |
| Shopify, engineering interns | Online application, skills challenge, "Life Story" conversation, technical challenge [4] | P (2022) |
| Microsoft, early in profession | An initial interview and, if selected, a final one; behavioural and technical questions; all virtual [5] | P |
| Stripe | Recruiter screen, technical or skills assessment, interviews with the team [6]; interns are held to the same bar as others and conversion is selective [7] | S, P |
| Atlassian, graduates | Application, timed online coding test, 3 to 4 interviews on craft, leadership and values [8] | S |
| Meta | Coding screen with an engineer; interviews may include a built-in AI assistant that the candidate is expected to use [9] | S |
| Google | Application, skills test or interviews with written feedback against a rubric, hiring committee, offer | S (third-party guides) |
| **Eurosoft, Tashkent** | Application and résumé, HR interview, skills interview, offer [10] | P |
| **Limon.uz, Tashkent, internship** | Online form with résumé and GitHub; practical task returned as a pull request, with code review; 30 min technical talk with team lead and mentor; internship on real projects; final demo and job offer [11] | P |
| **Yandex Uzbekistan** | Contest task by e-mail, 2 to 3 technical interviews, final interviews with teams [12]. Side doors: Dev Camp with an entry task and shortened selection [13], Coding and Math Contest [14] | S, S, S |

### What follows from the comparison

1. There is no single process. Two families exist: large companies filter with an automatic, timed test first; small ones read the
   application and give a task close to the job.
2. Uzbek product and outsourcing companies in this sample use **four or five short steps**, not the seven or eight of a large one.
3. "Live coding" is about how a person works, not only the result. Grafana says the code itself is not the pass criterion [3].
4. Decisions should be structured: Grafana interviews against criteria set beforehand, lets a person decide and never lets AI
   select [15]. This supports the simulator's rule: no dice, no LLM decisions, documented criteria.
5. Feedback and a second try are real practice: Limon.uz gives every rejected candidate detailed feedback and allows a new
   application after two to three months [11].

## 2. The seventeen stages

Evidence is named where there is some; the rest is common sense shaped into a rule for the game and marked [A].

| Stage | Company expects | Candidate does | Who checks what | Typical cause of rejection | Then |
|---|---|---|---|---|---|
| 1 Find a vacancy | Interest in this role | Searches job boards, company pages, communities, events [13][14] | nobody yet | Closed or senior vacancy | 2 |
| 2 Read it | Understanding of the requirements | Separates must-have from nice-to-have [A] | nobody yet | Applying without the basics [A] | 3 |
| 3 CV | Short, true, relevant | Lists skills, projects, education | Recruiter: match with the role | Claims without evidence: Grafana calls résumés signals, not proof [15] | 4 |
| 4 GitHub, portfolio | Something to look at; Limon.uz asks for GitHub or a study portfolio [11] | Shows finished projects with a README | Tech team: readability, completeness [A] | Empty or copied projects [A] | 5 |
| 5 Application | A complete form | Submits once | Recruiter; Limon.uz answers in 1 to 2 working days [11] | Incomplete, duplicate [A] | 6 |
| 6 Recruiter screening | Motivation, availability, language, pay expectation [1] | Answers honestly, asks questions | Recruiter | No-show disqualifies at GitLab [1]; mismatch in pay or place | 7 |
| 7 First communication | Punctual, clear messages | Confirms the time, reads the instructions | Recruiter | Silence, missed deadline | 8 |
| 8 Technical interview | Foundations at the level of the role | Explains concepts and own work | Engineers | Cannot explain what is on the CV [A] | 9 |
| 9 Practical assessment | Working code; Amazon also tests problem solving and principles [2] | Solves timed tasks | Automatic tests, then engineers | Fails tests, breaks the rules on own code [2] | 10 |
| 10 Take-home | A small, readable solution near real work [11] | Sends a pull request | Team lead: architecture, readability, edge cases, detail [11] | Ignored requirements | 11 |
| 11 Live coding, pairing | Thinking aloud, taking hints [3] | Works with two engineers | Engineers: problem solving, collaboration | Silence, no reaction to hints | 12 |
| 12 Technical discussion | Reasons for decisions | Defends and improves the solution | Engineers | Cannot explain own (or AI's) code | 13 |
| 13 Culture, communication | Collaboration, curiosity, willingness to learn [4] | Tells real examples | Manager, team | Blames others, no examples | 14 |
| 14 Final evaluation | Evidence against criteria [15] | Waits | Hiring manager; Grafana aims at two business days [15] | Weak in one required area | 15 |
| 15 Offer | A decision | Reads, asks, accepts or declines | HR | n/a | 16 |
| 16 Pay and conditions | An answer in time | Checks pay, schedule, probation | HR | No agreement | 17 |
| 17 Contract, onboarding | Signed contract, slow start | Sets up, meets mentor | Mentor, manager | Probation not passed | work |

## 3. Uzbekistan

### Market

| Fact | Value | Mark |
|---|---|---|
| Average nominal pay in information and communication, Jan to Sep 2026 | 17 million soum | S [16], citing the statistics committee |
| Median pay in the sector, Jan to Aug 2026 (experimental) | 8.75 million soum | S [16] |
| Median pay **offered** in IT vacancies on hh.uz | 7.28 million (Q2 2026), 8.2 million (October) | S [16] |
| IT vacancies in October 2026 against a year before | 13% fewer, with 16% more active résumés | S [16] |
| Experience asked in the open-vacancy segment | 1 to 3 years: 44%; 3 to 6 years: 40% | S [16] |
| Who feels it most | Newcomers | S [16], opinion of a recruiting company |

### Vacancies seen on hh.uz on 2026-12-26, Tashkent [P for the listing]

| Vacancy | Pay a month | Experience |
|---|---|---|
| Android Trainee, Andersen | 6,350,000 soum before tax | none, remote possible |
| iOS Trainee, Andersen | up to 6,350,000 soum before tax | none, remote possible |
| Full Stack Test Engineer Trainee, Andersen | 7,050,000 soum before tax | none, remote possible |
| Intern Front-end Developer; Intern .NET Developer, Itransition | not stated | none, remote possible |
| Trainee in an IT company, CLOUDPLUS | 4,000,000 soum before tax | none |
| Junior 1C technician, Leading Business Software | 4,000,000 to 6,000,000 soum net | 1 to 3 years |
| Junior systems analyst, ONESEC | up to 5,000,000 soum net | none |
| Junior Java Developer, QRHUB | not stated | 1 to 3 years |
| Full-stack developer, sole trader | 8,000,000 to 10,000,000 soum net | 1 to 3 years, remote possible |
| Full-Stack Developer (AI / Agentic Coding) | 500 to 800 USD before tax | 1 to 3 years |

This is one day on one site, not a statistic. A search for "junior frontend" with stated pay found nothing that day.

- Local companies' stacks: Eurosoft asks for Vue, Nuxt and React, and for Python with Django REST [10]. Limon.uz teaches HTML, CSS, JavaScript,
  Tailwind and Bootstrap, or Node.js, Express, PostgreSQL, MongoDB and Prisma; daily tools are Git, Docker, Postman, Notion, Jira, CI/CD [11].
- Limon.uz's internship is **paid by the intern** [11]; Yandex's was paid to the intern [12]. The game must not present one as the rule.
- A training company estimates 200 to 500 USD a month for a beginner [17] [S]. It sells courses, and its method is not published.

### Labour Code (law ЗРУ-798, text on lex.uz [18]) [P]

- The contract is written, on paper or electronic, in at least two signed copies (Art. 106), and registered in the "Unified national labour system".
- It must name place, job function, start date, pay, term if limited, and working hours (Art. 104).
- Probation must be written into the contract (Art. 129), lasts at most **three months** for ordinary staff (Art. 130) and counts as employment
  with full rights (Art. 131). Either side may end it with three days' written notice; the employer must give reasons (Art. 132).
- Normal hours are at most 40 a week (Art. 182). The minimum yearly leave is 21 calendar days (Art. 217).

This is a reading for a game, not legal advice.

## 4. Levels and junior competency matrix

GitLab describes an associate's scope as "own work" and an intermediate's as work within the team [19]. Its **intern** framework
expects clear requirements and guidance, small deliverables with senior support, tests with every change, and asking for help when blocked [20].
The five columns below are the simulator's own scale [A], built on that and on the vacancies above.

Scale: 0 not needed, 1 knows the idea, 2 uses with help, 3 uses alone, 4 explains and improves.

| Competency | Beginner | Intern | Junior | Junior+ | Middle |
|---|---|---|---|---|---|
| HTML, CSS (frontend) | 1 | 2 | 3 | 3 | 4 |
| JavaScript | 1 | 2 | 3 | 3 | 4 |
| React and TypeScript (frontend) | 0 | 1 | 2 | 3 | 4 |
| Node.js and an HTTP framework (backend) | 0 | 1 | 2 | 3 | 4 |
| REST | 0 | 1 | 2 | 3 | 4 |
| SQL | 0 | 1 | 2 | 3 | 3 |
| Git, pull requests | 0 | 2 | 3 | 3 | 4 |
| Debugging | 0 | 2 | 2 | 3 | 4 |
| Testing | 0 | 1 | 2 | 3 | 3 |
| Problem solving | 1 | 2 | 2 | 3 | 4 |
| Communication, asking for help | 1 | 2 | 3 | 3 | 4 |
| Reading English documentation | 1 | 2 | 2 | 3 | 3 |
| Explaining code, own or AI-written | 1 | 2 | 3 | 3 | 4 |
| System design | 0 | 0 | 0 | 1 | 3 |

A junior vacancy in the game must never require system design, architecture or leadership.

### AI-assisted work

- Meta's interviews may include a sanctioned AI assistant [9] [S]; Amazon's online assessment expects the candidate's own code and logs the browser [2] [P].
  Practice differs, so each simulated company states its own rule.
- In the 2026 Stack Overflow survey 48.0% trust AI output when they can easily verify it and 6.6% trust it for important decisions as well;
  among people with one to five years of work the latter is 4% [21] [P].
- Consequence [A]: the simulator does not try to detect AI. It asks for an **explanation** of the submitted code.

## 5. Company workflow model

**Structure.** Product, project management, design, frontend, backend, QA, DevOps, technical leadership, engineering management, HR. GitLab separates
the specialist path from the management path above senior level [19]. Small companies merge roles [A].

**Lifecycle of a task.** GitLab's flow goes from validation and design to build, and says that phases overlap and may be skipped [22].

| # | Step | Owner | In the simulator |
|---|---|---|---|
| 1 to 3 | Idea, requirements, scope | Product | Business context and acceptance criteria of the ticket |
| 4 | Design | Designer | Mock-up or API contract, when there is one |
| 5, 6 | Ticket, assignment | Team lead | Backlog, sprint planning |
| 7, 8 | Branch, implementation | Developer | Workspace, simulated branch |
| 9 | Tests | Developer | Run in the sandbox |
| 10 to 12 | Pull request, review, changes | Reviewer | Review rules with comments |
| 13 | CI | Machine | The sandbox's real result |
| 14 | QA | QA | Hidden acceptance checks |
| 15 to 17 | Merge, deploy, watch | Maintainer, DevOps | Simulated and labelled so |

- **Flow of a branch:** a short descriptive branch, separate commits with clear messages, a pull request that explains the problem [23].
- **Review:** the order of attention is design, functionality, complexity, tests, naming, comments, style, documentation [24]. GitLab has a reviewer and then a
  maintainer [25], and has begun to choose the depth of review by risk: low-risk changes may merge without a human [26].
- **CI:** every change is built and tested, feedback comes within minutes, and a broken build goes first [27].
- **Scrum:** a team of typically ten or fewer with a product owner, a Scrum master and developers; planning, daily, review, retrospective inside the sprint [28].
- **Kanban:** make the workflow visible, manage the items in it, improve it [29].
- **1:1:** weekly is advised, and the agenda belongs to the report [30].

**What a junior does in a day** [A], fitting the sources above: standup, one ticket, a question to the mentor, a pull request, a reply to review, reading the
code of others. In the game a working day is a sequence of these, not a clock that must be sat out.

## 6. Onboarding model

GitLab does not expect anyone to be productive from the first day: it advises two full weeks for onboarding, gives a checklist with a due date of 30 days
and a buddy [31]. Stripe names a manager and a mentor for early-career people [7]; Limon.uz a personal mentor with weekly 1:1 [11].

Simulator [A]: welcome, contract, workspace, accounts, team, codebase tour, conventions quiz, first tiny ticket, first review, 1:1 with the mentor.
The first ticket is a "good first issue" and cannot fail the probation.

## 7. Salary and compensation model

- Real pay is known only as in section 3: trainees at 4 to 7 million soum in the listings of one day, median offers for all of IT at 7.3 to 8.2 million.
- **CA Coins have no exchange rate to money.** The game shows coins only; no soum or dollar figure appears on a simulated vacancy.
- What is taken over is the *shape*: a trainee's pay lies below the median offer (4 to 7.05 against 7.28 to 8.2 million soum). The steps between the
  other grades are assumptions, see [ECONOMY_DESIGN.md](ECONOMY_DESIGN.md).
- Probation of at most three months becomes a number of sprints [A].

## 8. Facts and simulation assumptions

| Simulator rule | Basis |
|---|---|
| Different companies have different numbers of stages | Fact, section 1 |
| Screening, assessment, pairing and interview are separate evidence | Fact, sections 1 and 2 |
| Weights and pass marks of the final decision | Assumption |
| Reapplying after a short game-time pause | Assumption; Limon.uz asks two to three months |
| Rejection always carries feedback | Limon.uz does; many companies do not. GitLab says it cannot answer everybody [1] |
| Probation with reasons for ending it | Fact, Labour Code |
| Two-week sprints shortened to a few tickets | Assumption |
| Pay in CA Coins, amounts | Assumption |
| All companies, people, products and vacancies in the game | Invented, labelled as a simulation |

## Sources

1. [GitLab, Candidate handbook](https://handbook.gitlab.com/handbook/hiring/candidate-faq/)
2. [Amazon, Online assessment for SDE roles](https://www.amazon.jobs/content/en/how-we-hire/university/sde-oa)
3. [Grafana Labs, Hiring process for backend engineers](https://grafana.com/blog/2023/08/18/inside-grafana-labs-hiring-process-for-backend-engineers/)
4. [Shopify, Engineering internship guide](https://shopify.engineering/shopify-engineering-internship-guide)
5. [Microsoft, Early in profession hiring tips](https://careers.microsoft.com/v2/global/en/hiring-tips/student-interviewing.html)
6. [Stripe Careers, India](https://stripe.com/in/careers) (search extract)
7. [Stripe, Emerging talent](https://stripe.com/careers/emerging-talent)
8. [Atlassian, Early careers interview guide](https://www.atlassian.com/company/careers/resources/applying/early-careers-interview-guide) (search extract)
9. [Meta, Hiring process](https://www.metacareers.com/hiring-process/) (search extract)
10. [Eurosoft, Careers](https://www.eurosoft.uz/careers)
11. [Limon.uz, Vacancies and internship](https://www.limon.uz/vacancies/)
12. [Yandex intern backend developer, Tashkent](https://career.habr.com/vacancies/1000152614) (archived; search extract)
13. [Spot, Yandex Uzbekistan Dev Camp](https://www.spot.uz/ru/2026/09/09/dev-camp/) (sponsored article)
14. [Spot, Coding and Math Contest](https://www.spot.uz/ru/2026/04/09/yandex-uzbekistan/) (sponsored article)
15. [Grafana Labs, Interviewing](https://grafana.com/careers/interviewing/)
16. [Gazeta.uz, Why IT grows while vacancies fall, 2026-12-24](https://www.gazeta.uz/ru/2026/12/24/lavoro/) (based on a recruiting company)
17. [Proweb, Programmers' pay in 2026](https://proweb.uz/ru/blog/post/skolko-zarabatyvayut-programmisty-v-2026-godu-v-uzbekistane)
18. [Labour Code of Uzbekistan](https://lex.uz/ru/acts/6257291)
19. [GitLab, Organizational structure](https://handbook.gitlab.com/handbook/company/structure/)
20. [GitLab, Career framework: Intern](https://handbook.gitlab.com/handbook/engineering/careers/matrix/development/intern/)
21. [Stack Overflow Developer Survey 2026, Trust in AI tools](https://survey.stackoverflow.co/2026/ai/data/ai-trust) (ODbL 1.0)
22. [GitLab, Product development flow](https://handbook.gitlab.com/handbook/product-development/how-we-work/product-development-flow/)
23. [GitHub Docs, GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow)
24. [Google, What to look for in a code review](https://google.github.io/eng-practices/review/reviewer/looking-for.html)
25. [GitLab Docs, Code review guidelines](https://docs.gitlab.com/development/code_review/)
26. [GitLab handbook, Code review](https://handbook.gitlab.com/handbook/engineering/workflow/code-review/)
27. [DORA, Continuous integration](https://dora.dev/capabilities/continuous-integration/)
28. [The Scrum Guide](https://scrumguides.org/scrum-guide.html)
29. [The Kanban Guide, May 2025](https://kanbanguides.org/the-kanban-guide/2025.5/)
30. [GitLab, 1-1](https://handbook.gitlab.com/handbook/leadership/1-1/)
31. [GitLab, Onboarding](https://handbook.gitlab.com/handbook/people-group/general-onboarding/)
- Vacancy lists: [hh.uz, junior developer](https://tashkent.hh.uz/vacancies/junior-developer), [hh.uz](https://tashkent.hh.uz/), searches for trainee and full-stack developer, 2026-12-26
