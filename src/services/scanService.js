/**
 * Scan Service
 * Windows-compatible Trivy execution with file-based JSON output.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const logger = require("../utils/logger");

const NODE_SCAN_TIMEOUT_MS = 15 * 60 * 1000;
const TRIVY_TIMEOUT_ARG = "15m";
const TRIVY_RUNTIME = "docker";
const TRIVY_MAX_ATTEMPTS = 3;
const TRIVY_RETRY_DELAY_MS = 2000;

const sanitizeImageName = (imageName) => {
  const sanitized = String(imageName || "").replace(/[^a-zA-Z0-9:/._-]/g, "");
  if (!sanitized) {
    throw new Error("Invalid image name after sanitization");
  }
  return sanitized;
};

const severityMap = {
  CRITICAL: "critical",
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
  UNKNOWN: "unknown",
};

const mapSeverity = (severity) =>
  severityMap[String(severity || "UNKNOWN").toUpperCase()] || "unknown";

const normalizeExecutable = (executable) => {
  const value = String(executable || "").trim();
  if (!value) {
    return "";
  }

  return /\s/.test(value) && !/^".*"$/.test(value) ? `"${value}"` : value;
};

const uniqueValues = (values) =>
  values.filter((value, index, array) => array.indexOf(value) === index);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isExecutableResolutionError = (error) => {
  const message =
    `${error?.message || ""} ${error?.stdout || ""} ${error?.stderr || ""}`
      .toLowerCase()
      .trim();

  return (
    error?.code === "ENOENT" ||
    message.includes("not recognized as an internal or external command") ||
    message.includes("cannot find the path specified") ||
    message.includes("cannot find the file specified") ||
    message.includes("spawn trivy enoent") ||
    message.includes("spawn trivy.exe enoent")
  );
};

const buildTempWorkingDir = (imageName) => {
  const safeName = imageName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return fs.mkdtempSync(path.join(os.tmpdir(), `trivy-${safeName}-`));
};

const removeTempFile = (filePath) => {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (error) {
    logger.warn(`Failed to remove temp file ${filePath}: ${error.message}`);
  }
};

const quoteForLog = (value) => {
  const text = String(value);
  if (!/\s/.test(text) || /^".*"$/.test(text)) {
    return text;
  }

  return `"${text}"`;
};

const buildCommandString = (command, args) =>
  [quoteForLog(command), ...args.map(quoteForLog)].join(" ");

const runSpawnCommand = (
  command,
  args = [],
  timeout = NODE_SCAN_TIMEOUT_MS,
  cwd,
) =>
  new Promise((resolve, reject) => {
    const startedAt = Date.now();
    const shellCommand = normalizeExecutable(command);
    logger.info(`[COMMAND] ${buildCommandString(shellCommand, args)}`);

    const child = spawn(shellCommand, args, {
      shell: true,
      windowsHide: true,
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
      cwd,
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    const finish = (fn, payload) => {
      if (settled) return;
      settled = true;
      fn(payload);
    };

    const timer = setTimeout(() => {
      const timeoutError = new Error(`Trivy scan timed out after ${timeout}ms`);
      timeoutError.code = "ETIMEDOUT";
      logger.error(`[EXIT CODE] timeout after ${timeout}ms`);
      try {
        child.kill("SIGKILL");
      } catch (killError) {
        logger.warn(`Failed to kill timed-out process: ${killError.message}`);
      }
      finish(reject, timeoutError);
    }, timeout);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", (error) => {
      clearTimeout(timer);
      logger.error(`[STDERR] ${error.message}`);
      finish(reject, error);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      const durationMs = Date.now() - startedAt;
      logger.info(`[EXIT CODE] ${code}`);
      logger.info(`[SCAN COMPLETE] durationMs=${durationMs}`);
      logger.info(`[STDOUT]\n${stdout || "<empty>"}`);
      logger.warn(`[STDERR]\n${stderr || "<empty>"}`);

      if (code === 0) {
        finish(resolve, { stdout, stderr, code, durationMs });
        return;
      }

      const error = new Error(
        stderr || stdout || `Command exited with code ${code}`,
      );
      error.code = code;
      error.stdout = stdout;
      error.stderr = stderr;
      error.durationMs = durationMs;
      finish(reject, error);
    });
  });

const detectTrivyPath = async () => {
  const lookupCommand = process.platform === "win32" ? "where" : "which";

  try {
    const { stdout } = await runSpawnCommand(lookupCommand, ["trivy"], 10000);
    const detectedPath =
      stdout
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .find((line) => path.isAbsolute(line)) ||
      stdout
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)[0];

    if (detectedPath) {
      logger.info(`[TRIVY] Detected executable path: ${detectedPath}`);
      return detectedPath;
    }

    logger.warn(`[TRIVY] ${lookupCommand} returned no usable trivy path`);
  } catch (error) {
    logger.warn(`[TRIVY] Path detection failed: ${error.message}`);
  }

  return null;
};

const buildTrivyExecutableCandidates = async () => {
  const detectedPath = await detectTrivyPath();

  return uniqueValues(
    [detectedPath]
      .map((candidate) => String(candidate || "").trim())
      .filter(Boolean),
  );
};

const verifyDockerDaemon = async (timeout = 30000) => {
  logger.info("[DOCKER] Verifying Docker Desktop connection");
  const result = await runSpawnCommand("docker", ["version"], timeout);
  logger.info(`[DOCKER] Connection established in ${result.durationMs}ms`);
  return result;
};

const buildTrivyArgs = (imageName) => [
  "image",
  "--timeout",
  TRIVY_TIMEOUT_ARG,
  "--image-src",
  TRIVY_RUNTIME,
  "--scanners",
  "vuln",
  "--skip-version-check",
  "-f",
  "json",
  "-o",
  "result.json",
  imageName,
];

const isTransientTrivyError = (error) => {
  const message =
    `${error?.message || ""} ${error?.stdout || ""} ${error?.stderr || ""}`
      .toLowerCase()
      .trim();

  return (
    error?.code === "ETIMEDOUT" ||
    message.includes("context deadline exceeded") ||
    message.includes("unable to inspect image") ||
    message.includes("dockerdesktoplinuxengine") ||
    message.includes("docker desktop linux engine") ||
    message.includes("timed out") ||
    message.includes("error during connect") ||
    message.includes("rpc error")
  );
};

const executeTrivyWithRetry = async (
  imageName,
  timeout = NODE_SCAN_TIMEOUT_MS,
  executable = "trivy",
) => {
  let lastError = null;

  for (let attempt = 1; attempt <= TRIVY_MAX_ATTEMPTS; attempt++) {
    try {
      if (attempt > 1) {
        logger.warn(`[TRIVY] Retry attempt ${attempt}/${TRIVY_MAX_ATTEMPTS}`);
      }

      return await executeTrivyWithFile(imageName, timeout, executable);
    } catch (error) {
      lastError = error;

      if (attempt < TRIVY_MAX_ATTEMPTS && isTransientTrivyError(error)) {
        logger.warn(
          `[TRIVY] Transient error on attempt ${attempt}: ${error.message}`,
        );
        await sleep(TRIVY_RETRY_DELAY_MS * attempt);
        continue;
      }

      throw error;
    }
  }

  throw lastError || new Error("Trivy scan failed after retries");
};

const executeTrivyWithFile = async (
  imageName,
  timeout = NODE_SCAN_TIMEOUT_MS,
  executable = "trivy",
) => {
  const workingDirectory = buildTempWorkingDir(imageName);
  const outputFile = path.join(workingDirectory, "result.json");
  const args = buildTrivyArgs(imageName);

  logger.info(`[SCAN START] ${imageName}`);
  logger.info(`[TRIVY] runtime used: ${TRIVY_RUNTIME}`);
  logger.info(`[TRIVY] Using executable: ${executable}`);

  try {
    await runSpawnCommand(executable, args, timeout, workingDirectory);

    if (!fs.existsSync(outputFile)) {
      throw new Error(`Trivy did not create output file: ${outputFile}`);
    }

    const rawJson = fs.readFileSync(outputFile, "utf8");
    logger.info(`[TRIVY] Read JSON file: ${outputFile}`);
    return rawJson;
  } finally {
    removeTempFile(outputFile);
    try {
      fs.rmSync(workingDirectory, { recursive: true, force: true });
    } catch (error) {
      logger.warn(
        `Failed to remove temp directory ${workingDirectory}: ${error.message}`,
      );
    }
  }
};

const parseTrivyResult = (trivyResult) => {
  const summary = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    unknown: 0,
    total: 0,
    score: 100,
  };

  const vulnerabilities = [];

  if (!trivyResult) {
    logger.warn("Empty Trivy result payload");
    return { summary, vulnerabilities };
  }

  const results = Array.isArray(trivyResult.Results) ? trivyResult.Results : [];
  logger.info(`[TRIVY] Total Results length: ${results.length}`);

  for (let index = 0; index < results.length; index++) {
    const section = results[index];
    if (!section) continue;

    const target = section.Target || section.Type || `Result ${index}`;
    const sectionVulnerabilities = Array.isArray(section.Vulnerabilities)
      ? section.Vulnerabilities
      : [];

    logger.info(
      `[TRIVY] Section ${index + 1}/${results.length} (${target}) vulnerabilities: ${sectionVulnerabilities.length}`,
    );

    for (const vuln of sectionVulnerabilities) {
      if (!vuln) continue;

      const severity = mapSeverity(vuln.Severity);
      if (summary[severity] !== undefined) {
        summary[severity] += 1;
      } else {
        summary.unknown += 1;
      }

      vulnerabilities.push({
        cveId: vuln.VulnerabilityID || vuln.VulnID || vuln.CVE || "UNKNOWN",
        severity,
        packageName:
          vuln.PkgName ||
          vuln.PackageName ||
          section.Name ||
          target ||
          "unknown",
        installedVersion: vuln.InstalledVersion || vuln.Installed || "unknown",
        fixedVersion: vuln.FixedVersion || vuln.Fixed || null,
        description: vuln.Description || vuln.Title || "No description",
        references: Array.isArray(vuln.References) ? vuln.References : [],
        target,
      });
    }
  }

  summary.total =
    summary.critical +
    summary.high +
    summary.medium +
    summary.low +
    summary.unknown;
  summary.score = calculateScore(summary);

  logger.info(`[TRIVY] Final counts: ${JSON.stringify(summary)}`);
  return { summary, vulnerabilities };
};

const calculateScore = (summary) => {
  if (!summary) return 100;
  const { critical = 0, high = 0, medium = 0, low = 0 } = summary;
  const score = 100 - (critical * 10 + high * 5 + medium * 2 + low * 1);
  return Math.max(0, Math.round(score));
};

const scanImage = async (imageName) => {
  const sanitizedImageName = sanitizeImageName(imageName);
  const timeout = Math.min(
    NODE_SCAN_TIMEOUT_MS,
    parseInt(process.env.TRIVY_TIMEOUT || String(NODE_SCAN_TIMEOUT_MS), 10),
  );

  try {
    await verifyDockerDaemon(Math.min(timeout, 30000));
  } catch (error) {
    logger.error(`[DOCKER] Connection failed: ${error.message}`);
    throw new Error(
      `Docker Desktop is not available. Trivy is forced to use Docker runtime only. ${error.message}`,
    );
  }

  const fallbackCandidates = await buildTrivyExecutableCandidates();
  const fallbackExecutable = fallbackCandidates[0] || null;

  let rawJson;
  let runtimeUsed = "trivy";

  try {
    logger.info("[TRIVY] Attempting direct executable: trivy");
    rawJson = await executeTrivyWithRetry(sanitizedImageName, timeout, "trivy");
  } catch (directError) {
    if (!isExecutableResolutionError(directError)) {
      throw directError;
    }

    logger.warn(
      `[TRIVY] Direct trivy execution failed: ${directError.message}`,
    );

    if (!fallbackExecutable) {
      throw new Error(
        "Trivy is not installed or not discoverable. Install Trivy or set TRIVY_PATH, then retry.",
      );
    }

    logger.info(
      `[TRIVY] Falling back to detected executable: ${fallbackExecutable}`,
    );
    runtimeUsed = fallbackExecutable;
    rawJson = await executeTrivyWithRetry(
      sanitizedImageName,
      timeout,
      fallbackExecutable,
    );
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch (error) {
    throw new Error(`Invalid JSON returned by Trivy: ${error.message}`);
  }

  const { summary, vulnerabilities } = parseTrivyResult(parsedJson);

  return {
    success: true,
    summary,
    vulnerabilities,
    raw: parsedJson,
    runtime: TRIVY_RUNTIME,
    executable: runtimeUsed,
  };
};

module.exports = {
  scanImage,
  parseTrivyResult,
  calculateScore,
  sanitizeImageName,
  verifyDockerDaemon,
  detectTrivyPath,
  buildTrivyExecutableCandidates,
  buildTrivyArgs,
  executeTrivyWithRetry,
  runSpawnCommand,
};
