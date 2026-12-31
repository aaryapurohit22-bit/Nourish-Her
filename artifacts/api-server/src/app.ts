import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { attachUser } from "./middlewares/auth";
import { logger } from "./lib/logger";
import path from "node:path";

const app: Express = express();

const allowedOrigins = (
  process.env["FRONTEND_ORIGIN"] ||
  "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5000"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || process.env["NODE_ENV"] !== "production") {
        callback(null, true);
        return;
      }
      callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
  }),
);

app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(attachUser);

app.use("/api", router);
const webDir = path.resolve(process.cwd(), "artifacts/nourish-her/dist/public");
app.use(express.static(webDir));
app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api")) return next();
  res.sendFile(path.join(webDir, "index.html"), (err) => {
    if (err) next(err);
  });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  logger.error({ err }, "Unhandled server error");
  if (res.headersSent) return;
  res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
});

export default app;
