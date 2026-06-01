#!/usr/bin/env node

/**
 * PDF Report Generation Testing & Examples
 * 
 * This file demonstrates how to use the PDF generation feature
 * Run with: node pdf-test-examples.js
 */

// ==================== Example Scan Data ====================

const EXAMPLE_SCAN_DATA = {
  imageName: "node:18-alpine",
  score: 75,
  summary: {
    critical: 2,
    high: 5,
    medium: 12,
    low: 23
  },
  createdAt: new Date().toISOString(),
  completedAt: new Date(Date.now() - 300000).toISOString(),
  vulnerabilities: [
    {
      VulnerabilityID: "CVE-2023-0001",
      Title: "Integer overflow in OpenSSL",
      PkgName: "openssl",
      InstalledVersion: "1.1.1m",
      FixedVersion: "1.1.1n",
      Severity: "CRITICAL",
      CVSS: 9.8,
      PrimaryURL: "https://nvd.nist.gov/vuln/detail/CVE-2023-0001",
      Description: "An integer overflow vulnerability exists in OpenSSL 1.1.1 and can lead to remote code execution."
    },
    {
      VulnerabilityID: "CVE-2023-0002",
      Title: "Privilege escalation in Node.js",
      PkgName: "nodejs",
      InstalledVersion: "18.12.0",
      FixedVersion: "18.13.0",
      Severity: "CRITICAL",
      CVSS: 9.5,
      PrimaryURL: "https://nvd.nist.gov/vuln/detail/CVE-2023-0002",
      Description: "A privilege escalation vulnerability in Node.js allows local attackers to gain elevated privileges."
    },
    {
      VulnerabilityID: "CVE-2023-0003",
      Title: "Path traversal in Express middleware",
      PkgName: "express",
      InstalledVersion: "4.17.1",
      FixedVersion: "4.18.0",
      Severity: "HIGH",
      CVSS: 7.5,
      PrimaryURL: "https://nvd.nist.gov/vuln/detail/CVE-2023-0003",
      Description: "A path traversal vulnerability in Express allows attackers to access unauthorized files."
    },
    {
      VulnerabilityID: "CVE-2023-0004",
      Title: "SQL injection in query parser",
      PkgName: "mongoose",
      InstalledVersion: "6.5.0",
      FixedVersion: "6.6.0",
      Severity: "HIGH",
      CVSS: 8.2,
      PrimaryURL: "https://nvd.nist.gov/vuln/detail/CVE-2023-0004",
      Description: "A SQL injection vulnerability in the query parser can allow database manipulation."
    },
    {
      VulnerabilityID: "CVE-2023-0005",
      Title: "Denial of service in JSON parser",
      PkgName: "json-parser",
      InstalledVersion: "1.2.3",
      FixedVersion: "1.2.4",
      Severity: "HIGH",
      CVSS: 7.1,
      PrimaryURL: "https://nvd.nist.gov/vuln/detail/CVE-2023-0005",
      Description: "A denial of service vulnerability in the JSON parser can crash applications with malformed input."
    },
    {
      VulnerabilityID: "CVE-2023-0006",
      Title: "Cross-site scripting (XSS) in template engine",
      PkgName: "ejs",
      InstalledVersion: "3.1.6",
      FixedVersion: "3.1.7",
      Severity: "HIGH",
      CVSS: 6.8,
      PrimaryURL: "https://nvd.nist.gov/vuln/detail/CVE-2023-0006",
      Description: "An XSS vulnerability in the EJS template engine allows injection of malicious code."
    },
    {
      VulnerabilityID: "CVE-2023-0007",
      Title: "Insecure random number generation",
      PkgName: "crypto",
      InstalledVersion: "1.0.0",
      FixedVersion: "1.0.1",
      Severity: "MEDIUM",
      CVSS: 5.9,
      PrimaryURL: "https://nvd.nist.gov/vuln/detail/CVE-2023-0007",
      Description: "Insecure random number generation allows predictable token generation."
    },
    {
      VulnerabilityID: "CVE-2023-0008",
      Title: "Outdated dependency with known vulnerabilities",
      PkgName: "lodash",
      InstalledVersion: "4.17.20",
      FixedVersion: "4.17.21",
      Severity: "MEDIUM",
      CVSS: 6.2,
      PrimaryURL: "https://nvd.nist.gov/vuln/detail/CVE-2023-0008",
      Description: "Lodash version 4.17.20 contains known vulnerabilities that should be updated."
    },
    {
      VulnerabilityID: "CVE-2023-0009",
      Title: "Weak SSL/TLS configuration",
      PkgName: "ssl-lib",
      InstalledVersion: "2.1.0",
      FixedVersion: "2.2.0",
      Severity: "MEDIUM",
      CVSS: 5.3,
      PrimaryURL: "https://nvd.nist.gov/vuln/detail/CVE-2023-0009",
      Description: "Weak SSL/TLS configuration allows man-in-the-middle attacks."
    },
    {
      VulnerabilityID: "CVE-2023-0010",
      Title: "Information disclosure in error messages",
      PkgName: "debug",
      InstalledVersion: "4.3.1",
      FixedVersion: "4.3.2",
      Severity: "MEDIUM",
      CVSS: 4.7,
      PrimaryURL: "https://nvd.nist.gov/vuln/detail/CVE-2023-0010",
      Description: "Verbose error messages leak sensitive information to attackers."
    }
  ]
};

// ==================== cURL Examples ====================

const CURL_EXAMPLES = {
  "generate_pdf_minimal": `
# Minimal PDF generation request
curl -X POST http://localhost:5000/api/scans/download-pdf \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -d '{
    "scanData": {
      "imageName": "alpine:latest",
      "score": 90,
      "summary": { "critical": 0, "high": 1, "medium": 3, "low": 5 },
      "createdAt": "2024-01-15T10:00:00Z",
      "completedAt": "2024-01-15T10:05:00Z",
      "vulnerabilities": []
    }
  }' \\
  -o report.pdf
  `,

  "generate_pdf_full": `
# Complete PDF generation with vulnerabilities
curl -X POST http://localhost:5000/api/scans/download-pdf \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -d @scan_data.json \\
  -o scan-report-\`date +%s\`.pdf
  `,

  "download_from_scan": `
# 1. Get scan details
SCAN_ID="YOUR_SCAN_ID"
TOKEN="YOUR_TOKEN"

SCAN_DATA=$(curl -s http://localhost:5000/api/scans/$SCAN_ID \\
  -H "Authorization: Bearer $TOKEN")

# 2. Generate and download PDF
curl -X POST http://localhost:5000/api/scans/download-pdf \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $TOKEN" \\
  -d "{ \\"scanData\\": \$SCAN_DATA }" \\
  -o report.pdf
  `
};

// ==================== JavaScript/Node Examples ====================

const NODE_EXAMPLES = {
  "basic_download": `
const fs = require('fs');

async function downloadPDFReport(scanId, token) {
  try {
    // 1. Fetch scan details
    const scanResponse = await fetch(\`http://localhost:5000/api/scans/\${scanId}\`, {
      headers: { Authorization: \`Bearer \${token}\` }
    });
    const scanData = await scanResponse.json();

    // 2. Generate PDF
    const pdfResponse = await fetch('http://localhost:5000/api/scans/download-pdf', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: \`Bearer \${token}\`
      },
      body: JSON.stringify({ scanData: scanData.data })
    });

    // 3. Save PDF
    const buffer = await pdfResponse.buffer();
    fs.writeFileSync('scan-report.pdf', buffer);
    console.log('PDF saved: scan-report.pdf');
  } catch (error) {
    console.error('Error:', error);
  }
}
  `,

  "stream_to_response": `
const express = require('express');
const router = express.Router();

router.post('/api/reports/:scanId', async (req, res) => {
  try {
    // Fetch scan
    const scan = await Scan.findById(req.params.scanId);
    if (!scan) return res.status(404).json({ error: 'Scan not found' });

    // Generate PDF
    const { generatePDF } = require('./services/generatePdf');
    const pdfBuffer = await generatePDF(scan.toObject());

    // Stream to client
    res.contentType('application/pdf');
    res.send(pdfBuffer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
  `,

  "batch_generation": `
async function generateBatchReports(scanIds, token) {
  const reports = [];

  for (const scanId of scanIds) {
    try {
      const scan = await fetch(\`http://localhost:5000/api/scans/\${scanId}\`, {
        headers: { Authorization: \`Bearer \${token}\` }
      }).then(r => r.json());

      const pdf = await fetch('http://localhost:5000/api/scans/download-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: \`Bearer \${token}\`
        },
        body: JSON.stringify({ scanData: scan.data })
      }).then(r => r.blob());

      reports.push({
        scanId,
        pdf,
        filename: \`report-\${scan.data.imageName.replace(/[^a-z0-9]/gi, '-')}.pdf\`
      });
    } catch (error) {
      console.error(\`Error generating report for \${scanId}\`, error);
    }
  }

  return reports;
}
  `
};

// ==================== Test Scenarios ====================

const TEST_SCENARIOS = [
  {
    name: "Clean Base Image",
    data: {
      ...EXAMPLE_SCAN_DATA,
      imageName: "alpine:latest",
      score: 95,
      summary: { critical: 0, high: 0, medium: 1, low: 2 },
      vulnerabilities: EXAMPLE_SCAN_DATA.vulnerabilities.slice(0, 1)
    }
  },
  {
    name: "Vulnerable Image - Production Alert",
    data: {
      ...EXAMPLE_SCAN_DATA,
      imageName: "old-legacy-app:1.0",
      score: 25,
      summary: { critical: 5, high: 10, medium: 25, low: 50 },
      vulnerabilities: EXAMPLE_SCAN_DATA.vulnerabilities
    }
  },
  {
    name: "Medium Risk Image",
    data: {
      ...EXAMPLE_SCAN_DATA,
      imageName: "myapp:latest",
      score: 65,
      summary: { critical: 0, high: 3, medium: 8, low: 15 },
      vulnerabilities: EXAMPLE_SCAN_DATA.vulnerabilities.slice(0, 5)
    }
  }
];

// ==================== Report Content Validation ====================

const VALIDATION_CHECKLIST = {
  header: [
    "✓ ContainerGuard logo/title",
    "✓ Scan date",
    "✓ Completion date",
    "✓ Professional styling"
  ],
  overview: [
    "✓ Container image name",
    "✓ Security score",
    "✓ Total vulnerability count",
    "✓ Color-coded score"
  ],
  summary: [
    "✓ CRITICAL count with icon",
    "✓ HIGH count with icon",
    "✓ MEDIUM count with icon",
    "✓ LOW count with icon"
  ],
  table: [
    "✓ CVE ID column",
    "✓ Vulnerability name",
    "✓ Package name",
    "✓ Installed version",
    "✓ Fixed version",
    "✓ Severity badge",
    "✓ CVSS score",
    "✓ Reference link"
  ],
  recommendations: [
    "✓ Priority-based recommendations",
    "✓ Actionable descriptions",
    "✓ Specific remediation steps",
    "✓ Color-coded priorities"
  ],
  styling: [
    "✓ Professional color scheme",
    "✓ Readable typography",
    "✓ Proper spacing",
    "✓ Print-optimized layout",
    "✓ Mobile-friendly (if needed)"
  ]
};

// ==================== Display Information ====================

console.log("\\n" + "=".repeat(60));
console.log("  PDF REPORT GENERATION - TESTING & EXAMPLES");
console.log("=".repeat(60) + "\\n");

console.log("📋 EXAMPLE CURL COMMANDS:\\n");
Object.entries(CURL_EXAMPLES).forEach(([name, cmd]) => {
  console.log(\`--- \${name} ---\`);
  console.log(cmd.trim());
  console.log();
});

console.log("\\n💻 EXAMPLE NODE.JS CODE:\\n");
Object.entries(NODE_EXAMPLES).forEach(([name, code]) => {
  console.log(\`--- \${name} ---\`);
  console.log(code.trim());
  console.log();
});

console.log("\\n🧪 TEST SCENARIOS:\\n");
TEST_SCENARIOS.forEach((scenario, idx) => {
  console.log(\`\${idx + 1}. \${scenario.name}\`);
  console.log(\`   Image: \${scenario.data.imageName}\`);
  console.log(\`   Score: \${scenario.data.score}\`);
  console.log(\`   Summary: \${scenario.data.summary.critical}c, \${scenario.data.summary.high}h, \${scenario.data.summary.medium}m, \${scenario.data.summary.low}l\`);
  console.log();
});

console.log("\\n✅ REPORT VALIDATION CHECKLIST:\\n");
Object.entries(VALIDATION_CHECKLIST).forEach(([section, items]) => {
  console.log(\`\${section.toUpperCase()}:\`);
  items.forEach(item => console.log(\`  \${item}\`));
  console.log();
});

console.log("\\n📊 EXAMPLE SCAN DATA:\\n");
console.log(JSON.stringify(EXAMPLE_SCAN_DATA, null, 2));

console.log("\\n" + "=".repeat(60));
console.log("  QUICK START");
console.log("=".repeat(60));
console.log(\`
1. Register a user:
   POST /api/auth/register
   
2. Create a scan:
   POST /api/scans
   
3. Once completed, download PDF:
   POST /api/scans/download-pdf
   
   OR use the UI button: "📥 Download PDF" on completed scans
\`);

console.log("\\n📚 For more information, see PDF_REPORT_GUIDE.md\\n");
