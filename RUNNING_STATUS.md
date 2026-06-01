# 🚀 ContainerGuard Full Stack - Running

## ✅ System Status

All components are now running and ready to use!

```
┌─────────────────────────────────────────┐
│  🔐 ContainerGuard - Full Stack         │
├─────────────────────────────────────────┤
│ Frontend UI       │ http://localhost:3000 │  ✓ Running
│ Backend API       │ http://localhost:5000 │  ✓ Running
│ MongoDB Database  │ localhost:27017       │  ✓ Running
│ Trivy Scanner     │ CLI Tool              │  ⚠ Not installed
└─────────────────────────────────────────┘
```

---

## 📱 Accessing the Application

### **Web UI** (Frontend)

```
http://localhost:3000
```

Open in browser to:

- ✅ Register/Login
- ✅ Create vulnerability scans
- ✅ View scan history
- ✅ Monitor vulnerability summaries

### **API** (Backend)

```
http://localhost:5000/api
```

Base endpoints:

- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login
- `POST /api/scans` - Create scan
- `GET /api/scans` - List scans
- `GET /api/scans/:id` - Get scan details
- `DELETE /api/scans/:id` - Delete scan

### **Health Check**

```
http://localhost:5000/health
```

---

## 👤 Quick Start - Test the UI

### 1️⃣ Open in Browser

```
http://localhost:3000
```

### 2️⃣ Register

- Email: `admin@example.com`
- Password: `SecurePassword123`
- Role: Admin

### 3️⃣ Login

Use your registered credentials

### 4️⃣ Create Scan (requires Trivy)

Try scanning an image:

- `alpine:latest`
- `node:18-alpine`
- `ubuntu:22.04`

---

## ⚠️ Trivy Installation

Scanning requires **Trivy** security scanner installed on your system.

### Install Trivy

**Windows (Manual Download)**:

1. Download: https://github.com/aquasecurity/trivy/releases
2. Extract `trivy.exe` to `C:\Windows\System32\`
3. Verify: Open PowerShell, run `trivy version`

**Windows (Alternative - Using Docker)**:

```powershell
docker pull aquasec/trivy
```

**Using Docker for Scans** (if Trivy not installed):

```powershell
docker run --rm aquasec/trivy image alpine:latest
```

**macOS**:

```bash
brew install trivy
```

**Linux (Ubuntu/Debian)**:

```bash
wget -qO - https://aquasecurity.github.io/trivy-repo/deb/public.key | apt-key add -
echo "deb https://aquasecurity.github.io/trivy-repo/deb $(lsb_release -sc) main" | tee -a /etc/apt/sources.list.d/trivy.list
apt-get update && apt-get install -y trivy
```

**Verify Installation**:

```bash
trivy version
```

---

## 📊 API Testing Examples

### Test from PowerShell

**Register User**:

```powershell
$body = @{
    email = "user@example.com"
    password = "SecurePassword123"
    role = "developer"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/register" `
  -Method POST `
  -Headers @{"Content-Type"="application/json"} `
  -Body $body

$response.Content | ConvertFrom-Json | Select-Object -ExpandProperty data | Select-Object user, token
```

**Login**:

```powershell
$body = @{
    email = "user@example.com"
    password = "SecurePassword123"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/login" `
  -Method POST `
  -Headers @{"Content-Type"="application/json"} `
  -Body $body

$response.Content | ConvertFrom-Json | Select-Object -ExpandProperty data
```

**Create Scan** (requires Trivy installed):

```powershell
$token = "YOUR_TOKEN_HERE"

$body = @{
    imageName = "alpine:latest"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://localhost:5000/api/scans" `
  -Method POST `
  -Headers @{
    "Authorization"="Bearer $token"
    "Content-Type"="application/json"
  } `
  -Body $body

$response.Content | ConvertFrom-Json
```

**Get Scans**:

```powershell
$token = "YOUR_TOKEN_HERE"

$response = Invoke-WebRequest -Uri "http://localhost:5000/api/scans" `
  -Method GET `
  -Headers @{"Authorization"="Bearer $token"}

$response.Content | ConvertFrom-Json | Select-Object -ExpandProperty data
```

---

## 🔍 Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Browser                           │
│              (http://localhost:3000)                │
└────────────────────┬────────────────────────────────┘
                     │ (CORS)
┌────────────────────▼────────────────────────────────┐
│         Frontend / Web UI                           │
│  - HTML/CSS/JavaScript                              │
│  - Auth management                                  │
│  - Scan creation & viewing                          │
│  - Real-time updates                                │
└────────────────────┬────────────────────────────────┘
                     │ (HTTP REST)
┌────────────────────▼────────────────────────────────┐
│         Express.js Backend API                      │
│  (http://localhost:5000)                            │
│  - JWT Authentication                               │
│  - Rate limiting & Security                         │
│  - Scan management                                  │
│  - Vulnerability storage                            │
└────────────────────┬────────────────────────────────┘
         ┌───────────┴────────────┬──────────────────┐
         │                        │                  │
    ┌────▼──────┐         ┌──────▼────┐      ┌────▼──────┐
    │  MongoDB  │         │   Trivy   │      │ Security  │
    │ Database  │         │ Scanner   │      │ Middleware│
    │ (User,    │         │ (CLI)     │      │ (Helmet,  │
    │ Scan,     │         │           │      │  Rate-lim)│
    │ Vuln data)│         │           │      │           │
    └───────────┘         └───────────┘      └───────────┘
```

---

## 🎯 Workflow

### 1️⃣ Authentication

```
User Browser
    ↓ (Register/Login)
Frontend
    ↓ (POST /api/auth/*)
Backend (AuthController)
    ↓ (Check DB, Hash password, Generate JWT)
MongoDB
    ↑ (Returns token)
Frontend (Stores in localStorage)
    ↓ (All future requests include token)
```

### 2️⃣ Scanning

```
User Creates Scan
    ↓ (imageName)
Frontend
    ↓ (POST /api/scans)
Backend (ScanController)
    ↓ (Create scan record, Call Trivy)
Trivy Executable
    ↓ (trivy image --format json IMAGE_NAME)
Trivy Results (JSON)
    ↓ (Parse results, Extract CVEs)
Backend Saves to MongoDB
    ↓ (Scan + Vulnerabilities)
Frontend (Auto-refresh every 10s)
    ↓ (Display results)
User
```

---

## 📝 Logs & Debugging

### Backend Logs

Check the backend terminal for:

- API request logs
- Database connections
- Scan execution status
- Errors and warnings

### Frontend Logs

Press `F12` in browser:

- **Console tab**: API errors, JavaScript logs
- **Network tab**: HTTP requests/responses
- **Storage tab**: Token storage

### Test API Health

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/health"
```

---

## 🛑 Stopping Services

### Stop Frontend

Find the terminal running `http-server` and press `Ctrl+C`

### Stop Backend

Find the terminal running `npm run dev` and press `Ctrl+C`

### Stop MongoDB

```powershell
mongod --shutdown
# Or use Windows Services
```

---

## 🔐 Security Notes

- ✅ Passwords are hashed with bcrypt
- ✅ JWTs expire after 15 minutes
- ✅ Rate limiting: 100 requests per 15 minutes
- ✅ CORS enabled for localhost:3000
- ✅ Input validation on all endpoints
- ⚠️ **IMPORTANT**: Change `JWT_SECRET` in `.env` for production

---

## 📞 Troubleshooting

### Port Already in Use

**3000 (Frontend)**:

```powershell
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

**5000 (Backend)**:

```powershell
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### MongoDB Connection Failed

```powershell
# Restart MongoDB
mongod --dbpath "C:\data\db"
```

### Scan Not Working

1. Verify Trivy is installed: `trivy version`
2. Test manually: `trivy image alpine:latest`
3. Check backend logs for errors

### Token Expired

- Login again to get a new token
- Token expires after 15 minutes

---

## 📚 Documentation

- **README.md** - Full project documentation
- **API_TESTING_GUIDE.js** - API endpoint examples
- **CONFIGURATION_GUIDE.md** - Environment variables
- **DEPLOYMENT_CHECKLIST.md** - Production deployment

---

## 🎉 You're All Set!

- **Frontend**: http://localhost:3000
- **Backend**: http://localhost:5000
- **Database**: Connected

### Next Steps:

1. Register a user on the UI
2. Login
3. Try creating a scan (if Trivy installed)
4. Review scan results and vulnerabilities

---

**Status**: ✅ All services running (Trivy needs manual installation)
**Last Updated**: March 2, 2026
