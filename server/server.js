
require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const path = require("path");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const cookieParser = require("cookie-parser");

const connectDB = require("./config/db");

const productRoutes = require("./routes/products");
const categoryRoutes = require("./routes/categories");
const authRoutes = require("./routes/auth");
const cartRoutes = require("./routes/cart");
const wishlistRoutes = require("./routes/wishlist");
const orderRoutes = require("./routes/orders");
const adminRoutes = require("./routes/admin");

const app = express();

/* ---------- Trust hosting proxy ---------- */
app.set("trust proxy", 1);

/* ---------- Health check ---------- */
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Server is running"
  });
});

/* ---------- Security middleware ---------- */
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: {
      policy: "cross-origin"
    }
  })
);

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(mongoSanitize());
app.use(xss());
app.use(cookieParser());

/* ---------- Rate limiting ---------- */
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10000,
  message: "Too many requests. Please try again later."
});

app.use(limiter);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10000,
  message: {
    message: "Too many requests. Please slow down and try again shortly."
  }
});

app.use("/api", apiLimiter);

/* ---------- Static files ---------- */
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

app.use(
  express.static(path.join(__dirname, "..", "public"))
);

/* ---------- API routes ---------- */
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);

/* ---------- Admin panel ---------- */
app.use(
  "/admin",
  express.static(path.join(__dirname, "..", "public", "admin"))
);

app.get("/admin", (req, res) => {
  res.sendFile(
    path.join(__dirname, "..", "public", "admin", "login.html")
  );
});

/* ---------- API 404 ---------- */
app.use("/api", (req, res) => {
  res.status(404).json({
    message: "API route not found."
  });
});

/* ---------- Homepage ---------- */
app.get("/", (req, res) => {
  res.sendFile(
    path.join(__dirname, "..", "public", "index.html")
  );
});

/* ---------- Website 404 ---------- */
app.get("/{*splat}", (req, res) => {
  res.status(404).sendFile(
    path.join(__dirname, "..", "public", "404.html")
  );
});

/* ---------- Error handler ---------- */
app.use((err, req, res, next) => {
  console.error("Application error:", err);

  res.status(err.status || 500).json({
    message:
      err.message && err.status
        ? err.message
        : "Something went wrong. Please try again."
  });
});

/* ---------- Start server ---------- */
const PORT = process.env.PORT || 10000;

async function startServer() {
  try {
    console.log("Starting application...");
    console.log("Assigned PORT:", process.env.PORT);
    console.log("Using PORT:", PORT);

    await connectDB();

    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
    });

    server.on("error", (error) => {
      console.error("Server listening error:", error);
      process.exit(1);
    });

  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

startServer();
