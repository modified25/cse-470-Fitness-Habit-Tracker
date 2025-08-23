# MERN Fitness Habit Tracker Setup

## 1. Create Project Folders
```bash
mkdir "470 Project"
cd "470 Project"
mkdir backend
npx create-react-app frontend
```

## 2. Initialize Backend
```bash
cd backend
npm init -y
npm install express mongoose dotenv cors
npm install --save-dev nodemon
```

## 3. Initialize Frontend
```bash
cd ../frontend
npm install axios react-router-dom
```

## 4. Suggested Folder Structure

```
470 Project/
│
├── backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── config/
│   ├── app.js
│   └── .env
│
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── pages/
    │   ├── App.js
    │   └── index.js
    └── package.json
```

## 5. Start Development Servers

- **Backend**: `cd backend && npx nodemon app.js`
- **Frontend**: `cd frontend && npm start`
