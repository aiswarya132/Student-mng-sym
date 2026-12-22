const router = require("express").Router();
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { rateLimit } = require("express-rate-limit");
const db = require("../db");

const limit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (req, res) => res.statusCode < 400,
  message: "Too many attempts. Try again after 15 minutes."
});

const newCode = () => crypto.randomBytes(8).toString("hex");
const goodPassword = (p) => typeof p === "string" && p.length >= 8 && p.length <= 72;
const DUMMY = bcrypt.hashSync("no-such-user", 12);

function signIn(req, res, next, username) {
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.user = username;
    res.redirect("/");
  });
}

router.get("/login", (req, res) => res.render("login"));
router.get("/register", (req, res) => res.render("register"));
router.get("/forgot", (req, res) => res.render("forgot"));

router.post("/login", limit, async (req, res, next) => {
  const username = String(req.body.username || "").trim();
  const [rows] = await db.query("SELECT * FROM accounts WHERE username = ?", [username]);
  const ok = await bcrypt.compare(String(req.body.password || ""), rows[0]?.password_hash || DUMMY);
  if (!rows.length || !ok) return res.status(401).render("login", { error: "Wrong username or password" });
  signIn(req, res, next, rows[0].username);
});

router.post("/register", limit, async (req, res) => {
  const username = String(req.body.username || "").trim();
  const { password, signupCode } = req.body;
  const fail = (error) => res.status(400).render("register", { error });

  if (signupCode !== process.env.SIGNUP_CODE) return fail("Wrong signup code");
  if (!/^\w{3,30}$/.test(username)) return fail("Username: 3 to 30 letters, numbers or _");
  if (!goodPassword(password)) return fail("Password: 8 to 72 characters");

  const recovery = newCode();
  try {
    await db.query("INSERT INTO accounts (username, password_hash, recovery_hash) VALUES (?, ?, ?)",
      [username, await bcrypt.hash(password, 12), await bcrypt.hash(recovery, 12)]);
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return fail("Username already taken");
    throw err;
  }
  res.render("recovery", { recovery });
});

router.post("/forgot", limit, async (req, res) => {
  const username = String(req.body.username || "").trim();
  const { password } = req.body;
  const fail = (error) => res.status(400).render("forgot", { error });

  if (!goodPassword(password)) return fail("New password: 8 to 72 characters");
  const [rows] = await db.query("SELECT * FROM accounts WHERE username = ?", [username]);
  const ok = await bcrypt.compare(String(req.body.recovery || "").trim(), rows[0]?.recovery_hash || DUMMY);
  if (!rows.length || !ok) return fail("Wrong username or recovery code");

  const recovery = newCode(); // old code stops working
  await db.query("UPDATE accounts SET password_hash = ?, recovery_hash = ? WHERE id = ?",
    [await bcrypt.hash(password, 12), await bcrypt.hash(recovery, 12), rows[0].id]);
  res.render("recovery", { recovery });
});

module.exports = router;
