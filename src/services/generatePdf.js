const puppeteer = require("puppeteer");
const path = require("path");

/**
 * Security recommendations based on vulnerability data
 */
function generateSecurityRecommendations(vulnerabilities) {
  const criticalCount = vulnerabilities.filter(
    (v) => v.Severity === "CRITICAL",
  ).length;
  const highCount = vulnerabilities.filter((v) => v.Severity === "HIGH").length;
  const recommendations = [];

  if (criticalCount > 0) {
    recommendations.push({
      priority: "CRITICAL",
      title: "Address Critical Vulnerabilities Immediately",
      description: `${criticalCount} critical vulnerabilities found. These pose immediate security risks and must be patched before production deployment.`,
      action:
        "Update affected packages to patched versions or find alternative packages.",
    });
  }

  if (highCount > 0) {
    recommendations.push({
      priority: "HIGH",
      title: "Patch High-Severity Vulnerabilities",
      description: `${highCount} high-severity vulnerabilities require urgent attention within 7 days.`,
      action:
        "Plan and execute patches within your scheduled maintenance window.",
    });
  }

  recommendations.push({
    priority: "MEDIUM",
    title: "Implement Base Image Scanning",
    description:
      "Establish a process to regularly scan base images and rebuild containers.",
    action:
      "Integrate Trivy into your CI/CD pipeline for automated scanning on each build.",
  });

  recommendations.push({
    priority: "MEDIUM",
    title: "Use Minimal Base Images",
    description:
      "Alpine, distroless, and scratch images reduce the attack surface.",
    action:
      "Migrate to minimal base images (alpine, distroless) where possible.",
  });

  recommendations.push({
    priority: "MEDIUM",
    title: "Enable Runtime Security Monitoring",
    description: "Complement static scanning with runtime security monitoring.",
    action: "Deploy runtime security tools like Falco or AppArmor profiles.",
  });

  return recommendations;
}

/**
 * Generate HTML report from Trivy scan data
 */
function generateHTMLReport(scanData) {
  const {
    imageName,
    score,
    summary,
    vulnerabilities = [],
    createdAt,
    completedAt,
    aiAnalysis = null,
  } = scanData;

  const scanDate = new Date(createdAt || Date.now()).toLocaleString();
  const completedDate = completedAt
    ? new Date(completedAt).toLocaleString()
    : "N/A";
  const sortedVulnerabilities = vulnerabilities.sort((a, b) => {
    const severityOrder = {
      CRITICAL: 0,
      HIGH: 1,
      MEDIUM: 2,
      LOW: 3,
      UNKNOWN: 4,
    };
    return (severityOrder[a.Severity] || 4) - (severityOrder[b.Severity] || 4);
  });
  const displayedVulnerabilities = sortedVulnerabilities.slice(0, 200);
  const omittedVulnerabilityCount = Math.max(
    0,
    sortedVulnerabilities.length - displayedVulnerabilities.length,
  );

  const recommendations = generateSecurityRecommendations(
    sortedVulnerabilities,
  );
  const aiRecommendations =
    Array.isArray(aiAnalysis?.recommendations) &&
    aiAnalysis.recommendations.length > 0
      ? aiAnalysis.recommendations
      : recommendations;
  const aiExecutiveSummary =
    aiAnalysis?.executiveSummary ||
    aiAnalysis?.aiSummary ||
    "AI remediation analysis will appear here after Gemini processing.";
  const aiRiskLevel =
    aiAnalysis?.riskLevel ||
    (score >= 80
      ? "LOW"
      : score >= 60
        ? "MEDIUM"
        : score >= 40
          ? "HIGH"
          : "CRITICAL");
  const aiRiskAssessment = aiAnalysis?.securityRiskAssessment || {
    score,
    riskLevel: aiRiskLevel,
    productionSafe: aiRiskLevel === "LOW",
    explanation: "Deterministic fallback assessment based on Trivy findings.",
  };
  const aiHardening = Array.isArray(aiAnalysis?.dockerHardeningRecommendations)
    ? aiAnalysis.dockerHardeningRecommendations
    : [
        "Run containers as a non-root user.",
        "Use minimal base images and pin tags.",
        "Keep Docker Engine and Trivy up to date.",
      ];
  const aiBestPractices = Array.isArray(aiAnalysis?.bestPractices)
    ? aiAnalysis.bestPractices
    : [
        "Automate image scans in CI/CD.",
        "Rebuild and redeploy on every security patch.",
      ];
  const aiPatchPriority = Array.isArray(aiAnalysis?.patchPriority)
    ? aiAnalysis.patchPriority
    : ["Critical CVEs", "High CVEs", "Docker hardening", "Pipeline controls"];
  const aiInsights = Array.isArray(aiAnalysis?.vulnerabilityInsights)
    ? aiAnalysis.vulnerabilityInsights
    : [];

  const getSeverityColor = (severity) => {
    const colors = {
      CRITICAL: "#dc2626",
      HIGH: "#ea580c",
      MEDIUM: "#eab308",
      LOW: "#22c55e",
      UNKNOWN: "#9ca3af",
    };
    return colors[severity] || "#9ca3af";
  };

  const getSeverityBg = (severity) => {
    const bg = {
      CRITICAL: "#fee2e2",
      HIGH: "#fed7aa",
      MEDIUM: "#fef08a",
      LOW: "#dcfce7",
      UNKNOWN: "#f3f4f6",
    };
    return bg[severity] || "#f3f4f6";
  };

  const vulnerabilityRows = displayedVulnerabilities
    .map(
      (v) => `
    <tr>
      <td class="table-cell">${v.VulnerabilityID || "N/A"}</td>
      <td class="table-cell">
        <div class="vuln-title">${v.Title || v.VulnerabilityID || "Unknown"}</div>
      </td>
      <td class="table-cell">${v.PkgName || "N/A"}</td>
      <td class="table-cell">${v.InstalledVersion || "N/A"}</td>
      <td class="table-cell">${v.FixedVersion || "N/A"}</td>
      <td class="table-cell">
        <span class="severity-badge" style="background-color: ${getSeverityBg(v.Severity)}; color: ${getSeverityColor(v.Severity)};">
          ${v.Severity || "UNKNOWN"}
        </span>
      </td>
      <td class="table-cell">${v.CVSS ? v.CVSS.toFixed(1) : "N/A"}</td>
      <td class="table-cell">${v.PrimaryURL ? `<a href="${v.PrimaryURL}" target="_blank" class="link">View</a>` : "N/A"}</td>
    </tr>
  `,
    )
    .join("");

  const recommendationCards = recommendations
    .map((rec) => {
      const priorityColor =
        {
          CRITICAL: "#dc2626",
          HIGH: "#ea580c",
          MEDIUM: "#eab308",
          LOW: "#22c55e",
        }[rec.priority] || "#9ca3af";

      const priorityBg =
        {
          CRITICAL: "#fee2e2",
          HIGH: "#fed7aa",
          MEDIUM: "#fef08a",
          LOW: "#dcfce7",
        }[rec.priority] || "#f3f4f6";

      return `
      <div class="recommendation-card">
        <div class="rec-header">
          <h4 class="rec-title">${rec.title}</h4>
          <span class="rec-priority" style="background-color: ${priorityBg}; color: ${priorityColor};">
            ${rec.priority}
          </span>
        </div>
        <p class="rec-description">${rec.description}</p>
        <p class="rec-action"><strong>Action:</strong> ${rec.action}</p>
      </div>
    `;
    })
    .join("");

  const aiRecommendationCards = aiRecommendations
    .map((rec) => {
      const priorityColor =
        {
          CRITICAL: "#dc2626",
          HIGH: "#ea580c",
          MEDIUM: "#eab308",
          LOW: "#22c55e",
          INFO: "#2563eb",
        }[rec.priority] || "#9ca3af";

      const priorityBg =
        {
          CRITICAL: "#fee2e2",
          HIGH: "#fed7aa",
          MEDIUM: "#fef08a",
          LOW: "#dcfce7",
          INFO: "#dbeafe",
        }[rec.priority] || "#f3f4f6";

      return `
      <div class="recommendation-card ai-card">
        <div class="rec-header">
          <h4 class="rec-title">${rec.title || "Recommendation"}</h4>
          <span class="rec-priority" style="background-color: ${priorityBg}; color: ${priorityColor};">
            ${rec.priority || "INFO"}
          </span>
        </div>
        <p class="rec-description">${rec.description || "No description provided."}</p>
        <p class="rec-action"><strong>Action:</strong> ${rec.action || "Review and remediate."}</p>
      </div>
    `;
    })
    .join("");

  const severityChart = [
    ["Critical", summary.critical || 0, "#dc2626"],
    ["High", summary.high || 0, "#ea580c"],
    ["Medium", summary.medium || 0, "#eab308"],
    ["Low", summary.low || 0, "#22c55e"],
  ]
    .map(([label, value, color]) => {
      const width = Math.min(
        100,
        Math.max(
          4,
          value > 0
            ? (value / Math.max(1, summary.total || vulnerabilities.length)) *
                100
            : 4,
        ),
      );

      return `
        <div class="chart-row">
          <div class="chart-label">${label}</div>
          <div class="chart-bar-track"><div class="chart-bar" style="width: ${width}%; background: ${color};"></div></div>
          <div class="chart-value">${value}</div>
        </div>
      `;
    })
    .join("");

  const aiInsightCards = aiInsights
    .slice(0, 12)
    .map(
      (item) => `
      <div class="insight-card">
        <div class="insight-header">
          <span class="insight-cve">${item.cve || item.cveId || "UNKNOWN"}</span>
          <span class="severity-badge" style="background-color: #111827; color: #fff;">${item.severity || "UNKNOWN"}</span>
        </div>
        <div class="insight-package">${item.package || item.packageName || "unknown package"}</div>
        <p><strong>Risk:</strong> ${item.risk || "Review exposure and exploitability."}</p>
        <p><strong>Impact:</strong> ${item.impact || "Potential exploitation depends on runtime usage."}</p>
        <p><strong>Remediation:</strong> ${item.remediation || "Upgrade to a patched version."}</p>
        <p><strong>Upgrade path:</strong> ${item.upgradePath || "Use the latest secure release."}</p>
      </div>
    `,
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Container Vulnerability Report - ${imageName}</title>
  <style>
    ${getCSS()}
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <header class="header">
      <div class="header-content">
        <div class="logo-section">
          <div class="logo">🛡️</div>
          <div>
            <h1>ContainerGuard</h1>
            <p class="subtitle">Container Vulnerability Security Report</p>
          </div>
        </div>
        <div class="report-meta">
          <div class="meta-item">
            <span class="meta-label">Scan Date</span>
            <span class="meta-value">${scanDate}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Completed</span>
            <span class="meta-value">${completedDate}</span>
          </div>
        </div>
      </div>
    </header>

    <!-- Overview Section -->
    <section class="section">
      <h2 class="section-title">📋 Scan Overview</h2>
      <div class="overview-grid">
        <div class="overview-card">
          <div class="card-label">Container Image</div>
          <div class="card-value image-name">${imageName}</div>
        </div>
        <div class="overview-card">
          <div class="card-label">Security Score</div>
          <div class="card-value score" style="color: ${score >= 70 ? "#22c55e" : score >= 50 ? "#eab308" : "#dc2626"};">
            ${score}/100
          </div>
        </div>
        <div class="overview-card">
          <div class="card-label">Total Vulnerabilities</div>
          <div class="card-value">${vulnerabilities.length}</div>
        </div>
      </div>
    </section>

    <!-- AI Executive Summary -->
    <section class="section ai-section">
      <h2 class="section-title">🤖 AI Executive Summary</h2>
      <div class="ai-summary-grid">
        <div class="overview-card ai-summary-card">
          <div class="card-label">Gemini Risk Level</div>
          <div class="card-value score" style="color: ${aiRiskLevel === "LOW" ? "#22c55e" : aiRiskLevel === "MEDIUM" ? "#eab308" : aiRiskLevel === "HIGH" ? "#ea580c" : "#dc2626"};">${aiRiskLevel}</div>
        </div>
        <div class="overview-card ai-summary-card">
          <div class="card-label">Production Safe</div>
          <div class="card-value">${aiRiskAssessment.productionSafe ? "Yes" : "No"}</div>
        </div>
        <div class="overview-card ai-summary-card">
          <div class="card-label">AI Score Assessment</div>
          <div class="card-value">${aiRiskAssessment.score || score}/100</div>
        </div>
      </div>
      <div class="ai-summary-box">${aiExecutiveSummary}</div>
    </section>

    <!-- Severity Chart -->
    <section class="section">
      <h2 class="section-title">📈 Severity Distribution</h2>
      <div class="severity-chart">${severityChart}</div>
    </section>

    <!-- Vulnerability Summary -->
    <section class="section">
      <h2 class="section-title">📊 Vulnerability Summary</h2>
      <div class="summary-grid">
        <div class="summary-card critical">
          <div class="summary-icon">⚠️</div>
          <div class="summary-count">${summary.critical || 0}</div>
          <div class="summary-label">Critical</div>
        </div>
        <div class="summary-card high">
          <div class="summary-icon">🔴</div>
          <div class="summary-count">${summary.high || 0}</div>
          <div class="summary-label">High</div>
        </div>
        <div class="summary-card medium">
          <div class="summary-icon">🟡</div>
          <div class="summary-count">${summary.medium || 0}</div>
          <div class="summary-label">Medium</div>
        </div>
        <div class="summary-card low">
          <div class="summary-icon">✅</div>
          <div class="summary-count">${summary.low || 0}</div>
          <div class="summary-label">Low</div>
        </div>
      </div>
    </section>

    <!-- Detailed Vulnerabilities Table -->
    <section class="section">
      <h2 class="section-title">🔍 Detailed Vulnerabilities</h2>
      <div class="table-wrapper">
        <table class="vulnerabilities-table">
          <thead>
            <tr>
              <th>CVE ID</th>
              <th>Vulnerability Name</th>
              <th>Package Name</th>
              <th>Installed Version</th>
              <th>Fixed Version</th>
              <th>Severity</th>
              <th>CVSS Score</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            ${vulnerabilityRows || '<tr><td colspan="8" style="text-align: center; padding: 20px;">No vulnerabilities found</td></tr>'}
          </tbody>
        </table>
        ${omittedVulnerabilityCount > 0 ? `<p class="table-note">Showing the first 200 vulnerabilities. ${omittedVulnerabilityCount} additional findings are summarized in the AI remediation section.</p>` : ""}
      </div>
    </section>

    <!-- AI Vulnerability Insights -->
    <section class="section">
      <h2 class="section-title">🧠 AI Vulnerability Insights</h2>
      <div class="insights-grid">
        ${aiInsightCards || '<div class="no-data">No AI insights available.</div>'}
      </div>
    </section>

    <!-- AI Remediation Plan -->
    <section class="section">
      <h2 class="section-title">🛠️ AI Remediation Plan</h2>
      <div class="recommendations-container">
        ${aiRecommendationCards || recommendationCards}
      </div>
    </section>

    <!-- Docker Hardening Guide -->
    <section class="section">
      <h2 class="section-title">🐳 Docker Hardening Guide</h2>
      <div class="pill-list">
        ${aiHardening.map((item) => `<span class="pill">${item}</span>`).join("")}
      </div>
      <h3 class="subsection-title">Best Practices</h3>
      <ul class="bullet-list">
        ${aiBestPractices.map((item) => `<li>${item}</li>`).join("")}
      </ul>
      <h3 class="subsection-title">Patch Priority</h3>
      <ol class="number-list">
        ${aiPatchPriority.map((item) => `<li>${item}</li>`).join("")}
      </ol>
    </section>

    <!-- Security Recommendations -->
    <section class="section">
      <h2 class="section-title">💡 Security Recommendations</h2>
      <div class="recommendations-container">
        ${recommendationCards}
      </div>
    </section>

    <!-- Footer -->
    <footer class="footer">
      <p>Report generated by ContainerGuard on ${new Date().toLocaleString()}</p>
      <p class="footer-note">This report is confidential and intended for authorized personnel only.</p>
    </footer>
  </div>
</body>
</html>
  `;

  return html;
}

/**
 * Get CSS styling for the report
 */
function getCSS() {
  return `
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      color: #1f2937;
      background: #f9fafb;
      line-height: 1.6;
    }

    .ai-section {
      border: 1px solid rgba(37, 99, 235, 0.12);
      background: linear-gradient(180deg, #f8fbff 0%, #ffffff 100%);
    }

    .ai-summary-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .ai-summary-card {
      min-height: 120px;
    }

    .ai-summary-box {
      background: #0f172a;
      color: #e2e8f0;
      padding: 1.25rem;
      border-radius: 12px;
      font-size: 0.98rem;
      line-height: 1.7;
    }

    .severity-chart {
      display: grid;
      gap: 0.75rem;
    }

    .chart-row {
      display: grid;
      grid-template-columns: 90px 1fr 50px;
      gap: 0.75rem;
      align-items: center;
    }

    .chart-label,
    .chart-value {
      font-size: 0.9rem;
      color: #334155;
      font-weight: 600;
    }

    .chart-bar-track {
      height: 14px;
      border-radius: 999px;
      background: #e2e8f0;
      overflow: hidden;
    }

    .chart-bar {
      height: 100%;
      border-radius: 999px;
    }

    .insights-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1rem;
    }

    .insight-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 1rem;
    }

    .insight-header {
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
      align-items: center;
      margin-bottom: 0.5rem;
    }

    .insight-cve {
      font-family: 'Courier New', monospace;
      font-weight: 700;
      color: #111827;
    }

    .insight-package {
      font-weight: 600;
      margin-bottom: 0.75rem;
      color: #0f172a;
    }

    .pill-list {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }

    .pill {
      display: inline-flex;
      align-items: center;
      padding: 0.5rem 0.85rem;
      border-radius: 999px;
      background: #e0f2fe;
      color: #075985;
      font-size: 0.85rem;
      font-weight: 600;
    }

    .subsection-title {
      margin: 1rem 0 0.5rem;
      font-size: 1rem;
      color: #0f172a;
    }

    .bullet-list,
    .number-list {
      padding-left: 1.25rem;
      color: #334155;
    }

    .bullet-list li,
    .number-list li {
      margin-bottom: 0.5rem;
    }

    .table-note {
      margin-top: 0.75rem;
      color: #64748b;
      font-size: 0.88rem;
      font-style: italic;
    }

    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: white;
    }

    /* Header */
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 40px 30px;
      border-bottom: 4px solid #764ba2;
    }

    .header-content {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 40px;
      flex-wrap: wrap;
    }

    .logo-section {
      display: flex;
      align-items: center;
      gap: 20px;
    }

    .logo {
      font-size: 48px;
    }

    .header h1 {
      font-size: 32px;
      font-weight: 700;
      margin-bottom: 5px;
    }

    .subtitle {
      font-size: 14px;
      opacity: 0.9;
    }

    .report-meta {
      display: flex;
      gap: 30px;
    }

    .meta-item {
      display: flex;
      flex-direction: column;
    }

    .meta-label {
      font-size: 12px;
      opacity: 0.8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .meta-value {
      font-size: 14px;
      font-weight: 600;
      margin-top: 5px;
    }

    /* Sections */
    .section {
      padding: 30px;
      border-bottom: 1px solid #e5e7eb;
    }

    .section:last-of-type {
      border-bottom: none;
    }

    .section-title {
      font-size: 20px;
      font-weight: 700;
      margin-bottom: 20px;
      color: #1f2937;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    /* Overview Grid */
    .overview-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
      margin-bottom: 10px;
    }

    .overview-card {
      background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
      padding: 25px;
      border-radius: 8px;
      border-left: 4px solid #667eea;
    }

    .card-label {
      font-size: 12px;
      font-weight: 600;
      color: #6b7280;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 8px;
    }

    .card-value {
      font-size: 28px;
      font-weight: 700;
      color: #1f2937;
      word-break: break-word;
    }

    .image-name {
      font-size: 16px;
      word-break: break-all;
    }

    .score {
      font-size: 32px;
    }

    /* Summary Grid */
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 15px;
    }

    .summary-card {
      padding: 20px;
      border-radius: 8px;
      text-align: center;
      border: 2px solid #e5e7eb;
      transition: all 0.3s ease;
    }

    .summary-card.critical {
      background: #fee2e2;
      border-color: #dc2626;
    }

    .summary-card.high {
      background: #fed7aa;
      border-color: #ea580c;
    }

    .summary-card.medium {
      background: #fef08a;
      border-color: #eab308;
    }

    .summary-card.low {
      background: #dcfce7;
      border-color: #22c55e;
    }

    .summary-icon {
      font-size: 24px;
      margin-bottom: 10px;
    }

    .summary-count {
      font-size: 32px;
      font-weight: 700;
      color: #1f2937;
      margin-bottom: 5px;
    }

    .summary-label {
      font-size: 12px;
      font-weight: 600;
      color: #6b7280;
      text-transform: uppercase;
    }

    /* Table */
    .table-wrapper {
      overflow-x: auto;
      border-radius: 8px;
      border: 1px solid #e5e7eb;
    }

    .vulnerabilities-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }

    .vulnerabilities-table thead {
      background: #f3f4f6;
      border-bottom: 2px solid #d1d5db;
    }

    .vulnerabilities-table th {
      padding: 12px;
      text-align: left;
      font-weight: 600;
      color: #374151;
      white-space: nowrap;
    }

    .table-cell {
      padding: 12px;
      border-bottom: 1px solid #e5e7eb;
      word-break: break-word;
    }

    .vulnerabilities-table tbody tr:hover {
      background: #fafafa;
    }

    .vuln-title {
      font-weight: 500;
      color: #1f2937;
    }

    .severity-badge {
      display: inline-block;
      padding: 4px 8px;
      border-radius: 4px;
      font-weight: 600;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    .link {
      color: #667eea;
      text-decoration: none;
      font-weight: 600;
      border-bottom: 1px solid #667eea;
    }

    /* Recommendations */
    .recommendations-container {
      display: grid;
      gap: 15px;
    }

    .recommendation-card {
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-left: 4px solid #667eea;
      padding: 20px;
      border-radius: 6px;
      transition: all 0.3s ease;
    }

    .recommendation-card:hover {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
      border-left-color: #764ba2;
    }

    .rec-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      gap: 15px;
      flex-wrap: wrap;
    }

    .rec-title {
      font-size: 15px;
      font-weight: 700;
      color: #1f2937;
      flex: 1;
    }

    .rec-priority {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 4px;
      font-weight: 600;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      white-space: nowrap;
    }

    .rec-description {
      color: #6b7280;
      font-size: 14px;
      margin-bottom: 10px;
    }

    .rec-action {
      color: #1f2937;
      font-size: 13px;
      background: white;
      padding: 10px;
      border-radius: 4px;
      border-left: 2px solid #667eea;
    }

    /* Footer */
    .footer {
      background: #f3f4f6;
      padding: 20px 30px;
      text-align: center;
      border-top: 1px solid #e5e7eb;
      font-size: 12px;
      color: #6b7280;
    }

    .footer-note {
      margin-top: 8px;
      font-style: italic;
      color: #9ca3af;
    }

    /* Print styles */
    @media print {
      body {
        background: white;
      }

      .container {
        box-shadow: none;
      }

      .section {
        page-break-inside: avoid;
      }
    }

    /* Page breaks for PDF */
    @page {
      margin: 0;
      size: A4;
    }
  `;
}

/**
 * Generate PDF from Trivy scan data
 */
async function generatePDF(scanData) {
  let browser;
  try {
    console.log("[PDF] Starting PDF generation...");

    // Generate HTML report
    const htmlContent = generateHTMLReport(scanData);
    console.log("[PDF] HTML generated:", htmlContent.length, "characters");

    // Launch Puppeteer
    console.log("[PDF] Launching Chromium...");
    browser = await puppeteer.launch({
      headless: "new",
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
      ],
    });
    console.log("[PDF] Chromium launched successfully");

    const page = await browser.newPage();
    console.log("[PDF] Page created");

    // Set viewport
    await page.setViewport({ width: 1200, height: 800 });

    // Set content and wait for it to load
    console.log("[PDF] Setting page content...");
    await page.setContent(htmlContent, {
      waitUntil: "networkidle2",
      timeout: 30000,
    });
    console.log("[PDF] Page content set");

    // Wait a bit for rendering (using Promise instead of deprecated waitForTimeout)
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Generate PDF
    console.log("[PDF] Generating PDF from page...");
    const pdfBuffer = await page.pdf({
      format: "A4",
      margin: {
        top: "0px",
        right: "0px",
        bottom: "0px",
        left: "0px",
      },
      printBackground: true,
      preferCSSPageSize: true,
    });

    console.log("[PDF] PDF buffer created:", pdfBuffer.length, "bytes");

    // Validate PDF buffer
    if (!pdfBuffer || pdfBuffer.length === 0) {
      throw new Error("PDF buffer is empty");
    }

    // Check if buffer starts with PDF magic number
    if (
      pdfBuffer[0] !== 0x25 ||
      pdfBuffer[1] !== 0x50 ||
      pdfBuffer[2] !== 0x44 ||
      pdfBuffer[3] !== 0x46
    ) {
      console.error(
        "[PDF] Invalid PDF magic number:",
        Buffer.from(pdfBuffer.slice(0, 4)).toString("hex"),
      );
      throw new Error("Generated PDF has invalid format (missing %PDF header)");
    }

    console.log("[PDF] PDF validation passed - valid PDF format detected");
    await page.close();
    return pdfBuffer;
  } catch (error) {
    console.error("[PDF] Error generating PDF:", error.message);
    console.error("[PDF] Stack trace:", error.stack);
    throw new Error(`PDF generation failed: ${error.message}`);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

module.exports = { generatePDF, generateHTMLReport };
