const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const db = require("./db");
const port = 3000;

const app = express();

// 1. Middleware
app.use(express.json());
app.use(session({
  secret: "admin@123",
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } 
}));


const isAuth = (req, res, next) => {
  if (!req.session.user) {
    return res.status(401).json({ message: "Unauthorized: Please login first" });
  }
  next();
};

const authController = {
  register: (req, res) => {
    const { name, email, phone, password } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: "All fields required" });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    const sql = "INSERT INTO users (name, email, phone, password) VALUES (?, ?, ?, ?)";

    db.query(sql, [name, email, phone, hashedPassword], (err) => {
      if (err) {
        console.error(err);
        return res.status(400).json({ message: "Email or phone already exists" });
      }
      res.json({ message: "User registered successfully" });
    });
  },

  login: (req, res) => { 
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Please provide email and password" });
    }

    db.query("SELECT * FROM users WHERE email = ?", [email], (err, results) => {
      if (err) {
        return res.status(500).json({ message: "Database error" });
      }

      if (results.length === 0) {
        return res.status(400).json({ message: "User not found" });
      }

      const user = results[0];
      const isPasswordCorrect = bcrypt.compareSync(password, user.password);

      if (!isPasswordCorrect) {
        return res.status(400).json({ message: "Wrong password" });
      }

      
      req.session.user = {
        id: user.id,
        name: user.name,
        email: user.email
      };

      res.json({ message: "Login successful", user: req.session.user });
    });
  },

  logout: (req, res) => {
    req.session.destroy((err) => {
      if (err) return res.status(500).json({ message: "Could not log out" });
      res.json({ message: "Logged out successfully" });
    });
  }
};


const eventController = {
  createEvent: (req, res) => {
    const { title, description, location, date } = req.body;
    const user_id = req.session.user.id;

    const sql = "INSERT INTO events (title, description, location, date, user_id) VALUES (?, ?, ?, ?, ?)";

    db.query(sql, [title, description, location, date, user_id], (err) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Event created successfully" });
    });
  },

  getEvents: (req, res) => {
    const user_id = req.session.user.id;

    db.query("SELECT * FROM events WHERE user_id = ?", [user_id], (err, results) => {
      if (err) return res.status(500).json(err);
      res.json(results);
    });
  }
};


const authRouter = express.Router();
authRouter.post("/register", authController.register);
authRouter.post("/login", authController.login);
authRouter.get("/logout", authController.logout);

const eventRouter = express.Router();
eventRouter.post("/", isAuth, eventController.createEvent);
eventRouter.get("/", isAuth, eventController.getEvents);


app.use("/api/auth", authRouter);
app.use("/api/events", eventRouter);

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});