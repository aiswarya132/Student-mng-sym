const crypto = require("crypto");
console.log("SESSION_SECRET=" + crypto.randomBytes(32).toString("hex"));
console.log("SIGNUP_CODE=" + crypto.randomBytes(6).toString("hex"));
