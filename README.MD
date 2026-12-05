

## Contact Management App

This Contact Management application utilizes a range of technologies to facilitate comprehensive contact management, CRUD operations, user authentication, and authorization:

1. **Node.js**: A JavaScript runtime used for building scalable network applications.
2. **Express.js**: A web application framework for Node.js used for building APIs and web applications.
3. **Thunder Client**: An extension for Visual Studio Code used for testing and managing RESTful APIs.
4. **MongoDB**: A NoSQL database used for storing contact information.
5. **Mongoose**: An Object Data Modeling (ODM) library for MongoDB and Node.js, aiding in defining schemas and models for contact data.
6. **REST APIs**: Utilized for communication between the frontend and backend, providing a standard way of accessing and manipulating contact data over HTTP.

### Functionality:

- **CRUD Operations**: Implementing Create, Read, Update, and Delete operations for managing contacts.
- **User Authentication**: Incorporating authentication mechanisms to verify and validate user identities before granting access to the application.
- **User Authorization**: Ensuring authenticated users have appropriate permissions to access and modify contacts based on predefined roles or privileges.

These technologies and functionalities collectively enable the app to efficiently manage contacts while maintaining secure access and control over user interactions through proper authentication and authorization mechanisms.
---

## Frontend (`client/`)

A React + TypeScript + Vite single-page app for the API above, with a dark midnight-navy and teal design that works on phones, tablets and desktops.

**Features**

- Sign up and sign in (JWT stored locally; you're signed out automatically when the 15‑minute token expires, with a live countdown in the header)
- Forgot-password emails with a 30-minute, single-use reset link. Resetting a password signs out existing sessions.
- Contacts as cards or a table, with instant search (name, email or phone, with highlighted matches) and sorting
- Add, edit and delete contacts in modals with inline validation and a live avatar preview
- One-click copy, `mailto:` and `tel:` links, CSV export of the current view
- Stats strip (total contacts, added this week, email domains), skeleton loading, empty states and toasts
- Keyboard shortcuts: `/` to search, `N` for a new contact, `Esc` to close dialogs

### Run locally

```bash
# 1. Backend (from the repo root)
cp .env.example .env        # fill in CONNECTION_STRING and ACCESS_TOKEN_SECRET
npm install
npm run dev                 # http://localhost:5000

# 2. Frontend (second terminal)
cd client
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :5000)
```

### Password reset email

Set `APP_URL` to the public frontend URL and configure `SMTP_HOST`, `SMTP_PORT`, and `SMTP_FROM` in the backend `.env`. Set `SMTP_USER` and `SMTP_PASS` when your SMTP server requires authentication. In production, use an HTTPS `APP_URL` and an SMTP relay that supports TLS. See `.env.example` for the full list.

To test locally without SMTP, set `PASSWORD_RESET_LOG_LINK=true` in the backend `.env`, restart the backend, then use **Forgot password?** on the sign-in page with a registered email. Open the link printed in the backend terminal. This option is disabled under `NODE_ENV=production`.

### Deploy

**One server (simplest):** run `npm run build` at the repo root, then `npm start`. Express serves `client/dist` alongside the API, so no CORS setup is needed (works on Render, Railway, etc.).

**Separate hosting:** deploy `client/` to Vercel/Netlify with `VITE_API_URL=https://your-api.example.com`, and set `CORS_ORIGIN=https://your-frontend.example.com` on the backend.

### Backend fixes made alongside the frontend

- Missing `Authorization` header now returns 401 instead of hanging the request
- Error handler sends exactly one response (it fell through every `case` before) and returns 500 for unexpected errors such as a malformed id
- Register no longer sends a second response after creating the user
- Missing contact fields return 400 (was 404); viewing another user's contact returns 403; updates can only change `name`, `email` and `phone`
- Added `cors` (configurable through `CORS_ORIGIN`) and stopped logging password hashes
