const { GoogleGenerativeAI } = require("@google/generative-ai");
const logger = require("../utils/logger");

const DEFAULT_MODEL = "gemini-1.5-pro";
const REQUEST_TIMEOUT_MS = 120000;
const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 2000;

const getApiKey = () =>
  process.env.GEMINI_API_KEY || process.env.APIGEMINIKEY || process.env.apigeminikey || "";

const stripCodeFences = (value) =>
  String(value || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

const safeJsonParse = (value) => {
  const text = stripCodeFences(value);

  try {
    return JSON.parse(text);
  } catch (firstError) {
    const startIndex = text.indexOf("{");
    const endIndex = text.lastIndexOf("}");

    if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
      const sliced = text.slice(startIndex, endIndex + 1);
      return JSON.parse(sliced);
    }

    throw firstError;
  }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const buildFallbackAnalysis = (input) => {
  const vulnerabilities = Array.isArray(input.vulnerabilities) ? input.vulnerabilities : [];
  const summary = input.summary || {};
  const critical = Number(summary.critical) || 0;
  const high = Number(summary.high) || 0;
  const medium = Number(summary.medium) || 0;
  const low = Number(summary.low) || 0;
  const total = Number(summary.total) || vulnerabilities.length;
  const score = Number(input.score) || 100;
  const riskLevel = critical > 0 ? "CRITICAL" : high > 5 || score < 50 ? "HIGH" : medium > 10 || score < 75 ? "MEDIUM" : "LOW";

  return {
    success: true,
    model: DEFAULT_MODEL,
    generatedAt: new Date().toISOString(),
    riskLevel,
    productionSafe: riskLevel === "LOW" && critical === 0 && high === 0,
    aiSummary: `Trivy found ${total} vulnerabilities in ${input.image || input.imageName || "the scanned image"}. The current score is ${score}, which indicates ${riskLevel.toLowerCase()} security risk.`,
    executiveSummary:
      "Gemini analysis was unavailable, so this report falls back to deterministic remediation guidance based on the Trivy findings.",
    securityRiskAssessment: {
      score,
      riskLevel,
      productionSafe: riskLevel === "LOW" && critical === 0 && high === 0,
      explanation:
        "The image should not be considered production-safe until critical and high vulnerabilities are addressed.",
    },
    criticalVulnerabilities: vulnerabilities.filter((v) => String(v.severity || "").toUpperCase() === "CRITICAL").slice(0, 10),
    highRiskPackages: vulnerabilities.filter((v) => String(v.severity || "").toUpperCase() === "HIGH").slice(0, 10),
    dockerSecurityWeaknesses: [
      "Use a minimal base image.",
      "Pin image tags and rebuild frequently.",
      "Run containers as non-root.",
    ],
    remediationRecommendations: [
      {
        priority: "CRITICAL",
        title: "Patch critical packages immediately",
        description: `${critical} critical vulnerability/vulnerabilities require urgent remediation.`,
        action: "Upgrade affected packages to patched versions and rebuild the image.",
      },
    ],
    patchPriority: ["Critical CVEs", "High CVEs", "Build pipeline hardening", "Docker hardening"],
    finalConclusion:
      "Apply the recommended upgrades and rebuild the image before promoting it to production.",
    vulnerabilityInsights: vulnerabilities.slice(0, 20).map((item) => ({
      cve: item.cve || item.cveId || "UNKNOWN",
      package: item.package || item.packageName || "unknown",
      severity: String(item.severity || "unknown").toUpperCase(),
      risk: "Review package exposure and confirm if the issue is reachable in your runtime path.",
      impact: "Potential exploitation depends on package usage and network exposure.",
      remediation: item.fixedVersion
        ? `Upgrade ${item.package || item.packageName || "the package"} to ${item.fixedVersion}.`
        : `Upgrade ${item.package || item.packageName || "the package"} to the vendor-patched release.`,
      upgradePath: item.fixedVersion || "Use the latest stable release.",
      secureAlternatives: "Use a minimal image or a maintained base image with active security patches.",
    })),
  };
};

const buildPrompt = (input) => {
  const payload = {
    image: input.image || input.imageName,
    score: input.score,
    summary: input.summary,
    vulnerabilities: (input.vulnerabilities || []).slice(0, 50),
    totalVulnerabilities: Array.isArray(input.vulnerabilities) ? input.vulnerabilities.length : 0,
  };

  return `You are a senior DevSecOps and cloud security analyst.

Analyze the following Trivy scan data and return ONLY valid JSON with this shape:
{
  "aiSummary": string,
  "riskLevel": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
  "productionSafe": boolean,
  "executiveSummary": string,
  "securityRiskAssessment": {
    "score": number,
    "riskLevel": string,
    "productionSafe": boolean,
    "explanation": string
  },
  "criticalVulnerabilities": [
    {
      "cve": string,
      "package": string,
      "severity": string,
      "risk": string,
      "impact": string,
      "remediation": string,
      "upgradePath": string,
      "secureAlternatives": string
    }
  ],
  "highRiskPackages": [string],
  "dockerSecurityWeaknesses": [string],
  "cveExplanations": [
    {
      "cve": string,
      "explanation": string,
      "attackImpact": string,
      "remediation": string
    }
  ],
  "stepByStepRemediation": [string],
  "recommendedPackageUpgrades": [string],
  "dockerHardeningRecommendations": [string],
  "bestPractices": [string],
  "patchPriority": [string],
  "securityPostureEvaluation": string,
  "finalConclusion": string,
  "vulnerabilityInsights": [
    {
      "cve": string,
      "package": string,
      "severity": string,
      "risk": string,
      "impact": string,
      "remediation": string,
      "upgradePath": string,
      "secureAlternatives": string
    }
  ],
  "recommendations": [
    {
      "priority": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO",
      "title": string,
      "description": string,
      "action": string
    }
  ]
}

Requirements:
- Be professional, concise, and cybersecurity-oriented.
- Explain whether the image is production-safe.
- Explain why the score is acceptable or not.
- Include remediation for each vulnerability listed in the input.
- If there are many vulnerabilities, prioritize the most important ones and summarize the rest.
- Do not use markdown fences.
- Do not include any text outside the JSON object.

Input JSON:
${JSON.stringify(payload, null, 2)}`;
};

const isRetryableError = (error) => {
  const status = error?.status || error?.response?.status;
  const message = `${error?.message || ""} ${error?.response?.text || ""}`.toLowerCase();

  return (
    status === 429 ||
    status === 500 ||
    status === 503 ||
    status === 504 ||
    message.includes("quota") ||
    message.includes("rate limit") ||
    message.includes("deadline") ||
    message.includes("timeout") ||
    message.includes("temporarily unavailable")
  );
};

const isModelUnavailableError = (error) => {
  const status = error?.status || error?.response?.status;
  const message = `${error?.message || ""} ${error?.response?.text || ""}`.toLowerCase();

  return (
    status === 404 ||
    message.includes("modelservice.listmodels") ||
    message.includes("is not found") ||
    message.includes("is not supported") ||
    message.includes("not found for api version")
  );
};

const runWithTimeout = async (promiseFactory, timeoutMs) => {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const timeoutError = new Error(`Gemini request timed out after ${timeoutMs}ms`);
      timeoutError.code = "ETIMEDOUT";
      reject(timeoutError);
    }, timeoutMs);
  });

  try {
    return await Promise.race([promiseFactory(), timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
};

const generateAnalysis = async (input, options = {}) => {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("Gemini API key is not configured. Set GEMINI_API_KEY in the environment.");
  }

  const timeoutMs = Number(options.timeoutMs) || REQUEST_TIMEOUT_MS;
  const prompt = buildPrompt(input);
  const ai = new GoogleGenerativeAI(apiKey);
  const modelCandidates = [
    options.model || DEFAULT_MODEL,
    "gemini-1.5-pro-latest",
    "gemini-1.5-flash",
    "gemini-2.0-flash",
  ].filter(Boolean);

  let lastError = null;
  for (const modelName of [...new Set(modelCandidates)]) {
    const model = ai.getGenerativeModel({ model: modelName });

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        logger.info(`[GEMINI] Model=${modelName} attempt=${attempt}/${MAX_RETRIES}`);
        const response = await runWithTimeout(
          () => model.generateContent(prompt),
          timeoutMs,
        );

        const text = response?.response?.text?.() || "";
        const parsed = safeJsonParse(text);
        return {
          success: true,
          model: modelName,
          generatedAt: new Date().toISOString(),
          ...parsed,
        };
      } catch (error) {
        lastError = error;
        logger.warn(`[GEMINI] Attempt ${attempt} failed: ${error.message}`);

        if (isModelUnavailableError(error)) {
          logger.warn(`[GEMINI] Model ${modelName} is unavailable, trying fallback model.`);
          break;
        }

        if (attempt < MAX_RETRIES && isRetryableError(error)) {
          await sleep(RETRY_BASE_DELAY_MS * attempt);
          continue;
        }

        break;
      }
    }
  }

  logger.error(`[GEMINI] Falling back to deterministic analysis: ${lastError?.message || "unknown error"}`);
  return buildFallbackAnalysis(input);
};

module.exports = {
  generateAnalysis,
  buildPrompt,
  safeJsonParse,
  buildFallbackAnalysis,
};