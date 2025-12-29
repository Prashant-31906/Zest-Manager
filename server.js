const express = require('express');
const dotenv = require('dotenv');
const path = require('path');
const connectDB = require('./config/db');
const session = require('express-session');
const passport = require('passport');
const MongoStore = require('connect-mongo');

// Load config
dotenv.config({ path: './.env' });

// Passport config
require('./config/passport-config')(passport);

// Connect to Database
connectDB();

const app = express();

// Body Parser Middleware (To read req.body)
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// EJS View Engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Static Folder (Jahan humara output.css aur uploads folder hai)
app.use(express.static(path.join(__dirname, 'public')));

// Express Session Middleware
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: process.env.MONGO_URI })
}));

// Passport Middleware
app.use(passport.initialize());
app.use(passport.session());

// --- ROUTES ---
// Sahi order mein load karna zaroori hai

// 1. Public routes (/, /register, /upload-track)
app.use('/', require('./routes/public'));

// 2. Naya ID Card route (/generate-id, /id-card/:id)
app.use('/', require('./routes/id')); 

// 3. NAYA AUTH ROUTE (Yeh missing tha)
app.use('/auth', require('./routes/auth')); 

// 4. Admin/Committee routes (/dashboard, /manage-users, etc.)
// Yeh aakhri mein aayega
app.use('/', require('./routes/index')); 

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Go to ${process.env.BASE_URL}`);
});