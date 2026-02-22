const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");

const app = express();

app.set("trust proxy", 1);

// Security middleware
// app.use(helmet());
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "default-src": ["'self'"],
        // Allow inline <script> and inline event handlers (reduces security)
        "script-src": ["'self'", "'unsafe-inline'"],
        // Some browsers honor script-src-attr for inline event handlers; include to be safe
        "script-src-attr": ["'unsafe-inline'"],
        // Allow styles and Google fonts (adjust as needed)
        "style-src": [
          "'self'",
          "'unsafe-inline'",
          "https://fonts.googleapis.com",
        ],
        "font-src": ["'self'", "https://fonts.gstatic.com"],
        "connect-src": [
          "'self'",
          process.env.FRONTEND_URL || "http://localhost:5000",
          "https:",
        ],
        "img-src": ["'self'", "data:", "https:"],
      },
    },
  }),
);
// Configure CORS to explicitly allow common headers used by the frontend
const frontendOrigin = process.env.FRONTEND_URL || null;
app.use(
  cors({
    origin: frontendOrigin || true, // reflect request origin when FRONTEND_URL is not set
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Accept",
      "X-Requested-With",
    ],
    preflightContinue: false,
    optionsSuccessStatus: 204,
  }),
);

// Ensure preflight requests are handled for all routes
app.options("*", cors());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
});
app.use("/api/", limiter);

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, "../public")));
app.use(express.static(path.join(__dirname, "../views")));

// Routes
app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/students", require("./routes/student.routes"));
app.use("/api/schools", require("./routes/school.routes"));
app.use("/api/admin", require("./routes/admin.routes"));
app.use("/api/exams", require("./routes/exam.routes"));
app.use("/api/payments", require("./routes/payment.routes"));
app.use("/api/access-codes", require("./routes/accessCode.routes"));

// Serve HTML files
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../views/welcome.html"));
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal server error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

module.exports = app;
