# SplitSmart AI - Demo & Presentation Script / Documentation

## 1. Concept to Implementation
**Concept:**
Managing expenses among friends and groups often leads to confusion, awkward conversations, and untracked debts. SplitSmart was conceived to eliminate this friction by providing a seamless, localized experience for Indian users (₹) to track, split, and settle shared expenses.

**Implementation:**
We evolved a prototype into a production-ready SaaS product. We replaced static data with a live, robust MySQL-backed Node.js REST API. We integrated Google Gemini AI to provide predictive financial insights and budget tracking. The frontend was built with React, Vite, and Tailwind CSS for a professional, mobile-friendly Indian fintech experience.

***

## 2. Project Overview
SplitSmart AI is an intelligent expense management and splitting application. It enables users to create groups, add expenses, split them seamlessly among members (equally or by percentage/amounts), and track real-time balances. The standout feature is its AI-driven financial insights, providing users with predictive modeling on their spending habits using Google Gemini.

***

## 3. Collaboration
**Team And their tasks:**
*(Adapt this section to your actual team members)*
- **Team Member 1 (Lead Developer / Full-Stack):** Designed the database schema, developed the REST APIs, and integrated Gemini AI.
- **Team Member 2 (Frontend Developer):** Built the React UI, implemented Tailwind CSS styling, responsive mobile views, and integrated frontend state.
- **Team Member 3 (QA & DevOps):** Wrote testing scenarios, managed GitHub repository, configured the build pipeline, and handled API testing. 

***

## 4. Techstack
- **Frontend:** React.js, Vite, Tailwind CSS, Framer Motion (for animations), Lucide React (Icons), Recharts (Data visualization).
- **Language:** TypeScript (Frontend), JavaScript (Backend), SQL.
- **Backend:** Node.js, Express.js.
- **Database (Db):** MySQL (Normalized Relational Database).
- **Cloud:** Cloudflare/Vercel (Frontend), Railway/Render (Backend Node Server) *(Adjust based on your actual deployment)*.
- **LLM:** Google Gemini AI (via `@google/genai` & `@google/generative-ai`).
- **Auth:** Google OAuth & JWT with bcryptjs for local auth.

***

## 5. Installation and Configuration
**Installation steps:**
1. Clone the repository from GitHub: `git clone <repo-url>`
2. Navigate to the project directory: `cd splitsmart-ai`
3. Install dependencies: `npm install`
4. Set up the Environment Variables:
   - Copy `.env.example` to `.env`
   - Fill in your MySQL Database credentials, JWT Secret, Google Client ID, and Gemini API Key.
5. Initialize the Database:
   - Run the SQL script located at `database/schema.sql` in your MySQL server.
6. Run the application:
   - Command: `npm run start` (Starts both the Vite React frontend on port 3000 and the Node Express server concurrently).

***

## 6. Debugging
- **Frontend:** Used React Developer Tools and browser DevTools (Console, Network tab) to track state changes and API request payloads.
- **Backend:** Used `console.log` for immediate variable inspection, Postman for isolated API endpoint testing, and monitored Node.js crash logs.
- **Database:** Used MySQL Workbench/CLI to verify data inserts, check foreign key constraints, and debug malformed queries.

***

## 7. Layout and Design
**UI Design and Screens:**
- **Dashboard:** A comprehensive view of total balance, recent activity, and AI predictive insights (charts and graphs).
- **Groups Page:** Grid layout to view groups, create new ones, and invite friends.
- **Expense Modal:** Intuitive form to add an expense, select payer, and choose split strategy (equal, exact amounts, percentages).
- **Friends & Settlements:** A clear list of who owes you and whom you owe, with a "Settle Up" action to clear debts.
- **Design System:** Dark/Light mode support, modern glassmorphism elements, vibrant but professional color palettes, fully responsive for desktop and mobile.

***

## 8. API Architecture and Design
**Architecture:**
Model-View-Controller (MVC) pattern adapted for REST APIs.
- **Client:** React SPA makes HTTP requests via Axios.
- **Router:** Express routes separate concerns (e.g., `/api/auth`, `/api/groups`, `/api/expenses`, `/api/ai`).
- **Controllers:** Business logic for handling requests, invoking AI models, or querying the DB.
- **Database:** MySQL relational tables handling Users, Groups, Expenses, Splits, and Settlements.

**UML Diagram / Flow:**
`Client (React)` <--> `REST API (Express)` <--> `MySQL (Data)`
                                     |--> `Google Gemini (AI Insights)`

***

## 9. Implementation (Feature Set)
- **User Authentication:** Email/password login and Google OAuth integration.
- **Friend Management:** Send, accept, and reject friend requests securely.
- **Group Management:** Create groups, invite peers, and manage group members with roles.
- **Expense Tracking:** Log expenses and split them automatically or manually among members.
- **Real-time Balances:** Calculates net balances to show how much is owed to whom.
- **AI Insights (Gemini):** Analyzes past spending to predict future expenses and provides personalized budget recommendations.
- **Settlement System:** Mark debts as paid to reset balances between users.

***

## 10. Solving Implementation Issues
**Backlogs (Errors) & How we fixed them:**
- *Error:* Unhandled Promise Rejections in async Express routes.
  - *Fix:* Wrapped controller functions in `try-catch` blocks and implemented a global error-handling middleware.
- *Error:* MySQL Foreign Key constraint failures during user deletion.
  - *Fix:* Added `ON DELETE CASCADE` to schema associations (like `expense_splits`, `group_members`) to automatically clean up orphaned records.
- *Error:* Supabase to MySQL Migration complexities.
  - *Fix:* Rewrote standard database calls to use `mysql2` parameterized queries to prevent SQL injection and map correctly.

***

## 11. Source Code Management
- Code is hosted on **GitHub**.
- Implemented Git branching strategies (`main`, `dev`, `feature/authentication`, `bugfix/ui-glitch`).
- Pull requests were utilized for code review before merging into the main branch.

***

## 12. DevSecOps
- **Security:** Helmet for securing Express HTTP headers, Express-Rate-Limit for brute force protection, CORS for restricting origin access.
- **CI/CD:** Automated standard deployments utilizing GitHub Actions or connected deployment services (Vercel/Render) executing `npm run build` on push to the `main` branch.

***

## 13. Progress (Phases)
1. **Phase 1: Planning & Design:** Prototyping UX/UI, DB schema design, tech stack selection.
2. **Phase 2: Backend & Database:** Setting up MySQL, creating Express routes, authentication.
3. **Phase 3: Frontend Integration:** React scaffolding, building views, integrating APIs.
4. **Phase 4: AI & Finishing:** Integrating Google Gemini, polishing the UI, handling edge cases.
5. **Phase 5: Testing & Deployment:** Manual testing, fixing bugs, deploying to production.

***

## 14. Developer Documentation
**Developer Notes:**
- Code formatting and linting are strictly enforced via TypeScript compiler (`tsc --noEmit`).
- All API payloads must be validated using `zod` before hitting the database.
- Use `axios` interceptors to attach the JWT token to out-going requests from the React client.
- The entry point for the backend logic is `server/index.js`, which mounts routes from the `server/routes` folder.

***

## 15. User Documentation
1. **Sign Up / Login:** Register a new account or sign in with Google.
2. **Add Friends:** Search for users by their unique ID/Email and send a request.
3. **Create a Group:** Make a group (e.g., "Goa Trip"), and invite your friends to it.
4. **Add Expenses:** Click the "Add Expense" button, enter the amount, select who paid, and how it is split.
5. **Insights:** Visit the Dashboard to see your AI-generated financial insights and predictions based on your spending.
6. **Settle Up:** Go to the Friends tab, see your balances, and click "Settle Up" to record a payment.

***

## 16. Testing
- **Unit Testing:** Validated core arithmetic logic for the expense splitting algorithm in isolation.
- **API Testing:** Verified endpoint success/fail cases (200, 401, 500 status codes) using Postman.
- **Test Cases (Manual):**
  - *Test 1:* User registers successfully with strong password.
  - *Test 2:* User creates a group and adds 2 friends.
  - *Test 3:* User adds an expense of ₹300 split equally. Expected result: other two members owe ₹100 each.
  - *Test 4:* Settle up ₹100. Expected result: Balance between the two users becomes ₹0.

***

## 17. Security
- **Authentication:** Passwords are mathematically hashed using `bcryptjs`. Never stored in plaintext.
- **Authorization:** JSON Web Tokens (JWT) issued upon login to verify user identity on protected routes.
- **Data Protection:** Prepared SQL statements (`?` parameters via `mysql2`) are used exclusively to prevent SQL Injection attacks.
- **Network Security:** APIs are guarded using `cors`, `helmet`, and an API rate limiter to prevent DDoS.

***

## 18. Deployment
- **Database:** Hosted on a managed MySQL service (e.g., Aiven, AWS RDS, PlanetScale).
- **Backend:** Node server hosted on Render / Railway. Environment variables set up directly in the deployment dashboard.
- **Frontend:** Built via `npm run build` using Vite, and static files hosted on Vercel or Cloudflare Pages.

---

# Demo Script / Presentation Flow

1. **Introduction:** Introduce the team and present the core problem: "Managing shared expenses is broken and awkward."
2. **The Solution (Concept):** Introduce SplitSmart AI, focusing on the localized Indian context (₹) and the power of AI.
3. **UI Walkthrough (Layout & Design):** Show the clean, modern dashboard. Highlight the responsiveness.
4. **Live Demonstration (Implementation):**
   - *Action 1:* Create a new group called "Weekend Getaway".
   - *Action 2:* Add two friends to the group.
   - *Action 3:* Add a lunch expense of ₹1500, split unevenly.
   - *Action 4:* Show how balances instantly update in the background.
5. **The 'Wow' Factor (AI Integration):** Navigate to the Insights tab and demonstrate the Gemini AI predictive budget and spending suggestions.
6. **Under the Hood (Techstack & Architecture):** Briefly share the React + Node + MySQL architecture and mention the challenge of migrating from Supabase to raw MySQL.
7. **Wrap-up (Progress & Future):** Summarize what was achieved in the phases and outline a potential future feature (e.g., UPI payment integration).
8. **Q&A:** Open the floor for questions regarding testing, DevSecOps, or specific code implementation details.
