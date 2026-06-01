/**
 * ContainerGuard Frontend
 * Main application logic
 */

const API_URL = "http://localhost:5000/api";
let authToken = localStorage.getItem("token");
let scanLoadingState = {
  active: false,
  startedAt: null,
  timerId: null,
  rotateId: null,
  abortController: null,
};
let emailModalState = {
  reportId: null,
  imageName: null,
};

const SCAN_TIMEOUT_MS = 10 * 60 * 1000;
const SCAN_LOADING_MESSAGES = [
  "Scanning Docker image with Trivy...",
  "Analyzing vulnerabilities...",
  "Generating security report...",
];

// ==================== Initialization ====================

document.addEventListener("DOMContentLoaded", () => {
  checkBackendStatus();
  initializeEmailModal();
  if (authToken) {
    showAppSection();
    loadUserInfo();
    loadScans();
  } else {
    showAuthSection();
  }
});

// ==================== Backend Status ====================

async function checkBackendStatus() {
  try {
    const response = await fetch("http://localhost:5000/health");
    const data = await response.json();
    document.getElementById("backendStatus").textContent = "✓ Connected";
    document.getElementById("backendStatus").style.color = "#16a34a";
  } catch (error) {
    document.getElementById("backendStatus").textContent = "✗ Disconnected";
    document.getElementById("backendStatus").style.color = "#dc2626";
  }
}

// ==================== UI Navigation ====================

function switchTab(tabName) {
  // Hide all tabs
  document.querySelectorAll(".tab-content").forEach((tab) => {
    tab.classList.remove("active");
  });
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.remove("active");
  });

  // Show selected tab
  document.getElementById(tabName + "Tab").classList.add("active");
  event.target.classList.add("active");
}

function showAuthSection() {
  document.getElementById("authSection").style.display = "block";
  document.getElementById("appSection").style.display = "none";
  document.getElementById("userInfo").style.display = "none";
}

function showAppSection() {
  document.getElementById("authSection").style.display = "none";
  document.getElementById("appSection").style.display = "block";
  document.getElementById("userInfo").style.display = "flex";
}

function initializeEmailModal() {
  const modal = document.getElementById("emailModal");
  const closeBtn = document.getElementById("emailModalClose");
  const cancelBtn = document.getElementById("cancelEmailBtn");
  const form = document.getElementById("emailReportForm");

  if (!modal || !form) {
    return;
  }

  closeBtn?.addEventListener("click", closeEmailModal);
  cancelBtn?.addEventListener("click", closeEmailModal);
  form.addEventListener("submit", handleSendReportEmail);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeEmailModal();
    }
  });
}

// ==================== Authentication ====================

async function handleLogin(event) {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;
  const messageDiv = document.getElementById("loginMessage");

  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (response.ok) {
      authToken = data.data.token;
      localStorage.setItem("token", authToken);
      localStorage.setItem("user", JSON.stringify(data.data.user));

      showMessage(messageDiv, "Login successful! Redirecting...", "success");

      setTimeout(() => {
        showAppSection();
        loadUserInfo();
        loadScans();
        document.getElementById("loginForm").reset();
      }, 500);
    } else {
      showMessage(messageDiv, data.message || "Login failed", "error");
    }
  } catch (error) {
    showMessage(messageDiv, "Error: " + error.message, "error");
  }
}

async function handleRegister(event) {
  event.preventDefault();

  const email = document.getElementById("registerEmail").value;
  const password = document.getElementById("registerPassword").value;
  const role = document.getElementById("registerRole").value;
  const messageDiv = document.getElementById("registerMessage");

  try {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, role }),
    });

    const data = await response.json();

    if (response.ok) {
      authToken = data.data.token;
      localStorage.setItem("token", authToken);
      localStorage.setItem("user", JSON.stringify(data.data.user));

      showMessage(
        messageDiv,
        "Registration successful! Redirecting...",
        "success",
      );

      setTimeout(() => {
        showAppSection();
        loadUserInfo();
        loadScans();
        document.getElementById("registerForm").reset();
      }, 500);
    } else {
      showMessage(messageDiv, data.message || "Registration failed", "error");
    }
  } catch (error) {
    showMessage(messageDiv, "Error: " + error.message, "error");
  }
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  authToken = null;
  showAuthSection();
  document.getElementById("loginForm").reset();
  document.getElementById("registerForm").reset();
}

function loadUserInfo() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  document.getElementById("userEmail").textContent = user.email || "User";
}

// ==================== Scans ====================

async function handleCreateScan(event) {
  event.preventDefault();

  const imageName = document.getElementById("imageName").value;
  const messageDiv = document.getElementById("scanMessage");
  const submitButton = document.getElementById("scanSubmitBtn");

  if (!authToken) {
    showMessage(messageDiv, "Please login first", "error");
    return;
  }

  if (scanLoadingState.active) {
    showMessage(messageDiv, "A scan is already running. Please wait.", "info");
    return;
  }

  startScanLoading(imageName);

  try {
    const response = await fetchWithTimeout(
      `${API_URL}/scans`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ imageName }),
      },
      SCAN_TIMEOUT_MS,
    );

    const data = await response.json();

    if (response.ok) {
      stopScanLoading();
      showMessage(messageDiv, "Scan started successfully!", "success");
      document.getElementById("scanForm").reset();
      setTimeout(() => loadScans(), 1000);
    } else {
      showMessage(messageDiv, data.message || "Scan failed", "error");
      stopScanLoading();
    }
  } catch (error) {
    showMessage(messageDiv, "Error: " + error.message, "error");
    stopScanLoading();
  } finally {
    if (submitButton && !scanLoadingState.active) {
      submitButton.disabled = false;
      submitButton.textContent = "Start Scan";
    }
  }
}

async function loadScans() {
  if (!authToken) return;

  const scansList = document.getElementById("scansList");

  try {
    const response = await fetch(`${API_URL}/scans?limit=20`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    const data = await response.json();

    if (response.ok) {
      const scans = data.data.scans;

      // Update stats
      const completed = scans.filter((s) => s.status === "completed").length;
      const failed = scans.filter((s) => s.status === "failed").length;

      document.getElementById("totalScans").textContent = scans.length;
      document.getElementById("completedScans").textContent = completed;
      document.getElementById("failedScans").textContent = failed;

      // Display scans
      if (scans.length === 0) {
        scansList.innerHTML = "<p>No scans yet. Create one to get started!</p>";
      } else {
        scansList.innerHTML = scans
          .map((scan) => renderScanCard(scan))
          .join("");

        // Add event listeners for view buttons
        document.querySelectorAll(".btn-view-details").forEach((btn) => {
          btn.addEventListener("click", () =>
            viewScanDetails(btn.dataset.scanId),
          );
        });

        document.querySelectorAll(".btn-view-report").forEach((btn) => {
          btn.addEventListener("click", () => viewReport(btn.dataset.scanId));
        });

        document.querySelectorAll(".btn-generate-ai-report").forEach((btn) => {
          btn.addEventListener("click", () =>
            generateAiReport(btn.dataset.scanId, btn),
          );
        });

        document.querySelectorAll(".btn-download-ai-report").forEach((btn) => {
          btn.addEventListener("click", () =>
            downloadAiReport(btn.dataset.scanId, btn),
          );
        });

        document.querySelectorAll(".btn-send-report").forEach((btn) => {
          btn.addEventListener("click", () =>
            openEmailModal(btn.dataset.scanId, btn.dataset.imageName),
          );
        });

        document.querySelectorAll(".btn-delete-scan").forEach((btn) => {
          btn.addEventListener("click", () => deleteScan(btn.dataset.scanId));
        });
      }
    }
  } catch (error) {
    console.error("Error loading scans:", error);
  }
}

function renderScanCard(scan) {
  const scoreClass =
    scan.score >= 80
      ? "score-excellent"
      : scan.score >= 60
        ? "score-good"
        : scan.score >= 40
          ? "score-warning"
          : "score-critical";

  const statusClass = `status-${scan.status}`;
  const date = new Date(scan.createdAt).toLocaleString();
  const completedDate = scan.completedAt
    ? new Date(scan.completedAt).toLocaleString()
    : "In progress";
  const reportStatus = scan.reportStatus || "pending";
  const hasPdf = Boolean(scan.pdfPath);

  return `
        <div class="scan-card">
            <div class="scan-card-header">
                <div>
                    <div class="scan-title">${escapeHtml(scan.imageName)}</div>
                    <div class="scan-date">Scanned: ${date}</div>
                </div>
                <span class="scan-status ${statusClass}">${scan.status.toUpperCase()}</span>
            </div>

            ${
              scan.status === "completed"
                ? `
                <div class="scan-score ${scoreClass}">
                    ${scan.score}%
                </div>

                <div class="scan-grid">
                    <div class="scan-stat">
                        <span class="scan-stat-number critical">${scan.summary.critical}</span>
                        <span class="scan-stat-label">Critical</span>
                    </div>
                    <div class="scan-stat">
                        <span class="scan-stat-number high">${scan.summary.high}</span>
                        <span class="scan-stat-label">High</span>
                    </div>
                    <div class="scan-stat">
                        <span class="scan-stat-number medium">${scan.summary.medium}</span>
                        <span class="scan-stat-label">Medium</span>
                    </div>
                    <div class="scan-stat">
                        <span class="scan-stat-number low">${scan.summary.low}</span>
                        <span class="scan-stat-label">Low</span>
                    </div>
                </div>

                <div class="scan-date">Completed: ${completedDate}</div>
                <div class="scan-date">AI report: ${reportStatus.toUpperCase()}</div>
            `
                : scan.status === "failed"
                  ? `
                <div style="color: #dc2626; padding: 1rem; background: #fee2e2; border-radius: 6px;">
                    <strong>Error:</strong> ${escapeHtml(scan.errorMessage || "Unknown error")}
                </div>
            `
                  : `
                <div style="color: #1e40af; padding: 1rem;">
                    Scanning in progress... <span class="spinner"></span>
                </div>
            `
            }

            <div class="scan-actions">
                <button class="btn-secondary btn-view-details" data-scan-id="${scan._id}">
                    View Details
                </button>
                ${
                  scan.status === "completed"
                    ? `<button class="btn-primary btn-view-report" data-scan-id="${scan._id}">
                    📊 View Report
                </button>`
                    : ""
                }
                ${
                  scan.status === "completed"
                    ? `<button class="btn-secondary btn-generate-ai-report" data-scan-id="${scan._id}">
                  ${reportStatus === "generated" ? "Regenerate AI Report" : "Generate AI Report"}
                </button>`
                    : ""
                }
                ${
                  scan.status === "completed" && hasPdf
                    ? `<button class="btn-primary btn-download-ai-report" data-scan-id="${scan._id}">
                  Download AI PDF
                </button>`
                    : ""
                }
                ${
                  scan.status === "completed"
                    ? `<button class="btn-email btn-send-report" data-scan-id="${scan._id}" data-image-name="${escapeHtml(scan.imageName)}">
                    📧 Send Report
                </button>`
                    : ""
                }
                <button class="btn-danger btn-delete-scan" data-scan-id="${scan._id}">
                    Delete
                </button>
            </div>
        </div>
    `;
}

async function viewScanDetails(scanId) {
  if (!authToken) return;

  try {
    const response = await fetch(`${API_URL}/scans/${scanId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    const data = await response.json();

    if (response.ok) {
      const scan = data.data.scan;
      const vulns = data.data.vulnerabilities || [];

      let details = `
                <h3>${escapeHtml(scan.imageName)}</h3>
                <p><strong>Status:</strong> ${scan.status}</p>
                <p><strong>Score:</strong> ${scan.score}%</p>
                <p><strong>Created:</strong> ${new Date(scan.createdAt).toLocaleString()}</p>
            `;

      if (vulns.length > 0) {
        details += "<h4>Top Vulnerabilities:</h4><ul>";
        vulns.slice(0, 10).forEach((v) => {
          details += `<li><strong>[${v.severity.toUpperCase()}]</strong> ${escapeHtml(v.cveId)} - ${escapeHtml(v.packageName)}</li>`;
        });
        details += "</ul>";
      }

      alert(details);
    }
  } catch (error) {
    alert("Error loading scan details: " + error.message);
  }
}

async function viewReport(scanId) {
  if (!authToken) {
    alert("Please login first");
    return;
  }

  // Navigate to report page with scan ID
  window.location.href = `./report.html?id=${scanId}`;
}

async function generateAiReport(scanId, button) {
  if (!authToken) {
    alert("Please login first");
    return;
  }

  const originalLabel = button?.textContent || "Generate AI Report";

  try {
    if (button) {
      button.disabled = true;
      button.textContent = "Generating...";
    }

    const response = await fetch(`${API_URL}/scans/${scanId}/ai-report`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
    });

    const data = await response.json();

    if (response.ok) {
      alert("AI report generated successfully");
      loadScans();
      return data;
    }

    throw new Error(data.message || "Failed to generate AI report");
  } catch (error) {
    alert("Error generating AI report: " + error.message);
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = originalLabel;
    }
  }
}

async function downloadAiReport(scanId, button) {
  if (!authToken) {
    alert("Please login first");
    return;
  }

  const originalLabel = button?.textContent || "Download AI PDF";

  try {
    if (button) {
      button.disabled = true;
      button.textContent = "Preparing PDF...";
    }

    const response = await fetch(`${API_URL}/scans/${scanId}/ai-report/pdf`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(errorBody || `PDF download failed (${response.status})`);
    }

    const blob = await response.blob();
    const objectUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `containerguard-ai-report-${scanId}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(objectUrl);
  } catch (error) {
    alert("Error downloading AI report: " + error.message);
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = originalLabel;
    }
  }
}

function openEmailModal(reportId, imageName) {
  const modal = document.getElementById("emailModal");
  const reportIdInput = document.getElementById("emailReportId");
  const recipientInput = document.getElementById("recipientEmail");
  const messageInput = document.getElementById("emailMessage");
  const modalMessage = document.getElementById("emailModalMessage");
  const modalTitle = document.getElementById("emailModalTitle");

  if (!modal || !reportIdInput || !recipientInput || !modalTitle) {
    return;
  }

  emailModalState.reportId = reportId;
  emailModalState.imageName = imageName;
  reportIdInput.value = reportId;
  recipientInput.value = "";
  if (messageInput) messageInput.value = "";

  if (modalMessage) {
    modalMessage.className = "message";
    modalMessage.textContent = "";
  }

  modalTitle.textContent = `📧 Send Report - ${imageName}`;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  recipientInput.focus();
}

function closeEmailModal() {
  const modal = document.getElementById("emailModal");
  const modalMessage = document.getElementById("emailModalMessage");

  if (modal) {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }

  if (modalMessage) {
    modalMessage.className = "message";
    modalMessage.textContent = "";
  }

  emailModalState.reportId = null;
  emailModalState.imageName = null;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

async function handleSendReportEmail(event) {
  event.preventDefault();

  const recipientInput = document.getElementById("recipientEmail");
  const messageInput = document.getElementById("emailMessage");
  const reportIdInput = document.getElementById("emailReportId");
  const sendButton = document.getElementById("sendEmailBtn");
  const modalMessage = document.getElementById("emailModalMessage");

  const email = String(recipientInput?.value || "").trim();
  const message = String(messageInput?.value || "").trim();
  const reportId = String(reportIdInput?.value || "").trim();

  if (!email || !isValidEmail(email)) {
    showMessage(modalMessage, "Please enter a valid recipient email.", "error");
    recipientInput?.focus();
    return;
  }

  if (!reportId) {
    showMessage(
      modalMessage,
      "Missing report ID. Please reopen the modal.",
      "error",
    );
    return;
  }

  if (!authToken) {
    showMessage(
      modalMessage,
      "Your session expired. Please login again.",
      "error",
    );
    return;
  }

  const originalLabel = sendButton?.textContent || "Send Report";

  try {
    if (sendButton) {
      sendButton.disabled = true;
      sendButton.textContent = "Sending...";
    }

    const response = await fetch(`${API_URL}/reports/send-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        email,
        reportId,
        message,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data?.message || "Failed to send report email");
    }

    showMessage(modalMessage, "Report sent successfully.", "success");
    setTimeout(() => {
      closeEmailModal();
    }, 900);
  } catch (error) {
    showMessage(modalMessage, `Error: ${error.message}`, "error");
  } finally {
    if (sendButton) {
      sendButton.disabled = false;
      sendButton.textContent = originalLabel;
    }
  }
}

async function deleteScan(scanId) {
  if (!confirm("Are you sure you want to delete this scan?")) return;

  if (!authToken) return;

  try {
    const response = await fetch(`${API_URL}/scans/${scanId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${authToken}` },
    });

    if (response.ok) {
      alert("Scan deleted successfully");
      loadScans();
    } else {
      alert("Failed to delete scan");
    }
  } catch (error) {
    alert("Error: " + error.message);
  }
}

// ==================== Utilities ====================

function showMessage(element, message, type) {
  element.textContent = message;
  element.className = `message show ${type}`;
  setTimeout(() => {
    element.classList.remove("show");
  }, 5000);
}

function startScanLoading(imageName) {
  const scanSection = document.querySelector(".scan-section");
  const loadingPanel = document.getElementById("scanLoading");
  const submitButton = document.getElementById("scanSubmitBtn");
  const loadingImage = document.getElementById("scanLoadingImage");
  const loadingTimer = document.getElementById("scanLoadingTimer");
  const subtitle = document.getElementById("scanLoadingSubtitle");
  const steps = SCAN_LOADING_MESSAGES.map((_, index) =>
    document.getElementById(`loadingStep${index + 1}`),
  );

  scanLoadingState.active = true;
  scanLoadingState.startedAt = Date.now();
  scanLoadingState.abortController = new AbortController();

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Scanning...";
  }

  if (scanSection) {
    scanSection.classList.add("is-scanning");
  }

  if (loadingPanel) {
    loadingPanel.style.display = "block";
    requestAnimationFrame(() => loadingPanel.classList.add("visible"));
  }

  if (loadingImage) {
    loadingImage.textContent = imageName;
  }

  const updateTimer = () => {
    const elapsedSeconds = Math.floor(
      (Date.now() - scanLoadingState.startedAt) / 1000,
    );
    const minutes = String(Math.floor(elapsedSeconds / 60)).padStart(2, "0");
    const seconds = String(elapsedSeconds % 60).padStart(2, "0");
    if (loadingTimer) {
      loadingTimer.textContent = `Scanning... ${minutes}:${seconds}`;
    }
  };

  let messageIndex = 0;
  const rotateMessage = () => {
    messageIndex = (messageIndex + 1) % SCAN_LOADING_MESSAGES.length;
    if (subtitle) {
      subtitle.textContent = SCAN_LOADING_MESSAGES[messageIndex];
    }

    steps.forEach((step, index) => {
      if (!step) return;
      step.classList.toggle("active", index === messageIndex);
    });
  };

  updateTimer();
  rotateMessage();

  scanLoadingState.timerId = setInterval(updateTimer, 1000);
  scanLoadingState.rotateId = setInterval(rotateMessage, 2500);
}

function stopScanLoading() {
  const scanSection = document.querySelector(".scan-section");
  const loadingPanel = document.getElementById("scanLoading");
  const submitButton = document.getElementById("scanSubmitBtn");
  const loadingTimer = document.getElementById("scanLoadingTimer");
  const subtitle = document.getElementById("scanLoadingSubtitle");
  const loadingImage = document.getElementById("scanLoadingImage");

  scanLoadingState.active = false;

  if (scanLoadingState.timerId) {
    clearInterval(scanLoadingState.timerId);
    scanLoadingState.timerId = null;
  }

  if (scanLoadingState.rotateId) {
    clearInterval(scanLoadingState.rotateId);
    scanLoadingState.rotateId = null;
  }

  if (scanLoadingState.abortController) {
    scanLoadingState.abortController.abort();
    scanLoadingState.abortController = null;
  }

  if (submitButton) {
    submitButton.disabled = false;
    submitButton.textContent = "Start Scan";
  }

  if (scanSection) {
    scanSection.classList.remove("is-scanning");
  }

  if (loadingPanel) {
    loadingPanel.classList.remove("visible");
    setTimeout(() => {
      if (!scanLoadingState.active) {
        loadingPanel.style.display = "none";
      }
    }, 350);
  }

  if (loadingTimer) {
    loadingTimer.textContent = "Scanning... 00:00";
  }

  if (subtitle) {
    subtitle.textContent = SCAN_LOADING_MESSAGES[0];
  }

  if (loadingImage) {
    loadingImage.textContent = "-";
  }

  document.querySelectorAll(".loading-step").forEach((step, index) => {
    step.classList.toggle("active", index === 0);
  });
}

async function fetchWithTimeout(
  url,
  options = {},
  timeoutMs = SCAN_TIMEOUT_MS,
) {
  const signalController =
    scanLoadingState.abortController || new AbortController();
  const timeoutId = setTimeout(() => signalController.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: signalController.signal,
    });
    return response;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Scan request timed out. Please try again.");
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Auto-refresh scans every 10 seconds
setInterval(() => {
  if (
    authToken &&
    document.getElementById("appSection").style.display !== "none"
  ) {
    loadScans();
  }
}, 10000);
