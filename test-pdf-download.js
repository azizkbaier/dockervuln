#!/usr/bin/env node

/**
 * PDF Download Diagnostic Script
 * Tests the PDF generation endpoint and identifies issues
 */

const http = require("http");

async function testPDFDownload() {
  try {
    console.log("🧪 Testing PDF Download Endpoint...\n");

    // Step 1: Login
    console.log("1️⃣  Logging in (will register test user if needed)...");

    const testEmail = `pdftest${Date.now()}@test.com`;
    const testPassword = "Test123456";

    // Try to login first
    let loginRes = await makeRequest(
      "POST",
      "http://localhost:5000/api/auth/login",
      { email: testEmail, password: testPassword },
    );

    let loginData;
    try {
      loginData = JSON.parse(loginRes.data);
    } catch (e) {
      loginData = {};
    }

    if (!loginData.data || !loginData.data.token) {
      console.log(
        "⚠️  Login failed or user not found, attempting to register test user...",
      );

      // Attempt registration (if user exists, register will return 409 and we continue)
      const registerRes = await makeRequest(
        "POST",
        "http://localhost:5000/api/auth/register",
        { email: testEmail, password: testPassword, role: "developer" },
      );

      try {
        const regData = JSON.parse(registerRes.data);
        if (registerRes.statusCode === 201) {
          console.log("✅ Test user registered:", testEmail);
        } else if (registerRes.statusCode === 409) {
          console.log("ℹ️  Test user already exists, proceeding to login...");
        } else {
          console.log("ℹ️  Register response:", regData);
        }
      } catch (e) {
        console.log("ℹ️  Register response (non-JSON)");
      }

      // Retry login
      loginRes = await makeRequest(
        "POST",
        "http://localhost:5000/api/auth/login",
        { email: testEmail, password: testPassword },
      );

      try {
        loginData = JSON.parse(loginRes.data);
      } catch (e) {
        loginData = {};
      }

      if (!loginData.data || !loginData.data.token) {
        console.error("❌ Login still failed after registration:", loginData);
        return;
      }
    }

    const token = loginData.data.token;
    console.log("✅ Login successful\n");

    // Step 2: Get scans
    console.log("2️⃣  Fetching scans...");
    const scansRes = await makeRequest(
      "GET",
      "http://localhost:5000/api/scans?limit=1",
      null,
      token,
    );
    const scansData = JSON.parse(scansRes.data);

    let scan = null;

    if (
      !scansData.data ||
      !scansData.data.scans ||
      scansData.data.scans.length === 0
    ) {
      console.log("⚠️  No scans found - creating a test scan...");

      // Create a new scan
      const createRes = await makeRequest(
        "POST",
        "http://localhost:5000/api/scans",
        { imageName: "python:3.12-slim" },
        token,
      );

      const createData = JSON.parse(createRes.data);
      if (!createData.data || !createData.data.scan) {
        console.error("❌ Failed to create test scan:", createData);
        return;
      }

      const createdScan = createData.data.scan;
      console.log(
        `✅ Test scan created: ${createdScan.imageName} (ID: ${createdScan._id})`,
      );

      // Poll for completion
      console.log("⏳ Waiting for scan to complete (timeout 60s)...");
      const start = Date.now();
      let detailData = null;
      while (Date.now() - start < 60000) {
        const pollRes = await makeRequest(
          "GET",
          `http://localhost:5000/api/scans/${createdScan._id}`,
          null,
          token,
        );
        try {
          detailData = JSON.parse(pollRes.data);
        } catch (e) {
          detailData = null;
        }

        if (
          detailData &&
          detailData.data &&
          detailData.data.scan &&
          detailData.data.scan.status === "completed"
        ) {
          console.log("✅ Scan completed");
          break;
        }

        await new Promise((r) => setTimeout(r, 2000));
      }

      if (
        !detailData ||
        !detailData.data ||
        !detailData.data.scan ||
        detailData.data.scan.status !== "completed"
      ) {
        console.error(
          "❌ Scan did not complete within timeout. Try again later.",
        );
        return;
      }

      // Use the completed scan
      scan = detailData.data.scan;
      console.log(`✅ Found scan: ${scan.imageName} (ID: ${scan._id})\n`);
    }
    // If scans existed earlier, pick the first one
    if (!scan) {
      if (
        scansData &&
        scansData.data &&
        scansData.data.scans &&
        scansData.data.scans.length > 0
      ) {
        const scanExisting = scansData.data.scans[0];
        console.log(
          `✅ Found scan: ${scanExisting.imageName} (ID: ${scanExisting._id})\n`,
        );
        // fetch details for this scan
        const detailRes2 = await makeRequest(
          "GET",
          `http://localhost:5000/api/scans/${scanExisting._id}`,
          null,
          token,
        );
        const detailData2 = JSON.parse(detailRes2.data);
        scan = detailData2.data.scan;
      }
    }

    // Step 3: Get scan details
    console.log("3️⃣  Fetching scan details...");
    const detailRes = await makeRequest(
      "GET",
      `http://localhost:5000/api/scans/${scan._id}`,
      null,
      token,
    );
    const detailData = JSON.parse(detailRes.data);

    if (!detailData.data) {
      console.error("❌ Failed to fetch scan details");
      return;
    }

    const scanData = {
      ...detailData.data.scan,
      vulnerabilities: detailData.data.vulnerabilities || [],
    };

    console.log(`✅ Scan details retrieved`);
    console.log(`   - Image: ${scanData.imageName}`);
    console.log(`   - Score: ${scanData.score}`);
    console.log(`   - Vulnerabilities: ${scanData.vulnerabilities.length}\n`);

    // Step 4: Test PDF generation
    console.log("4️⃣  Requesting PDF generation...");
    const pdfRes = await makeRequest(
      "POST",
      "http://localhost:5000/api/scans/download-pdf",
      { scanData },
      token,
      true, // binary response
    );

    console.log(`✅ PDF response received`);
    console.log(`   - Content-Type: ${pdfRes.headers["content-type"]}`);
    console.log(`   - Content-Length: ${pdfRes.headers["content-length"]}`);
    console.log(
      `   - Content-Disposition: ${pdfRes.headers["content-disposition"]}`,
    );
    console.log(`   - Data size: ${pdfRes.data.length} bytes\n`);

    // Check if it's valid PDF
    const isPDF = pdfRes.data.slice(0, 4).toString() === "%PDF";
    console.log(`5️⃣  Validating PDF format...`);
    console.log(`   - Starts with %PDF: ${isPDF ? "✅" : "❌"}`);

    if (isPDF) {
      // Check for PDF structure
      const pdfStr = pdfRes.data.toString(
        "utf8",
        0,
        Math.min(200, pdfRes.data.length),
      );
      const hasStream = pdfStr.includes("stream");
      const hasXref = pdfRes.data.toString("utf8").includes("xref");

      console.log(`   - Has 'stream' keyword: ${hasStream ? "✅" : "❌"}`);
      console.log(`   - Has 'xref' section: ${hasXref ? "✅" : "❌"}\n`);

      if (hasStream && hasXref) {
        console.log("✅ PDF appears to be valid!\n");

        // Save to file
        const fs = require("fs");
        const filename = `test-report-${Date.now()}.pdf`;
        fs.writeFileSync(filename, pdfRes.data);
        console.log(`📄 PDF saved to: ${filename}`);
      }
    } else {
      console.error("\n❌ Invalid PDF - Response is not a valid PDF file");
      console.log("Response preview (first 500 chars):");
      console.log(
        pdfRes.data.toString("utf8", 0, Math.min(500, pdfRes.data.length)),
      );
    }
  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

function makeRequest(method, url, body, token, binary = false) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const options = {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    };

    const req = http.request(urlObj, options, (res) => {
      const chunks = [];

      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        const data = binary
          ? Buffer.concat(chunks)
          : Buffer.concat(chunks).toString("utf8");
        resolve({ data, headers: res.headers, statusCode: res.statusCode });
      });
    });

    req.on("error", reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

testPDFDownload();
