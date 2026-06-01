# Testing Docker Image Names - ContainerGuard Guide

This guide shows you how to test container vulnerability scanning with various Docker images.

---

## 📋 Valid Docker Image Name Formats

### Basic Format

```
image:tag
```

Examples:

- `alpine:latest`
- `node:18-alpine`
- `ubuntu:22.04`

### With Registry

```
registry.com/image:tag
```

Examples:

- `docker.io/library/alpine:latest`
- `gcr.io/project/image:tag`
- `quay.io/image:tag`

### Supported Patterns

✅ `image` (uses 'latest' tag)
✅ `image:tag`
✅ `registry.com/image`
✅ `registry.com/image:tag`
✅ `registry.com:port/image:tag`

---

## 🧪 Test Images by Risk Level

### LOW RISK (Modern, Well-Maintained)

**Best for basic testing**

```
alpine:latest          # Minimal, few vulnerabilities
alpine:3.18            # Specific version
python:3.11-slim       # Python slim variant
golang:1.21-alpine     # Go language
```

**Expected Results**:

- Score: 70-95%
- Critical: 0-1
- High: 0-3
- Medium: 0-5

---

### MEDIUM RISK (Standard Images)

**Good for testing vulnerability detection**

```
ubuntu:22.04           # Ubuntu LTS
debian:bookworm        # Debian latest
node:18                # Node.js standard
node:18-alpine         # Node.js alpine
postgres:15            # PostgreSQL
```

**Expected Results**:

- Score: 50-85%
- Critical: 0-2
- High: 2-8
- Medium: 5-15

---

### HIGH RISK (Older Versions)

**For demonstrating real vulnerabilities**

```
ubuntu:20.04           # Older Ubuntu LTS
debian:bullseye        # Older Debian
node:14                # Old Node.js version
python:3.8             # Old Python
postgres:11            # Old PostgreSQL
```

**Expected Results**:

- Score: 30-70%
- Critical: 1-5
- High: 5-20
- Medium: 10-30

---

### VERY HIGH RISK (Ancient/EOL Images)

**For demonstrating critical issues**

```
ubuntu:18.04           # Very old Ubuntu
node:12                # Very old Node.js
python:3.6             # EOL Python version
centos:7               # CentOS 7
```

⚠️ **Warning**: May take longer to scan due to many vulnerabilities

**Expected Results**:

- Score: 0-40%
- Critical: 5-20+
- High: 20-50+
- Medium: 50-100+

---

## 🚀 Testing via Web UI

### Step 1: Open Frontend

```
http://localhost:3000
```

### Step 2: Register/Login

- Email: `test@example.com`
- Password: `TestPassword123`

### Step 3: Enter Image Name

In the "Docker Image Name" field, paste:

```
alpine:latest
```

### Step 4: Click "Start Scan"

### Step 5: View Results

- **Score**: Risk percentage (0-100)
- **Severity Counts**: Critical, High, Medium, Low
- **Status**: scanning → completed

---

## 🧬 Testing via API (PowerShell)

### 1. Register User

```powershell
$register = @{
    email = "tester@example.com"
    password = "TestPassword123"
    role = "developer"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/register" `
  -Method POST `
  -Headers @{"Content-Type"="application/json"} `
  -Body $register `
  -UseBasicParsing

$data = $response.Content | ConvertFrom-Json
$token = $data.data.token
Write-Host "Token: $token"
```

### 2. Create Scan

```powershell
$scan = @{
    imageName = "alpine:latest"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://localhost:5000/api/scans" `
  -Method POST `
  -Headers @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
  } `
  -Body $scan `
  -UseBasicParsing

$result = $response.Content | ConvertFrom-Json
$result.data | ConvertTo-Json -Depth 10 | Write-Host
```

### 3. Get Scan Results

```powershell
$scanId = $result.data.scan._id

$response = Invoke-WebRequest -Uri "http://localhost:5000/api/scans/$scanId" `
  -Method GET `
  -Headers @{"Authorization" = "Bearer $token"} `
  -UseBasicParsing

$scanData = $response.Content | ConvertFrom-Json
Write-Host "Score: $($scanData.data.scan.score)%"
Write-Host "Summary: $($scanData.data.scan.summary | ConvertTo-Json)"
Write-Host "Vulnerabilities: $($scanData.data.vulnerabilities.Count)"
```

---

## 🎯 Test Scenarios

### Scenario 1: Basic Functionality

**Objective**: Verify scanning works

**Steps**:

1. Scan `alpine:latest`
2. Wait for completion
3. Verify score appears
4. Check vulnerability count > 0

**Expected Results**:

- ✅ Status changes from "scanning" to "completed"
- ✅ Score displays (e.g., "82%")
- ✅ Severity counts show
- ✅ Response time < 60 seconds

---

### Scenario 2: Compare Risk Levels

**Objective**: Compare vulnerability counts across versions

**Images to Scan**:

```
alpine:latest      # Low risk
alpine:3.12        # Medium risk
alpine:3.8         # Higher risk
```

**Compare**:

- Which had the most vulnerabilities?
- Critical vulnerability differences?
- How does score vary by version?

---

### Scenario 3: Real-World App Stack

**Objective**: Scan images from a typical application

**Images**:

```
node:18-alpine         # Backend
postgres:15            # Database
nginx:1.24-alpine      # Web server
redis:7-alpine         # Cache
```

**Compare vulnerability profiles**:

- Which has most CVEs?
- Which are critical?
- Which need updates?

---

### Scenario 4: EOL vs Modern

**Objective**: Test end-of-life vs current versions

**Compare Pairs**:

```
ubuntu:20.04  vs  ubuntu:22.04
node:14       vs  node:18
python:3.8    vs  python:3.11
```

**Observe**:

- Score difference: How much safer is the newer version?
- Critical CVEs: Do older versions have fixable issues?
- Update impact: Is updating worthwhile?

---

## 📊 Sample Results Reference

### Alpine Latest

```
Image: alpine:latest
Status: completed
Score: 82%
Critical: 0
High: 0
Medium: 1
Low: 5
Scan Time: ~15 seconds
```

### Node.js Alpine

```
Image: node:18-alpine
Status: completed
Score: 75%
Critical: 0
High: 1
Medium: 3
Low: 8
Scan Time: ~20 seconds
```

### Ubuntu (Old)

```
Image: ubuntu:18.04
Status: completed
Score: 28%
Critical: 5
High: 15
Medium: 45
Low: 120
Scan Time: ~30 seconds
```

---

## 🔍 Understanding Results

### Score Calculation

```
score = 100 - (critical × 20 + high × 10 + medium × 5)
```

**Examples**:

- 0 critical, 0 high, 0 medium = 100%
- 1 critical, 0 high, 0 medium = 80%
- 0 critical, 1 high, 1 medium = 85%
- 2 critical, 3 high, 5 medium = 25%

### Severity Levels

- **Critical**: Immediate action needed, likely exploitable
- **High**: Important, affects functionality/security
- **Medium**: Should be addressed, lower severity
- **Low**: Informational, minimal risk

---

## ✅ Validation Checklist

When testing, verify:

- [ ] Image name format is valid (no spaces, special chars)
- [ ] Trivy is installed (`trivy version`)
- [ ] Backend API is running on port 5000
- [ ] MongoDB is connected
- [ ] User is authenticated (has valid token)
- [ ] Scan completes without timeout (< 5 minutes)
- [ ] Results display correctly on UI
- [ ] Score is between 0-100
- [ ] Vulnerability counts are non-negative
- [ ] Timestamps are populated

---

## 🧪 Live Testing Now

### Quick Test (Right Now!)

1. **Open UI**: http://localhost:3000

2. **Register** (if not done):
   - Email: `quicktest@example.com`
   - Password: `QuickTest123`

3. **Try these images in order**:

   **Test 1** - Fast & Safe:

   ```
   alpine:latest
   ```

   Expected: ~15 sec, score 70-90%

   **Test 2** - Standard:

   ```
   node:18-alpine
   ```

   Expected: ~20 sec, score 60-85%

   **Test 3** - More Vulnerabilities:

   ```
   ubuntu:20.04
   ```

   Expected: ~30 sec, score 30-70%

4. **Compare Results**:
   - Which had most vulnerabilities?
   - Which took longest?
   - Any critical issues found?

---

## 🚨 Troubleshooting Tests

### Scan Timeout

**Problem**: Takes > 5 minutes or times out

**Solutions**:

- Use smaller images: `alpine:latest` instead of `ubuntu`
- Check network speed
- Verify Trivy is working: `trivy image alpine:latest`
- Increase timeout in `.env`: `TRIVY_TIMEOUT=600000`

### Invalid Image Name

**Problem**: Error about image format

**Solutions**:

- Remove spaces: ❌ `alpine : latest` → ✅ `alpine:latest`
- Use valid format: ✅ `image:tag` or ✅ `registry/image:tag`
- Check spelling
- Verify image exists on Docker Hub

### Scan Fails

**Problem**: Status shows "failed"

**Solutions**:

- Verify Trivy installed: `trivy version`
- Test manually: `trivy image alpine:latest`
- Check backend logs
- Use simpler image: `alpine:latest`

### High Memory Usage

**Problem**: System slows down during scan

**Solutions**:

- Close other applications
- Scan smaller images first
- Check disk space (need ~2-5GB free)
- Restart MongoDB if needed

---

## 📈 Progressive Testing

### Level 1: Beginner

- Scan: `alpine:latest`
- Goal: See if scanning works
- Time: ~1-2 minutes

### Level 2: Intermediate

- Scan: `alpine:latest`, `node:18-alpine`, `ubuntu:22.04`
- Goal: Compare different images
- Time: ~5-10 minutes

### Level 3: Advanced

- Scan: Old vs new versions of same image
- Analyze vulnerability trends
- Test API endpoints programmatically
- Time: ~30+ minutes

### Level 4: Expert

- Scan multiple images in batch
- Analyze scan database
- Test rate limiting
- Performance testing
- Time: 1+ hour

---

## 🎓 Learning Path

1. **Understand**: Read this guide ✓
2. **Practice**: Test with sample images (5 min)
3. **Analyze**: Compare results between images (5 min)
4. **Explore**: Use API to fetch detailed data (10 min)
5. **Optimize**: Test performance with different images (10 min)

---

## 📞 Quick Reference

| Task               | Command               | Expected Time |
| ------------------ | --------------------- | ------------- |
| Scan alpine:latest | Web UI or API         | ~15 sec       |
| Scan node:18       | Web UI or API         | ~20 sec       |
| Scan ubuntu:20.04  | Web UI or API         | ~30 sec       |
| Get all scans      | API GET /scans        | <1 sec        |
| Delete scan        | API DELETE /scans/:id | <1 sec        |

---

## 🎯 Testing Goals Achievement

After completing these tests, you'll have verified:

✅ Backend API is working  
✅ Frontend UI is functional  
✅ Database is storing data  
✅ Trivy integration works  
✅ Vulnerability parsing works  
✅ Score calculation is correct  
✅ Authentication/authorization works  
✅ User isolation is enforced  
✅ Error handling works  
✅ Real-time updates work

---

**Happy Testing! 🚀**

Start with `alpine:latest` - it's fast and reliable!
