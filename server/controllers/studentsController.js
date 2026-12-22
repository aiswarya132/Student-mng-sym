const db = require("../db");

function readStudent(body) {
  const name = String(body.name || "").trim();
  const city = String(body.city || "").trim();
  const age = Number(body.age);
  const ok = name && city && name.length <= 100 && city.length <= 100 && Number.isInteger(age) && age > 0 && age < 120;
  return ok ? [name, age, city] : null;
}
const invalid = "Enter a name, a city and an age between 1 and 119";

// Express 5 passes async errors to the error handler in app.js
exports.view = async (req, res) => {
  const search = String(req.query.search || "").trim();
  let sql = "SELECT * FROM users";
  const params = [];
  if (search) {
    sql += " WHERE NAME LIKE ? OR CITY LIKE ?";
    params.push(`%${search}%`, `%${search}%`);
  }
  const [rows] = await db.query(sql, params);
  res.render("home", { rows, search });
};

exports.adduser = (req, res) => res.render("adduser");

exports.save = async (req, res) => {
  const values = readStudent(req.body);
  if (!values) return res.status(400).render("adduser", { msg: invalid });
  await db.query("INSERT INTO users (NAME, AGE, CITY) VALUES (?, ?, ?)", values);
  res.render("adduser", { msg: "User Details Added Success" });
};

exports.edituser = async (req, res) => {
  const [rows] = await db.query("SELECT * FROM users WHERE ID = ?", [req.params.id]);
  if (!rows.length) return res.redirect("/");
  res.render("edituser", { user: rows[0], msg: req.query.saved ? "User Details Updated Success" : null });
};

exports.edit = async (req, res) => {
  const values = readStudent(req.body);
  if (!values) {
    const user = { ID: req.params.id, NAME: req.body.name, AGE: req.body.age, CITY: req.body.city };
    return res.status(400).render("edituser", { user, msg: invalid });
  }
  await db.query("UPDATE users SET NAME = ?, AGE = ?, CITY = ? WHERE ID = ?", [...values, req.params.id]);
  res.redirect(`/edituser/${encodeURIComponent(req.params.id)}?saved=1`);
};

exports.delete = async (req, res) => {
  await db.query("DELETE FROM users WHERE ID = ?", [req.params.id]);
  res.redirect("/");
};
