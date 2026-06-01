# 🔧 Manual Trivy Installation Guide

Since automatic download didn't work, follow these manual steps.

---

## Step 1️⃣: Download Trivy

### Option A: Direct Download Link

1. Open your browser and go to:

   ```
   https://github.com/aquasecurity/trivy/releases
   ```

2. Find version **v0.48.3** (look for it in the list)

3. Under "Assets", download:
   ```
   trivy_0.48.3_windows-64bit.zip
   ```

### Option B: Quick Link (Copy & Paste)

If you have wget or curl installed:

```powershell
# Using PowerShell (may require admin)
$ProgressPreference = 'SilentlyContinue'
Invoke-WebRequest -Uri "https://github.com/aquasecurity/trivy/releases/download/v0.48.3/trivy_0.48.3_windows-64bit.zip" -OutFile "$env:USERPROFILE\Downloads\trivy.zip"
```

---

## Step 2️⃣: Extract the ZIP

1. Locate the downloaded file:

   ```
   C:\Users\<YourUsername>\Downloads\trivy_0.48.3_windows-64bit.zip
   ```

2. Right-click → **Extract All...**

3. Extract to:

   ```
   C:\trivy
   ```

   After extraction, you should have:

   ```
   C:\trivy\trivy.exe
   ```

---

## Step 3️⃣: Add to Windows PATH

This makes `trivy` available from any command prompt.

### Using PowerShell (Easiest)

Open **PowerShell as Administrator** and run:

```powershell
# Add C:\trivy to PATH
[Environment]::SetEnvironmentVariable(
    "Path",
    [Environment]::GetEnvironmentVariable("Path", "User") + ";C:\trivy",
    "User"
)

Write-Host "✓ Trivy added to PATH"
Write-Host "Restart PowerShell to apply changes"
```

### Using GUI (Alternative)

1. Press `Win + X` → **System**
2. Click **Advanced system settings**
3. Click **Environment Variables**
4. Under "User variables", click **New**
5. Variable name: `Path`
6. Variable value: `C:\trivy`
7. Click **OK** repeatedly to save
8. Restart PowerShell

---

## Step 4️⃣: Verify Installation

Close PowerShell completely, then open a **new** PowerShell window and run:

```powershell
trivy version
```

You should see output like:

```
Version        : 0.48.3
Vulnerability DB Version : 2024-02-28T00:00:00Z
```

---

## ✅ If It Works

Great! You'll see the version info. Now:

1. Go back to **http://localhost:3000**
2. Try scanning again: `alpine:latest`
3. It should work now!

---

## ❌ If It Still Doesn't Work

### Problem: "trivy is not recognized"

**Solution 1**: Check if file exists

```powershell
Get-Item "C:\trivy\trivy.exe"
```

If it doesn't exist, extraction failed. Try again.

**Solution 2**: Try running with full path

```powershell
C:\trivy\trivy.exe version
```

If this works, PATH isn't set correctly. Repeat Step 3.

**Solution 3**: Restart your entire computer

- Windows sometimes needs a full restart for PATH changes

### Problem: "Connection timed out"

Your network might block GitHub. Try:

1. Use a different network (hotspot)
2. Use a VPN
3. Download from a mirror if available

### Problem: ZIP extraction failed

The file might be corrupted:

1. Delete the ZIP file
2. Download again
3. Make sure you downloaded `windows-64bit` version

---

## 🚀 Using Docker Instead

If Trivy installation is problematic, use Docker:

```powershell
# Pull the Trivy Docker image
docker pull aquasec/trivy

# Test it
docker run --rm aquasec/trivy version
```

Then we can modify the backend to use Docker for scanning.

---

## 📋 Troubleshooting Checklist

- [ ] Downloaded `trivy_0.48.3_windows-64bit.zip`
- [ ] Extracted to `C:\trivy`
- [ ] `C:\trivy\trivy.exe` exists
- [ ] Added `C:\trivy` to PATH
- [ ] Restarted PowerShell
- [ ] Ran `trivy version` successfully
- [ ] Restarted frontend/backend

---

## 🔗 Useful Links

- **Trivy GitHub**: https://github.com/aquasecurity/trivy
- **Releases**: https://github.com/aquasecurity/trivy/releases
- **Documentation**: https://aquasecurity.github.io/trivy/

---

## Quick Command Reference

After installation:

```powershell
# Check version
trivy version

# Scan a local image
trivy image alpine:latest

# Scan with JSON output
trivy image --format json alpine:latest

# Get vulnerability count
trivy image alpine:latest | findstr /c:"critical" /c:"HIGH"
```

---

**Need help?** Make sure both these directories exist:

- [ ] `C:\trivy\` (installation folder)
- [ ] `C:\Windows\System32\` (or any folder in PATH)

---

Once installed, **restart everything**:

1. Close all terminals
2. Close browser
3. Restart backend: `npm run dev` in `c:\Users\Aziz\Desktop\pfa2`
4. Open http://localhost:3000
5. Try scanning again!
