# Intern Portal

A web app for tracking intern attendance, work updates and leave.

## Features

**Interns**
- Log in and mark attendance (2 PM to 7 PM) with a work update
- Mark a missed day on the next working day (3 times in 30 days)
- View monthly attendance and internship progress graphs
- Apply for leave, check its status or cancel it
- View personal details and change password

**Admin**
- View all interns, their attendance and work updates
- Approve or reject leave

## Built with
React (Vite), Node.js, Express, SQLite

## How to run
You need Node.js 22 or newer.

Terminal 1:

    cd backend
    npm install

Create a file `backend/.env` containing:

    JWT_SECRET=any-long-random-text

Then run:

    npm run db:setup
    node --env-file=.env server.js

Terminal 2:

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173

`npm run db:setup` erases the database and creates fresh demo data.

## Demo logins

| Role   | Email                | Password   |
|--------|----------------------|------------|
| Admin  | admin@noqs.test      | Admin@123  |
| Intern | asha.rao@interns.test | Intern@123 |

## Not included yet
- Public holidays
- Adding new interns from the admin page