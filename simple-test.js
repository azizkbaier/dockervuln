#!/usr/bin/env node

/**
 * Simple PDF Download Test
 */

const fs = require("fs");
const https = require("http");

async function testPDF() {
  return new Promise((resolve, reject) => {
    // Create a simple request
    const options = {
      hostname: "localhost",
      port: 5000,
      path: "/health",
      method: "GET",
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        console.log("✅ Backend responding");
        const result = JSON.parse(data);
        console.log("Status:", result.status);
        resolve();
      });
    });

    req.on("error", reject);
    req.end();
  });
}

testPDF()
  .then(() => {
    console.log("✅ Test passed - Backend is running");
    process.exit(0);
  })
  .catch((err) => {
    console.error("❌ Error:", err.message);
    process.exit(1);
  });
