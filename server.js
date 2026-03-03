
import express from "express";
import session from "express-session";
import bcrypt from "bcrypt";
import { Low } from "lowdb";
import { JSONFile } from "lowdb/node";
import { v4 as uuidv4 } from "uuid";

const app = express();
const adapter = new JSONFile("db.json");
const db = new Low(adapter, { users: [], students: [] });

await db.read();
await db.write();

app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

app.use(session({
  secret: "secretkey",
  resave: false,
  saveUninitialized: false
}));

function isAuth(req, res, next) {
  if (!req.session.user) return res.redirect("/login");
  next();
}

app.get("/", (req, res) => res.redirect("/login"));

app.get("/register", (req, res) => res.render("register"));
app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (db.data.users.find(u => u.email === email)) return res.send("Email already exists");
  const hash = await bcrypt.hash(password, 10);
  db.data.users.push({ id: uuidv4(), name, email, password: hash });
  await db.write();
  res.redirect("/login");
});

app.get("/login", (req, res) => res.render("login"));
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = db.data.users.find(u => u.email === email);
  if (user && await bcrypt.compare(password, user.password)) {
    req.session.user = user;
    res.redirect("/dashboard");
  } else {
    res.send("Invalid credentials");
  }
});

app.get("/dashboard", isAuth, (req, res) => {
  res.render("dashboard", { user: req.session.user, count: db.data.students.length });
});

app.get("/students", isAuth, (req, res) => {
  res.render("students", { students: db.data.students });
});

app.post("/students/add", isAuth, async (req, res) => {
  const { name, roll, department, year, email } = req.body;
  if (db.data.students.find(s => s.roll === roll)) return res.send("Roll must be unique");
  db.data.students.push({ id: uuidv4(), name, roll, department, year, email });
  await db.write();
  res.redirect("/students");
});

app.get("/students/delete/:id", isAuth, async (req, res) => {
  db.data.students = db.data.students.filter(s => s.id !== req.params.id);
  await db.write();
  res.redirect("/students");
});

app.get("/about", (req, res) => res.render("about"));
app.get("/contact", (req, res) => res.render("contact"));

app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login");
});

app.listen(4000, () => console.log("Server running on http://localhost:4000"));
