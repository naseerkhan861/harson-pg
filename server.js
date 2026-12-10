require("dotenv").config();

const path = require("path");
const express = require("express");
const jwt = require("jsonwebtoken");
const helmet = require("helmet");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const authRoutes = require("./src/routes/authRoutes");
const aigcAccountRoutes = require("./src/routes/aigcAccountRoutes");
const aiRoutes =
  require("./src/routes/aiRoutes");
const aigcInternalRoutes = require(
  "./src/routes/aigcInternalRoutes"
);
const ssoRoutes =
  require("./src/routes/ssoRoutes");
const masterOwnerModel = require(
  "./src/models/aigcMasterOwnerCsvModel"
);

const connectDB = require("./src/db");

const app = express();
const PORT = process.env.PORT || 3000;

// App runs behind nginx, which sets X-Forwarded-For. Trust one proxy hop so
// express-rate-limit sees the real client IP instead of erroring out.
app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "default-src": ["'self'"],
        "script-src": [
          "'self'",
          "'wasm-unsafe-eval'",
          "https://cdnjs.cloudflare.com"
        ],
        "style-src": [
          "'self'",
          "'unsafe-inline'",
          "https://fonts.googleapis.com",
          "https://cdnjs.cloudflare.com"
        ],
        "font-src": [
          "'self'",
          "https://fonts.gstatic.com",
          "https://cdnjs.cloudflare.com"
        ],
        "img-src": [
          "'self'",
          "data:",
          "https://www.zhihuiyunji.com",
          "https://image.yibaiaigc.com",
          "https://yb-ai.oss-accelerate.aliyuncs.com"
        ],
        "connect-src": [
          "'self'",
          "blob:",],
        "frame-src": [
          "'self'",
          "blob:",
          "https://cl-base.yibaiaigc.com",
          "https://yibaiaigc.com",
          // 云町360 iframe测试
          "https://yd.yunding360.com",
          // Gateway frame origin (image tab only) when enabled;
          // default CSP is unchanged. Direct provider entries stay
          // for instant rollback.
          ...(process.env.YIBAI_FRAME_PUBLIC_ORIGIN
            ? [
                String(
                  process.env.YIBAI_FRAME_PUBLIC_ORIGIN
                ).replace(/\/+$/, "")
              ]
            : [])
        ],
        "frame-ancestors": ["'self'"],
        "upgrade-insecure-requests": null
      }
    }
  })
);

app.use(compression());
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    message: {
      success: false,
      message: "Too many requests. Please try again later."
    }
  }),
  authRoutes
);

/*
  app <-> gateway internal API (compose network only).

  Registered BEFORE the /api/aigc rate-limited mount so these
  machine-to-machine calls (ticket redemption, route allowlist)
  bypass the public 120/15min limiter and response sanitizer.
  Every call must present x-harson-internal-secret; block this
  path from the public internet in nginx.
*/
app.use(
  "/api/aigc/internal",
  aigcInternalRoutes
);

app.use(
  "/api/aigc",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 120,
    message: {
      success: false,
      message: "Too many requests. Please try again later."
    }
  }),
  aigcAccountRoutes
);

app.use(
  "/api/ai",

  rateLimit({
    windowMs:
      15 * 60 * 1000,

    max: 30,

    message: {
      success: false,

      message:
        "AI 请求过于频繁，请稍后重试。"
    }
  }),

  aiRoutes
);

/*
  SSO 免登录跳转：HARSON -> HarsonFOOT（3D 足型测量平台）

  GET /api/sso/foot-entry
    已登录：返回带 HMAC 签名的免登录跳转 URL
    未登录：401
*/
app.use(
  "/api/sso",

  rateLimit({
    windowMs:
      60 * 1000,

    max: 20,

    message: {
      success: false,

      message:
        "跳转请求过于频繁，请稍后重试。"
    }
  }),

  ssoRoutes
);

app.get(
  "/dashboard-meta.html",
  (req, res) => {
    return sendDashboardPage(
      req,
      res,
      "dashboard-meta.html"
    );
  }
);

app.get(
  "/dashboard-black-gold.html",
  (req, res) => {
    return sendDashboardPage(
      req,
      res,
      "dashboard-black-gold.html"
    );
  }
);

app.get(
  "/dashboard-mecha.html",
  (req, res) => {
    return sendDashboardPage(
      req,
      res,
      "dashboard-mecha.html"
    );
  }
);

app.get(
  [
    "/rfid-inventory",
    "/rfid-inventory.html"
  ],
  (req, res) => {
    return sendAuthenticatedPage(
      req,
      res,
      "rfid-inventory.html"
    );
  }
);

// iStore - 客流分析与巡店管理
app.get(
  [
    "/istore-store-analytics",
    "/istore-store-analytics.html"
  ],
  (req, res) => {
    return sendAuthenticatedPage(
      req,
      res,
      "istore-store-analytics.html"
    );
  }
);

// HARSON 3DLab - 登录保护
app.get(
  ["/cl-3dlab", "/cl-3dlab.html"],
  requireAuthFor3DLab
);

function requireAuthFor3DLab(req, res) {
  const token = req.cookies?.harson_token;

  if (!token) {
    return res.redirect("/login");
  }

  try {
    const user = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (!user?.id) {
      return res.redirect("/login");
    }

    return res.sendFile(
      path.join(
        __dirname,
        "src",
        "views",
        "cl-3dlab.html"
      )
    );
  } catch {
    return res.redirect("/login");
  }
}

app.use(express.static(path.join(__dirname, "public")));






function sendAdminOnlyPage(req, res, filename) {
  const token = req.cookies?.harson_token;

  if (!token) {
    return res.status(200).send("");
  }

  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);

    if (!user || user.role !== "admin") {
      return res.status(200).send("");
    }

    return res.sendFile(path.join(__dirname, "public", filename));
  } catch {
    return res.status(200).send("");
  }
}

function sendDashboardPage(
  req,
  res,
  filename
) {
  const token =
    req.cookies?.harson_token;

  if (!token) {
    return res.status(200).send("");
  }

  try {
    const user = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const ownerMapping =
      user?.role !== "admin" &&
      user?.id
        ? masterOwnerModel
            .getActiveMappingByUserId(
              user.id
            )
        : null;

    if (
      user?.role !== "admin" &&
      !ownerMapping
    ) {
      return res.status(200).send("");
    }

    return res.sendFile(
      path.join(
        __dirname,
        "public",
        filename
      )
    );
  } catch {
    return res.status(200).send("");
  }
}

function sendAuthenticatedPage(
  req,
  res,
  filename
) {
  const token = req.cookies?.harson_token;

  if (!token) {
    return res.redirect("/login");
  }

  try {
    const user = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (!user?.id) {
      return res.redirect("/login");
    }

    return res.sendFile(
      path.join(
        __dirname,
        "public",
        filename
      )
    );
  } catch {
    return res.redirect("/login");
  }
}

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/index-mecha", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index-mecha.html"));
});

app.get("/login", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

app.get("/account-management", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "account-management.html"));
});

/*
  Dashboard style routes

  /dashboard             -> default dashboard entrance
  /dashboard-black-gold  -> black-gold style dashboard
  /dashboard-mecha       -> mecha style dashboard

  Dashboard pages are available to administrators
  and bound enterprise master-account owners.
*/

app.get("/dashboard", (req, res) => {
  res.redirect("/dashboard-meta");
});

app.get("/dashboard-meta", (req, res) => {
  return sendDashboardPage(
    req,
    res,
    "dashboard-meta.html"
  );
});

app.get("/dashboard-black-gold", (req, res) => {
  return sendDashboardPage(req, res, "dashboard-black-gold.html");
});

app.get("/dashboard-mecha", (req, res) => {
  return sendDashboardPage(req, res, "dashboard-mecha.html");
});

app.get("/aigc", (req, res) => {
  return res.redirect("/aigi-workspace");
});


app.get(
  "/aigc-workspace",
  (req, res) => {
    return res.redirect("/aigi-workspace");
  }
);


app.get(
  "/aigi-workspace",
  (req, res) => {
    return sendAuthenticatedPage(
      req,
      res,
      "aigc-workspace.html"
    );
  }
);

app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, "public", "index.html"));
});

connectDB();

app.listen(PORT, () => {
  console.log(`HARSON app running at http://localhost:${PORT}`);
});
