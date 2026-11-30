
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/config/env.ts
import dotenv from "dotenv";
dotenv.config();
var port = Number(process.env.PORT);
var env = {
  port: Number.isFinite(port) && port > 0 ? port : 3e3
};

// src/app.ts
import express from "express";
import cors from "cors";
var app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
var app_default = app;

// src/server.ts
app_default.listen(env.port, () => {
  console.log(`Server is running on port ${env.port}`);
});
var server_default = app_default;
export {
  server_default as default
};
//# sourceMappingURL=server.js.map