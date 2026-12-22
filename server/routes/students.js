const router = require("express").Router();
const students = require("../controllers/studentsController");

router.use(require("./auth"));

// Everything below needs login
router.use((req, res, next) => (req.session.user ? next() : res.redirect("/login")));

router.post("/logout", (req, res) => req.session.destroy(() => res.redirect("/login")));
router.get("/", students.view);
router.get("/adduser", students.adduser);
router.post("/adduser", students.save);
router.get("/edituser/:id", students.edituser);
router.post("/edituser/:id", students.edit);
router.post("/deleteuser/:id", students.delete);

module.exports = router;
