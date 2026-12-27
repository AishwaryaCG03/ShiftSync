# **ShiftSync**

**Employee scheduling and shift replacement for support teams**

[Aishwarya C G](https://github.com/AishwaryaCG03) · [GitHub repository](https://github.com/AishwaryaCG03/ShiftSync)

[Overview](#1-project-name-and-description) · [Features](#2-features-and-functionality) · [Tech stack](#3-technologies-used) · [Architecture](#4-application-architecture) · [Setup](#5-setup-and-installation-instructions) · [Run](#6-instructions-to-run-the-application) · [Screenshots](#7-screenshots-and-short-demonstration) · [AI experience](#8-ai-development-experience-with-code0) · [Code0 tasks](#9-specific-development-tasks-completed-with-code0)

## **1. Project name and description**

**ShiftSync** is a full-stack MERN application that helps managers plan weekly shifts and employees find cover when they cannot attend a shift.

A free slot on a calendar tells only part of the story. A colleague may lack a required skill, have just finished a night shift or be close to their weekly limit. ShiftSync checks these conditions before offering the shift and checks them again before a manager approves the change.

**The original employee remains responsible for the shift until the manager approves the transfer.** If the request is rejected or no eligible colleague can cover it, the original assignment stays in place.

## **2. Features and functionality**

| Workflow | Manager | Employee |
| --- | --- | --- |
| **Accounts** | Create employee profiles and set skills and weekly hour limits. | Change a temporary password on first sign-in and review profile details. |
| **Scheduling** | Assign, edit and cancel shifts on a weekly calendar. | View assigned shifts and record unavailable dates or times. |
| **Replacement** | Review accepted requests and approve or reject transfers. | Request normal or emergency cover, respond to offers and track decisions. |
| **Updates** | Review team activity and compare scheduled hours with capacity. | Check notifications for shift changes and replacement decisions. |

### **Authentication and access**

Managers and employees have separate workspaces. Employees must replace their temporary password at first sign-in. Managers can search, filter, edit, deactivate and reactivate employee records. The API enforces role permissions and invalidates existing sessions after logout, a password change or account deactivation.

### **Shift replacement workflow**

1. **Check eligibility.** Exclude the current assignee, inactive employees and anyone outside the required department. Candidates must have every required skill, be available for the full shift and meet the overlap, rest and weekly hours rules.
2. **Rank eligible employees.** Prefer the lowest projected percentage of weekly hours used. Break ties using fewer accepted replacements in the previous 30 days, then employee ID.
3. **Offer the shift.** A normal request goes to one candidate at a time. If they decline, the next eligible candidate gets the offer. An emergency request goes to all eligible candidates. The first valid acceptance moves it to manager review.
4. **Check again before transfer.** A candidate's schedule may have changed since acceptance. The manager's approval triggers a fresh eligibility check. A rejection or a request with no match leaves the existing assignment in place.

### **Example of a normal replacement request**

Rahul needs cover for an eight-hour shift that requires **Networking** and **Linux**. Each candidate has a 40-hour weekly limit. Assume everyone is available and meets the rest requirements.

| Candidate | Skills | Hours already assigned | Workload after transfer | Decision |
| --- | --- | ---: | ---: | --- |
| Nisha | Networking, Linux | 0 | **8 / 40 (20%)** | First offer |
| Sneha | Networking, Linux, SQL | 8 | **16 / 40 (40%)** | Next if Nisha declines |
| Priya | Networking, SQL | 0 | — | Missing Linux |

Nisha and Priya both have an empty schedule. Only Nisha meets both skill requirements. Sneha qualifies too, but taking the shift would use twice as much of her weekly capacity as it would for Nisha.

### **Scheduling rules**

- All displayed times use **Asia/Kolkata**. Timestamps are stored in UTC. Weeks run Monday through Sunday.
- Morning runs from 06:00 to 14:00, afternoon from 14:00 to 22:00 and night from 22:00 to 06:00 the following day. Managers can also enter custom times.
- Employees are available by default unless an unavailability record or another scheduling rule blocks the assignment. Recording an absence does not automatically cancel an existing shift.
- The default rest period is eight hours. Cancelled shifts contribute zero hours. A Sunday night shift contributes two hours to the current week and six to the next.

## **3. Technologies used**

| Layer | Tools |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router, Axios |
| Charts and icons | Recharts, Lucide React |
| Backend | Node.js, Express.js, Express Validator |
| Database | MongoDB Atlas, Mongoose |
| Authentication | bcryptjs, JWT in HTTP-only cookies, CSRF checks, login rate limiting |
| Tests | Jest, Supertest, mongodb-memory-server |
| Development | npm workspaces, concurrently, Git, VS Code, Code0 with Codex |

## **4. Application architecture**

```mermaid
flowchart TD
    A["React manager and employee screens"] --> B["Axios API client"]
    B --> C["Express routes and middleware"]
    C --> D["Controllers and input validation"]
    D --> E["Scheduling and replacement services"]
    D --> F["Authentication and employee services"]
    E --> G["Mongoose models"]
    F --> G
    G --> H[("MongoDB Atlas")]
```

The React client handles navigation and forms. Express checks identity, permissions and request data. The scheduling services share eligibility rules across direct assignments and replacements. MongoDB stores users, shifts, unavailability, replacement requests, notifications and activity records.

| Path | Responsibility |
| --- | --- |
| `client/src/` | Screens, shared components, routing and API calls |
| `server/src/routes/` and `controllers/` | HTTP endpoints and request handling |
| `server/src/middleware/` | Access checks, validation and error handling |
| `server/src/services/` | Business rules and workflow decisions |
| `server/src/models/` | MongoDB schemas |
| `server/src/scripts/` | Initial manager setup |
| `server/tests/` | Isolated API and scheduling tests |

## **5. Setup and installation instructions**

### **5.1 Install prerequisites**

Use Git, Node.js with npm, and a MongoDB Atlas cluster. The development environment used Node.js 24 and npm 11. Create a database user for the application, allow your current IP in Atlas and copy the Node.js connection string. Use a separate database for local development.

### **5.2 Clone and install**

Run from a terminal in the directory where you want to keep the project.

```sh
git clone https://github.com/AishwaryaCG03/ShiftSync.git
cd ShiftSync
npm install
```

The root installation covers both workspaces. In Windows PowerShell, use `npm.cmd` in place of `npm` if PowerShell blocks the npm script.

### **5.3 Configure the environment**

For a fresh checkout, copy the templates once. Keep any existing local configuration.

**Windows PowerShell**

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

**macOS or Linux**

```sh
cp server/.env.example server/.env
cp client/.env.example client/.env
```

In `client/.env`, set the public API address.

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api
```

In `server/.env`, use the following local settings. Replace every value enclosed in angle brackets. Keep the actual Atlas hostname and query options from your connection string. Use `shiftsync` as the database name.

```dotenv
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=<your Atlas connection string>
JWT_SECRET=<first random value>
JWT_EXPIRES_IN=1d
CSRF_COOKIE_SECRET=<second random value>
AUTH_COOKIE_MAX_AGE_MS=86400000
AUTH_COOKIE_SAME_SITE=lax
AUTH_RATE_LIMIT_WINDOW_MS=900000
AUTH_RATE_LIMIT_MAX=10
MINIMUM_REST_HOURS=8

INITIAL_MANAGER_NAME="Demo Manager"
INITIAL_MANAGER_EMAIL=manager@shiftsync.example
INITIAL_MANAGER_PASSWORD="<unique manager password>"
INITIAL_MANAGER_EMPLOYEE_ID=MGR001
INITIAL_MANAGER_DEPARTMENT="IT Support"
INITIAL_MANAGER_DESIGNATION="Operations Manager"
```

Run the following command twice. Use a different output for each secret.

```sh
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

Keep credentials in the local server environment. Never commit real `.env` files or put secrets in `VITE_` variables.

## **6. Instructions to run the application**

### **Start the application**

From the repository root, create the first manager and start both services.

```sh
npm run seed:manager
npm run dev
```

The seed command needs a working database connection. Running it again leaves an existing manager's credentials unchanged. There is no public manager registration page.

| Open | What to check |
| --- | --- |
| [Service status](http://localhost:5173/status) | API reachable and database connected |
| [Sign in](http://localhost:5173/login) | Use the email and password supplied when the manager was created |
| [API health](http://localhost:5000/api/health) | HTTP 200 when connected or 503 when database access is unavailable |

If the API is reachable but the database is disconnected, check the Atlas IP access list, database user credentials and `MONGODB_URI`. Restart the development server after changing environment variables.

### **Run tests and build the client**

Run from the repository root.

```sh
npm run test
npm run build
```

The backend tests use an isolated MongoDB test environment. The initial run may need internet access to download the MongoDB test binary. The build command creates the Vite production bundle.

| Check | Latest recorded result |
| --- | --- |
| Automated tests reported by Code0 | 3 suites passed, 24 tests passed, 0 failures |
| Production build | The latest recorded attempt stopped with a directory access error while loading the Vite configuration. A successful rerun is still unconfirmed. |

### **Scope and verification**

- The scheduler uses Asia/Kolkata for all shifts. Each replacement transfers a single shift. Two-way exchanges are outside the current scope.
- To check the full workflow, compare the same week in the calendar and workload chart before and after approval. Check notification delivery in each account. The last recorded test run does not establish that every browser interaction passed.

## **7. Screenshots and short demonstration**

### **7.1 Sign-in page**

Managers and employees sign in with their assigned credentials.

![Sign-in page](screenshots/login.png)

### **7.2 Manager dashboard**

The manager can open employee records, the team schedule and replacement approvals from one workspace.

![Manager dashboard](screenshots/manager-dashboard.png)

### **7.3 Employee management**

Managers maintain employee IDs, departments, skills and weekly hour limits.

![Employee management](screenshots/employees.png)

### **7.4 Team schedule**

The weekly calendar groups assigned shifts by day. Use the week arrows to find future assignments.

![Team schedule](screenshots/team-schedule.png)

### **7.5 Employee dashboard**

Employees can review their own schedule and access their replacement requests.

![Employee dashboard](screenshots/employee-dashboard.png)

### **7.6 Requesting a replacement**

The assigned employee chooses an upcoming shift and requests cover.

![Requesting a replacement](screenshots/replacement-request.png)

### **7.7 Incoming replacement requests**

An eligible colleague reviews the offer and can accept or decline it. Acceptance sends the request to the manager for review.

![Incoming replacement requests](screenshots/incoming-request.png)

### **7.8 Workload analytics**

The chart compares scheduled hours with each employee’s weekly capacity.

![Workload analytics](screenshots/analytics.png)

### **7.9 Notifications**

The inbox lists schedule and replacement updates and lets the user mark them as read.

![Notifications](screenshots/notifications.png)

### **7.10 Short demonstration**

Use a future Monday in an otherwise empty week. Create the following active employees in **IT Support**, each with a 40-hour weekly limit. Use fictional email addresses and separate temporary passwords.

| Employee | ID | Skills | Initial schedule |
| --- | --- | --- | --- |
| Rahul Sharma | EMP001 | Networking, Linux | Monday morning |
| Priya Rao | EMP002 | Networking, SQL | No shifts |
| Nisha Patel | EMP003 | Networking, Linux | No shifts |
| Sneha Reddy | EMP005 | Networking, Linux, SQL | Tuesday afternoon |

1. **Manager** — Open **Team Schedule** and assign the two shifts above. Set the required skills for Rahul's shift to `Networking, Linux` and Sneha's to `SQL`. Use Bangalore as the location.
2. **Rahul** — Complete the first-login password change, open **My Schedule**, select Monday morning and request a **Normal** replacement.
3. **Check the first offer** — With the schedules above, Nisha should receive the normal request first. See the candidate comparison in section 2.
4. **Nisha** — Sign in, complete the password change if prompted, then open **Incoming Requests** and accept. Rahul should still own the shift.
5. **Manager** — Open **Replacement Approvals**, review the details and approve. Check the same week in **Team Schedule**. Monday morning should now belong to Nisha.
6. **Verify the totals** — Rahul should have zero scheduled hours, Nisha eight and Sneha eight. Total team hours should stay at 16.

For a second test, repeat with a new future week and have Nisha decline. The normal request should move to Sneha.

## **8. AI development experience with Code0**

I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) with Codex as the coding provider. I described the workflows, reviewed the proposed changes and tried the application from both manager and employee accounts. Testing the screens helped me spot issues that the automated results alone did not reveal.

I worked in stages, starting with the API and database connection, then adding account access and scheduling. I compared the generated behaviour with what I could see in the browser and terminal. For example, an empty calendar initially suggested that a shift had failed to save. An overlap warning on my second attempt led me to check the selected week before creating another shift.

ShiftSync uses explicit scheduling rules to rank candidates. Code0 helped me develop the application. The replacement workflow runs without an external AI service.

## **9. Specific development tasks completed with Code0**

### **9.1 MERN setup**

- **How Code0 helped** — Created the workspaces, Express health route and React status page.
- **What I independently verified** — When installation stalled, I ran the install, test and build commands in PowerShell and opened the status page.
- **Final outcome** — The initial build passed. The page correctly distinguished a reachable API from a disconnected database.

### **9.2 Manager sign-in**

- **How Code0 helped** — Added the manager seed script and database connection handling.
- **What I independently verified** — I checked whether Node could load the MongoDB URI and ran the seed command again after connectivity returned.
- **Final outcome** — The script found the existing manager without changing credentials. I signed in successfully.

### **9.3 Employee accounts**

- **How Code0 helped** — Built the manager's employee form and role-specific pages.
- **What I independently verified** — I created a sample employee, signed in as that employee and compared the profile with the assigned ID, department and skills.
- **Final outcome** — The employee workspace displayed the saved profile details.

### **9.4 Weekly scheduling**

- **How Code0 helped** — Added shift creation, overlap checks and the weekly calendar.
- **What I independently verified** — I tried the same time twice, moved to the following week and inspected the saved shifts.
- **Final outcome** — The duplicate attempt triggered an overlap warning. I found that the calendar needed clearer dates and employee names.
