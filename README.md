ShiftSync

Employee scheduling and shift replacement for support teams

Features · Architecture · Setup · Run locally · Demo · Code0 experience · Testing

Project overview

When an employee needs time off, a manager has to find someone with the right skills, check their schedule and confirm that they can cover the shift. A colleague who appears free might already be close to their weekly limit or have a night shift ending just a few hours earlier.

ShiftSync brings those checks into one workflow. An employee requests cover for an upcoming shift, a colleague accepts the offer, and a manager reviews the transfer. The original employee stays assigned until the manager approves the replacement.

Features

Managers

Employees

Create employee accounts and maintain skills, designations and weekly hour limits

Sign in with a temporary password and change it on first use

Assign, edit and cancel shifts in a weekly calendar

View personal shifts and record unavailable dates or time ranges

Review proposed replacements and approve or reject transfers

Request normal or emergency cover and track request status

Review scheduled hours and team activity

Accept or decline offers and check notifications

How matching works

Check eligibility. Exclude the current assignee, inactive employees and anyone outside the required department. Candidates must have every required skill, be available for the full shift and meet the overlap, rest and weekly hours rules.

Rank eligible employees. Prefer the lowest projected percentage of weekly hours used. Break ties using fewer accepted replacements in the previous 30 days, then employee ID.

Offer the shift. A normal request goes to one candidate at a time. If they decline, the next eligible candidate gets the offer. An emergency request goes to all eligible candidates. The first valid acceptance moves it to manager review.

Check again before transfer. A candidate's schedule may have changed since acceptance. The manager's approval triggers a fresh eligibility check. A rejection or a request with no match leaves the existing assignment in place.

The matching rules use schedule data directly. They require no external AI service.

Scheduling rules

All displayed times use Asia/Kolkata. Timestamps are stored in UTC. Weeks run Monday through Sunday.

Morning runs from 06:00 to 14:00, afternoon from 14:00 to 22:00 and night from 22:00 to 06:00 the following day. Managers can also enter custom times.

Employees are available by default unless an unavailability record or another scheduling rule blocks the assignment. Recording an absence does not automatically cancel an existing shift.

The default rest period is eight hours. Cancelled shifts contribute zero hours. A Sunday night shift contributes two hours to the current week and six to the next.

Technologies

Layer

Tools

Frontend

React, Vite, Tailwind CSS, React Router, Axios

Charts and icons

Recharts, Lucide React

Backend

Node.js, Express.js, Express Validator

Database

MongoDB Atlas, Mongoose

Authentication

bcryptjs, JWT in HTTP-only cookies, CSRF checks, login rate limiting

Tests

Jest, Supertest, mongodb-memory-server

Development

npm workspaces, concurrently, Git, VS Code, Code0 with Codex

Architecture

flowchart TD
    A["React manager and employee screens"] --> B["Axios API client"]
    B --> C["Express routes and middleware"]
    C --> D["Controllers and input validation"]
    D --> E["Scheduling and replacement services"]
    D --> F["Authentication and employee services"]
    E --> G["Mongoose models"]
    F --> G
    G --> H[("MongoDB Atlas")]

The React client handles navigation and forms. Express checks identity, permissions and request data. The scheduling services share eligibility rules across direct assignments and replacements. MongoDB stores users, shifts, unavailability, replacement requests, notifications and activity records.

Path

Responsibility

client/src/

Screens, shared components, routing and API calls

server/src/routes/ and controllers/

HTTP endpoints and request handling

server/src/middleware/

Access checks, validation and error handling

server/src/services/

Business rules and workflow decisions

server/src/models/

MongoDB schemas

server/src/scripts/

Initial manager setup

server/tests/

Isolated API and scheduling tests

Setup

1. Install prerequisites

Use Git, Node.js with npm, and a MongoDB Atlas cluster. The development environment used Node.js 24 and npm 11. Create a database user for the application, allow your current IP in Atlas and copy the Node.js connection string. Use a separate database for local development.

2. Clone and install

Run from a terminal in the directory where you want to keep the project.

git clone https://github.com/AishwaryaCG03/ShiftSync.git
cd ShiftSync
npm install

The root installation covers both workspaces. In Windows PowerShell, use npm.cmd in place of npm if PowerShell blocks the npm script.

3. Configure the environment

For a fresh checkout, copy the templates once. Keep any existing local configuration.

Windows PowerShell

Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env

macOS or Linux

cp server/.env.example server/.env
cp client/.env.example client/.env

In client/.env, set the public API address.

VITE_API_BASE_URL=http://localhost:5000/api

In server/.env, use the following local settings. Replace every value enclosed in angle brackets. Keep the actual Atlas hostname and query options from your connection string. Use shiftsync as the database name.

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

Run the following command twice. Use a different output for each secret.

node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"

Keep credentials in the local server environment. Never commit real .env files or put secrets in VITE_ variables.

Run locally

From the repository root, create the first manager and start both services.

npm run seed:manager
npm run dev

The seed command needs a working database connection. Running it again leaves an existing manager's credentials unchanged. There is no public manager registration page.

Open

What to check

Service status

API reachable and database connected

Sign in

Use the email and password supplied when the manager was created

API health

HTTP 200 when connected or 503 when database access is unavailable

If the API is reachable but the database is disconnected, check the Atlas IP access list, database user credentials and MONGODB_URI. Restart the development server after changing environment variables.

Demo

Cover a morning shift

Use a future Monday in an otherwise empty week. Create the following active employees in IT Support, each with a 40-hour weekly limit. Use fictional email addresses and separate temporary passwords.

Employee

ID

Skills

Initial schedule

Rahul Sharma

EMP001

Networking, Linux

Monday morning

Priya Rao

EMP002

Networking, SQL

No shifts

Nisha Patel

EMP003

Networking, Linux

No shifts

Sneha Reddy

EMP005

Networking, Linux, SQL

Tuesday afternoon

Manager — Open Team Schedule and assign the two shifts above. Set Rahul's required skills to Networking, Linux and Sneha's to SQL. Use Bangalore as the location.

Rahul — Complete the first-login password change, open My Schedule, select Monday morning and request a Normal replacement.

Check the recommendation — Priya lacks Linux. Nisha would use 8 of 40 hours (20%). Sneha would use 16 of 40 hours (40%). With no other conflicts, Nisha should receive the first offer.

Nisha — Sign in, complete the password change if prompted, then open Incoming Requests and accept. Rahul should still own the shift.

Manager — Open Replacement Approvals, review the details and approve. Check the same week in Team Schedule. Monday morning should now belong to Nisha.

Verify the totals — Rahul should have zero scheduled hours, Nisha eight and Sneha eight. Total team hours should stay at 16.

For a second test, repeat with a new future week and have Nisha decline. The normal request should move to Sneha.

## Application Screenshots

### 1. Login Page
Secure authentication for Managers and Employees.

![Login Page](screenshots/login.png)

### 2. Manager Dashboard
An overview of workforce management and scheduling activities.

![Manager Dashboard](screenshots/manager-dashboard.png)

### 3. Employee Management
Manage employee profiles, skills, departments and account status.

![Employee Management](screenshots/employees.png)

### 4. Employee Dashboard
Personal workspace for employees to manage their shifts and availability.

![Employee Dashboard](screenshots/employee-dashboard.png)

### 5. Team Schedule
Weekly shift scheduling with employee assignments and shift details.

![Team Schedule](screenshots/team-schedule.png)

### 6. Shift Replacement Request
Employees can request replacements for their assigned shifts.

![Replacement Request](screenshots/replacement-request.png)

### 7. Incoming Replacement Requests
Eligible employees can review and respond to replacement requests.

![Incoming Requests](screenshots/incoming-request.png)

### 8. Workload Analytics
Visual representation of employee workload and weekly capacity.

![Workload Analytics](screenshots/analytics.png)

### 9. Notifications
In-app notifications for scheduling and replacement updates.

![Notifications](screenshots/notifications.png)

Code0 experience

I used the Code0 VS Code extension with Codex as the coding provider. I described the workflows, reviewed the proposed changes and tried the application from both manager and employee accounts. Testing the screens helped me spot issues that the automated results alone did not reveal.

Four development activities

Task

How Code0 helped

What I independently checked

Outcome

MERN setup

Created the workspaces, Express health route and React status page.

When installation stalled, I ran the install, test and build commands in PowerShell and opened the status page.

The initial build passed. The page correctly distinguished a reachable API from a disconnected database.

Manager sign-in

Added the manager seed script and database connection handling.

I checked whether Node could load the MongoDB URI and ran the seed command again after connectivity returned.

The script found the existing manager without changing credentials. I signed in successfully.

Employee accounts

Built the manager's employee form and role-specific pages.

I created a sample employee, signed in as that employee and compared the profile with the assigned ID, department and skills.

The employee workspace displayed the saved profile details.

Weekly scheduling

Added shift creation, overlap checks and the weekly calendar.

I tried the same time twice, moved to the following week and inspected the saved shifts.

The duplicate attempt triggered an overlap warning. I found that the calendar needed clearer dates and employee names.

Testing

Run from the repository root.

npm run test
npm run build

The backend tests use an isolated MongoDB test environment. The initial run may need internet access to download the MongoDB test binary. The build command creates the Vite production bundle.

Check

Latest recorded result

Automated tests reported by Code0

3 suites passed, 24 tests passed, 0 failures

Production build

The latest recorded attempt stopped with a directory access error while loading the Vite configuration. A successful rerun is still unconfirmed.

Known limitations

The scheduling policy uses one time zone, Asia/Kolkata. A replacement transfers one shift. Two-way shift exchanges are outside the current scope.

Notifications refresh periodically, so an update may take a short time to appear.

The final browser checks for employee names on shift cards, request history, workload charts and notification delivery are still pending. Use the demo above to check the same scheduling week before and after approval.

Author

Aishwarya C G
B.E. Computer Science and Engineering
Dayananda Sagar Academy of Technology and Management, Bengaluru
GitHub · ShiftSync repository