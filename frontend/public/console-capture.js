// Add to frontend index.html in a <script> tag to capture console output
(function () {
  // Capture all console logs
  const logs = [];
  const originalLog = console.log;
  const originalError = console.error;
  const originalWarn = console.warn;

  function addLog(type, args) {
    const message = Array.from(args)
      .map((arg) => {
        if (typeof arg === "object") {
          try {
            return JSON.stringify(arg, null, 2);
          } catch (e) {
            return String(arg);
          }
        }
        return String(arg);
      })
      .join(" ");

    logs.push({
      time: new Date().toISOString(),
      type: type,
      message: message,
    });

    // Keep only last 100 logs
    if (logs.length > 100) {
      logs.shift();
    }

    // Also output to console
    const output = `[${type.toUpperCase()}] ${message}`;
    console.original = console.original || originalLog;
    console.original(output);
  }

  console.log = function (...args) {
    addLog("log", args);
  };
  console.error = function (...args) {
    addLog("error", args);
  };
  console.warn = function (...args) {
    addLog("warn", args);
  };

  // Make logs accessible
  window.showConsoleLogs = function () {
    console.original("=== CONSOLE LOGS ===");
    logs.forEach((log) => {
      console.original(`${log.time} [${log.type}] ${log.message}`);
    });
    console.original("=== END LOGS ===");
  };

  window.saveLogs = function () {
    const logsText = logs
      .map((l) => `${l.time} [${l.type}] ${l.message}`)
      .join("\n");
    const blob = new Blob([logsText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "console-logs.txt";
    link.click();
  };
})();

// Usage in browser console:
// showConsoleLogs() - shows all captured logs
// saveLogs() - downloads logs to file
