# ContainerGuard - Deployment Checklist

Use this checklist to prepare ContainerGuard for deployment to production.

---

## Pre-Deployment Verification

### ✅ Code Review

- [ ] All code follows the established patterns
- [ ] No hardcoded secrets in code
- [ ] All dependencies are documented
- [ ] Error handling is comprehensive
- [ ] Input validation is in place for all endpoints
- [ ] Database queries are optimized with indexes

### ✅ Security Review

- [ ] JWT_SECRET is strong (32+ characters)
- [ ] All routes require authentication where needed
- [ ] Role-based access control is properly implemented
- [ ] Input sanitization prevents injection attacks
- [ ] Sensitive data is not logged
- [ ] HTTPS will be enforced in production
- [ ] CORS origin is set correctly
- [ ] Rate limiting is configured appropriately

### ✅ Testing

- [ ] Manual API testing completed (see API_TESTING_GUIDE.js)
- [ ] Authentication flow tested (register/login/me)
- [ ] Scan creation/retrieval tested
- [ ] Error handling tested with invalid inputs
- [ ] Pagination tested
- [ ] Access control tested (user isolation)

### ✅ Dependencies

- [ ] All npm dependencies installed (`npm install`)
- [ ] No vulnerabilities in dependencies (`npm audit`)
- [ ] Package versions locked in package-lock.json
- [ ] Trivy is installed and working (`trivy version`)

---

## Production Environment Setup

### ✅ Database Configuration

- [ ] MongoDB instance provisioned (Atlas recommended)
- [ ] Database credentials secured (never commit)
- [ ] `MONGODB_URI_PROD` configured in environment
- [ ] Database user has minimal required permissions
- [ ] Backups are configured
- [ ] Replication set up (if using Atlas)

### ✅ Server Environment Variables

Create a secure `.env` file with production values:

```env
NODE_ENV=production
PORT=5000
HOST=0.0.0.0

MONGODB_URI_PROD=<production-mongodb-uri>

JWT_SECRET=<generated-32-character-random-string>
JWT_EXPIRES_IN=15m

TRIVY_TIMEOUT=300000

CORS_ORIGIN=https://yourdomain.com

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

**Security for .env**:

- [ ] `.env` file is NOT committed to version control
- [ ] `.env` is in `.gitignore`
- [ ] Use secrets manager for production (AWS Secrets, Azure KeyVault, etc.)
- [ ] Rotate secrets regularly
- [ ] Audit access to secrets

### ✅ Network Configuration

- [ ] Firewall rules allow incoming traffic on port 5000 (or configured PORT)
- [ ] HTTPS/TLS is configured (use reverse proxy like Nginx)
- [ ] CORS origin points to actual production domain
- [ ] Health check endpoint (`/health`) is monitored
- [ ] Rate limiting is appropriate for expected traffic

### ✅ Server Requirements

- [ ] Node.js 16+ is installed
- [ ] Trivy is installed on the server
- [ ] MongoDB CLI tools available (optional, for maintenance)
- [ ] Sufficient disk space for scan results and logs
- [ ] System time is synchronized (NTP)

---

## Application Startup

### ✅ Server Launch

- [ ] Start with process manager (PM2, systemd, Docker)
- [ ] Monitor for startup errors
- [ ] Verify `/health` endpoint responds
- [ ] Check logs for warnings/errors

### ✅ First Run Verification

Test the API immediately after deployment:

```bash
# 1. Health check
curl http://localhost:5000/health

# 2. Register test user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"SecurePassword123","role":"admin"}'

# 3. Verify token received
# Save the returned token

# 4. Test authenticated endpoint
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer <token-from-step-2>"

# 5. Test scan (requires Docker/Trivy)
curl -X POST http://localhost:5000/api/scans \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"imageName":"alpine:latest"}'
```

---

## Monitoring & Logging

### ✅ Logging Setup

- [ ] Application logs are collected (stdout → file/ELK/CloudWatch)
- [ ] Error logs are monitored for critical issues
- [ ] Log rotation is configured (if file-based)
- [ ] Sensitive data is not logged (passwords, tokens, etc.)

### ✅ Monitoring & Alerts

- [ ] Uptime monitoring configured (Pingdom, New Relic, DataDog)
- [ ] Error rate alerts set up (>5% errors = alert)
- [ ] Database connection monitoring
- [ ] Disk space monitoring
- [ ] CPU/Memory monitoring
- [ ] Slow query logging enabled

### ✅ Health Checks

- [ ] `/health` endpoint responds within 100ms
- [ ] Database connectivity verified
- [ ] Trivy availability verified

---

## Data Backup & Recovery

### ✅ Backup Configuration

- [ ] MongoDB automated backups enabled (daily minimum)
- [ ] Backup retention period set (30 days recommended)
- [ ] Backup testing performed (can restore from backup)
- [ ] Backup location is geographically separate
- [ ] Backup encryption enabled

### ✅ Disaster Recovery Plan

- [ ] Recovery time objective (RTO) defined (e.g., 4 hours)
- [ ] Recovery point objective (RPO) defined (e.g., 1 hour)
- [ ] Restore procedures documented and tested
- [ ] Contact information for incidents

---

## Performance & Load Testing

### ✅ Load Testing

- [ ] API endpoints tested under expected load
- [ ] Database handles concurrent requests
- [ ] Rate limiting prevents abuse
- [ ] No memory leaks detected on long-running process
- [ ] Response times are acceptable (<500ms p99)

### ✅ Optimization

- [ ] Database queries use indexes
- [ ] Pagination is implemented for list endpoints
- [ ] Connection pooling is configured
- [ ] Unnecessary logging removed or optimized

---

## Security Hardening

### ✅ SSL/TLS

- [ ] HTTPS enforced (redirect HTTP → HTTPS)
- [ ] SSL certificate is valid (not self-signed in production)
- [ ] Certificate auto-renewal configured (Let's Encrypt)
- [ ] TLS 1.2+ only (1.3 preferred)

### ✅ Application Security

- [ ] Helmet.js headers configured and tested
- [ ] CORS properly restricted to allowed domains
- [ ] Rate limiting prevents brute force
- [ ] Input validation prevents injection attacks
- [ ] No sensitive data in error responses (production mode)

### ✅ Access Control

- [ ] Admin users created for initial setup
- [ ] Default credentials changed
- [ ] API keys/tokens managed securely
- [ ] Database credentials use principle of least privilege
- [ ] SSH keys configured (no password auth)

---

## Post-Deployment

### ✅ Smoke Tests

- [ ] Register new user works
- [ ] Login works
- [ ] Scan creation works
- [ ] Scan retrieval works
- [ ] Pagination works
- [ ] Error handling works (test with invalid data)

### ✅ Documentation Updates

- [ ] Production URLs documented
- [ ] Runbook created for common issues
- [ ] Incident response plan documented
- [ ] Support contacts listed

### ✅ Team Communication

- [ ] Deployment notification sent
- [ ] Team briefed on new system
- [ ] Support team trained on troubleshooting
- [ ] API documentation shared with consumers

---

## Ongoing Operations

### ✅ Weekly Tasks

- [ ] Review error logs for trends
- [ ] Check system resource usage
- [ ] Verify backups completed successfully
- [ ] Monitor error rates

### ✅ Monthly Tasks

- [ ] Update npm dependencies (security patches)
- [ ] Review and update rate limiting thresholds
- [ ] Analyze performance metrics
- [ ] Security audit of logs

### ✅ Quarterly Tasks

- [ ] Rotate JWT_SECRET and other credentials
- [ ] Update Trivy to latest version
- [ ] Review and test disaster recovery procedures
- [ ] Security audit of application code
- [ ] Capacity planning review

---

## Rollback Procedure

If issues occur after deployment:

### Quick Rollback

1. **Stop current deployment**

   ```bash
   pm2 stop containerguard  # or appropriate stop command
   ```

2. **Revert to previous version**

   ```bash
   git checkout <previous-commit>
   npm install
   pm2 start containerguard
   ```

3. **Verify rollback**

   ```bash
   curl http://localhost:5000/health
   ```

4. **Investigate issue**
   - Check logs for error messages
   - Test affected endpoints
   - Verify database state

### Prevention

- Always test in staging environment first
- Keep recent backups
- Document changes in detail
- Have rollback plan prepared

---

## Support & Troubleshooting

See [README.md](README.md) for:

- Common issues and solutions
- Trivy installation guide
- MongoDB connection troubleshooting
- JWT errors and fixes
- Rate limiting adjustment

---

## Sign-Off

**Deployment Approved By**: ********\_******** Date: **\_\_\_**

**Deployed By**: ********\_******** Date: **\_\_\_**

**Verified By**: ********\_******** Date: **\_\_\_**

---

**Last Updated**: March 2, 2026
**Version**: 1.0.0
