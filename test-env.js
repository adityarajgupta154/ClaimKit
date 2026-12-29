const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "server", ".env") });

if (process.env.GEMINI_API_KEY) {
  console.log("API key loaded successfully!");
  console.log("Mode:", process.env.CLAIMKIT_MODE || "mock");
  console.log("Model:", process.env.GEMMA_MODEL || "gemma-4-26b-a4b-it");
} else {
  console.log("API key missing!");
  process.exitCode = 1;
}
