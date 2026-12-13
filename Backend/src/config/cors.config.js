const env = require("./env.config");

const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      return callback(null, true);
    }

    if (!env.isProduction && env.corsOrigins.length === 0) {
      return callback(null, true);
    }

    if (env.corsOrigins.includes(origin)) {
      return callback(null, true);
    }

    const err = new Error("Origin not allowed by CORS");
    err.statusCode = 403;
    err.errorCategory = "CORS_FORBIDDEN";
    return callback(err);
  },
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
  credentials: false,
  maxAge: 86400
};

module.exports = corsOptions;
