const express = require('express');
const session = require('express-session');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');

const app = express();
const hashPassword = promisify(scrypt);

// Read the email and password fields submitted by the HTML forms.
app.use(express.urlencoded({ extended: false, limit: '8kb' }));

// Remember the signed-in user during this local demo.
app.use(session({
  name: 'savebite.sid',
  secret: randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 1000
  }
}));

// Open the same SQLite file that holds your existing accounts.
const db = new DatabaseSync(path.join(__dirname, 'savebite.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL
  )
`);

const addUser = db.prepare(`
  INSERT INTO users (email, password_hash, salt)
  VALUES (?, ?, ?)
  ON CONFLICT(email) DO NOTHING
`);

const findUser = db.prepare(
  'SELECT id, password_hash, salt FROM users WHERE email = ?'
);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// These files are available before sign-in. The dashboard has its own route.
const publicFiles = [
  'index.html',
  'signin.html',
  'signup.html',
  'style.css',
  'common.css',
  'common.js',
  'savebite-food.png',
  'savebite-hero.png'
];

for (const file of publicFiles) {
  app.get(`/${file}`, (req, res) => {
    res.sendFile(path.join(__dirname, file));
  });
}

app.post('/signup', async (req, res) => {
  const { email, password } = req.body ?? {};
  const accountEmail = typeof email === 'string'
    ? email.trim().toLowerCase()
    : '';

  // Check the form on the server before saving the account.
  if (
    accountEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(accountEmail) ||
    typeof password !== 'string' ||
    password.length < 10 ||
    password.length > 128
  ) {
    return res.status(400).send(
      'Enter a valid email and a password of 10 to 128 characters. ' +
      '<a href="/signup.html">Try again</a>.'
    );
  }

  // Save a password hash and a random salt for future sign-in checks.
  const salt = randomBytes(16).toString('hex');
  const hash = await hashPassword(password, salt, 64);
  const result = addUser.run(accountEmail, hash.toString('hex'), salt);

  if (result.changes === 0) {
    return res.status(409).send(
      'That email already has an account. <a href="/signin.html">Go to sign in</a>.'
    );
  }

  res.redirect(303, '/signin.html');
});

app.post('/signin', async (req, res, next) => {
  const { email, password } = req.body ?? {};
  const accountEmail = typeof email === 'string'
    ? email.trim().toLowerCase()
    : '';

  const failedMessage =
    'Email or password is incorrect. <a href="/signin.html">Try again</a>.';

  if (
    !accountEmail ||
    typeof password !== 'string' ||
    password.length < 10 ||
    password.length > 128
  ) {
    return res.status(401).send(failedMessage);
  }

  const user = findUser.get(accountEmail);

  // Recreate the hash using the salt saved for this account.
  const enteredHash = await hashPassword(
    password, user ? user.salt : 'savebite-local-test-salt', 64
  );

  if (
    !user ||
    !timingSafeEqual(enteredHash, Buffer.from(user.password_hash, 'hex'))
  ) {
    return res.status(401).send(failedMessage);
  }

  // Start a fresh session and remember the user's ID.
  req.session.regenerate(error => {
    if (error) return next(error);

    req.session.userId = user.id;

    req.session.save(error => {
      if (error) return next(error);
      res.redirect(303, '/dashboard');
    });
  });
});

// Check the session before sending the private page.
app.get('/dashboard', (req, res) => {
  res.set('Cache-Control', 'no-store');

  if (!req.session.userId) {
    return res.redirect('/signin.html');
  }

  res.sendFile(path.join(__dirname, 'dashboard.html'));
});

// End the session when the user clicks Sign out.
app.post('/signout', (req, res, next) => {
  req.session.destroy(error => {
    if (error) return next(error);

    res.clearCookie('savebite.sid');
    res.redirect(303, '/signin.html');
  });
});
require('./inventory')(app, db);
require('./features')(app, db);
app.listen(3000, '127.0.0.1', () => {
  console.log('SaveBite is running at http://localhost:3000');
});