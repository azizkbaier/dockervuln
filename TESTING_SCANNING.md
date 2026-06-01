# ContainerGuard - Testing Vulnerability Scanning

## 🎯 Quick Start: Test Your Scanning Platform

**Status**: ✅ **READY** - Backend, Frontend, MongoDB, and Trivy all running

---

## 📋 Test Checklist

### ✅ Already Done (Verified)

- [x] Trivy installed: `v0.69.2`
- [x] Trivy tested: `trivy image alpine:latest` works ✓
- [x] Vulnerability database downloaded (86.63 MiB)
- [x] Backend running on `:5000`
- [x] Frontend running on `:3000`
- [x] MongoDB connected

### 🔄 Ready to Test (Do These Now)

---

## 🚀 Test 1: Via Web UI (Recommended)

### Steps

1. **Open**: http://localhost:3000

2. **Register** (if not already)
   - Email: `test@example.com`
   - Password: `Test123!`
   - Role: Developer

3. **Login**
   - Use credentials above

4. **Try Scanning**
   - Image name: `alpine:latest`
   - Click "Start Scan"
   - Wait 15-30 seconds

5. **Expected Results**
   - Scan status changes from "scanning" → "completed"
   - Shows: "Vulnerabilities: 0"
   - Risk score displays
   - Database entry appears in scan history

---

## 🧪 Test 2: Via Backend API (Advanced)

### Get Auth Token

```powershell
$loginBody = @{
    email = "test@example.com"
    password = "Test123!"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:5000/api/auth/login" `
  -Method POST `
  -Headers @{"Content-Type" = "application/json"} `
  -Body $loginBody

$token = $response.token
Write-Output "Token: $token"
```

### Create Scan

```powershell
$scanBody = @{
    imageName = "alpine:latest"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/api/scans" `
  -Method POST `
  -Headers @{
      "Authorization" = "Bearer $token"
      "Content-Type" = "application/json"
  } `
  -Body $scanBody | ConvertTo-Json
```

### Get Scan Results

```powershell
# Get scan ID from previous response, then:
Invoke-RestMethod -Uri "http://localhost:5000/api/scans/{SCAN_ID}" `
  -Method GET `
  -Headers @{"Authorization" = "Bearer $token"} | ConvertTo-Json
```

---

## 🧪 Test 3: Using Trivy Directly (Validation)

Test Trivy to ensure it's working:

```powershell
# Scan the image directly
trivy image alpine:latest --format json | ConvertFrom-Json | Select-Object Results -ExpandProperty Results

# Expected: Should show Results array with vulnerability data (or empty if no vulns)
```

---

## 📊 Test Multiple Docker Images

After basic testing, try these images:

### Safe Images (Expected: 0 vulns)

```powershell
trivy image alpine:3.18
trivy image debian:bookworm-slim
```

### Images with Some Vulnerabilities

```powershell
trivy image node:18-alpine
trivy image ubuntu:20.04
trivy image python:3.9-slim
```

### Older Images (More Vulnerabilities)

```powershell
trivy image ubuntu:16.04
trivy image node:10-alpine
```

---

## 🎯 What Should Happen

| Step                         | Expected            | Actual | Status |
| ---------------------------- | ------------------- | ------ | ------ |
| Open `http://localhost:3000` | UI loads            | ?      | ?      |
| Login                        | Token received      | ?      | ?      |
| Scan `alpine:latest`         | Scan starts         | ?      | ?      |
| Wait 30 seconds              | Status: completed   | ?      | ?      |
| View results                 | Score & vulns shown | ?      | ?      |
| Check MongoDB                | Scan record exists  | ?      | ?      |

---

## 🔍 Troubleshooting

### Error: "Connection refused :5000"

```powershell
# Restart backend
Get-Process node | Stop-Process -Force
cd c:\Users\Aziz\Desktop\pfa2
npm run dev
```

### Error: "Cannot find Trivy"

```powershell
# Verify installation
trivy version  # Should show 0.69.2
where.exe trivy  # Should show path
```

### Error: "Cannot connect to MongoDB"

```powershell
# Check MongoDB is running
# If not running, install and start it
# See: README.md for MongoDB setup
```

### Scan Shows "FAILED" with Trivy Error

```powershell
# Run this to debug:
trivy image alpine:latest --debug

# Check backend logs for error details
# Restart backend if needed
```

---

## ✅ Success Criteria

You'll know everything is working when:

1. ✅ Can login to http://localhost:3000
2. ✅ Can create a scan request
3. ✅ Scan completes without errors
4. ✅ Results show vulnerability data
5. ✅ Database stores scan record
6. ✅ Can view scan history

**Estimated time**: 5-10 minutes

---

## 📞 Still Having Issues?

Check these docs:

- **README.md** - Full setup guide
- **INSTALL_TRIVY_MANUAL.md** - Trivy setup help
- **API_TESTING_GUIDE.js** - API examples

---

## 🎉 Next Steps (After Testing)

Once scanning works:

1. Try different Docker images
2. Test with larger images (ubuntu:20.04, etc.)
3. Create admin account and test admin features
4. Set up multiple users and test scan isolation
5. Prepare for production deployment

---

**Last Updated**: March 2, 2026
**Status**: 🟢 READY FOR TESTING
