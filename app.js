require("dotenv").config();
const crypto = require("crypto");

// temporary check - remove after deploy works
const p = process.env.DB_PASS || "";
console.log("CHECK", process.env.DB_HOST, process.env.DB_USER, p.length,
  crypto.createHash("sha256").update(p).digest("hex").slice(0, 6));
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const exphbs = require("express-handlebars");

for (const key of ["DB_HOST", "DB_USER", "DB_NAME", "SESSION_SECRET", "SIGNUP_CODE"]) {
  if (!process.env[key]) {
    console.error(`Missing ${key} in .env`);
    process.exit(1);
  }
}

const app = express();
const port = process.env.PORT || 5000;
const isProd = process.env.NODE_ENV === "production";

app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: isProd ? [] : null } } }));
app.use(express.urlencoded({ extended: false }));
app.use(express.static("public"));

app.engine("hbs", exphbs.create({ extname: ".hbs" }).engine);
app.set("view engine", "hbs");

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: isProd, maxAge: 60 * 60 * 1000 }
}));

// CSRF protection
app.use((req, res, next) => {
  if (req.method === "POST") {
    if (!req.session.csrf || req.body?._csrf !== req.session.csrf) {
      return res.status(403).send("Session expired. Go back, refresh and try again.");
    }
  } else if (!req.session.csrf) {
    req.session.csrf = crypto.randomBytes(24).toString("hex");
  }
  res.locals.csrf = req.session.csrf;
  res.locals.loggedIn = Boolean(req.session.user);
  next();
});

app.use("/", require("./server/routes/students"));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send("Database or server error. Check the terminal for details.");
});

require("./server/db").query(`CREATE TABLE IF NOT EXISTS accounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(30) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  recovery_hash VARCHAR(100) NOT NULL
)`)
  .then(() => app.listen(port, () => console.log("Listening Port : " + port)))
  .catch((err) => {
    console.error("Cannot connect to MySQL:", err.message);
    process.exit(1);
  });