# Environment Configuration Guide

This document explains all environment variables used by ContainerGuard.

## Quick Setup

Copy `.env.example` to `.env` and configure for your environment:

```bash
cp .env.example .env
```

Then edit `.env` with your settings (do not commit to version control).

---

## Environment Variables Reference

### Server Configuration

#### `NODE_ENV`

**Type**: String
**Values**: `development`, `production`, `test`
**Default**: `development`

Controls the application environment:

- `development`: Detailed error messages, auto-reload (nodemon)
- `production`: Error messages are generic, no sensitive data exposed
- `test`: Silent mode for testing

```env
NODE_ENV=development
```

#### `PORT`

**Type**: Number
**Default**: `5000`

The port on which the Express server listens.

```env
PORT=5000
```

#### `HOST`

**Type**: String
**Default**: `localhost`

The host/IP address to bind the server to:

- `localhost` - Local connections only
- `0.0.0.0` - Listen on all network interfaces
- `127.0.0.1` - Local connections only (same as localhost)

```env
HOST=localhost
```

---

### Database Configuration

#### `MONGODB_URI`

**Type**: String (Connection String)
**Default**: `mongodb://localhost:27017/containerguard`

MongoDB connection string for development/local.

Example formats:

```env
# Local MongoDB
MONGODB_URI=mongodb://localhost:27017/containerguard

# MongoDB Atlas (Cloud)
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/containerguard?retryWrites=true&w=majority

# With authentication
MONGODB_URI=mongodb://user:password@localhost:27017/containerguard?authSource=admin
```

**Connection string components**:

- `mongodb://` - Protocol
- `username:password@` - Authentication (optional)
- `host:port` - Server address
- `/database` - Database name
- `?options` - Connection options

#### `MONGODB_URI_PROD`

**Type**: String (Connection String)
**Used only when**: `NODE_ENV=production`

MongoDB connection string for production. Use a managed MongoDB service like:

- MongoDB Atlas (recommended)
- AWS DocumentDB
- Azure Cosmos DB
- Self-managed MongoDB cluster

```env
MONGODB_URI_PROD=mongodb+srv://prod_user:secure_password@prod-cluster.mongodb.net/containerguard?retryWrites=true&w=majority
```

**Security**: Store credentials securely, never commit to version control.

---

### Authentication Configuration

#### `JWT_SECRET`

**Type**: String
**Length**: 32+ characters (recommended)
**Important**: Change this in production!

Secret key used to sign and verify JWT tokens.

```env
# Development (example only)
JWT_SECRET=dev-secret-key-change-in-production-12345678

# Production (generate a secure random string)
JWT_SECRET=your-32-character-random-string-here-minimum-32-chars
```

**Generating a secure JWT_SECRET**:

```bash
# Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Using OpenSSL
openssl rand -hex 32

# Using Python
python -c "import secrets; print(secrets.token_hex(32))"
```

#### `JWT_EXPIRES_IN`

**Type**: String (time expression)
**Default**: `15m`

JWT token expiration time in a human-readable format.

Common values:

```env
JWT_EXPIRES_IN=15m      # 15 minutes (default, recommended for security)
JWT_EXPIRES_IN=1h       # 1 hour
JWT_EXPIRES_IN=24h      # 24 hours
JWT_EXPIRES_IN=7d       # 7 days
JWT_EXPIRES_IN=30d      # 30 days
```

Valid formats:

- `<number>ms` - milliseconds
- `<number>s` - seconds
- `<number>m` - minutes
- `<number>h` - hours
- `<number>d` - days

---

### Trivy Integration Configuration

#### `TRIVY_TIMEOUT`

**Type**: Number (milliseconds)
**Default**: `300000`
**Recommended**: `300000` (5 minutes)

Maximum time allowed for a Trivy scan to complete.

```env
# 5 minutes (300,000 ms)
TRIVY_TIMEOUT=300000

# 10 minutes for slower systems
TRIVY_TIMEOUT=600000

# 2 minutes for quick scans
TRIVY_TIMEOUT=120000
```

**Adjust based on**:

- Network speed (larger images take longer to download)
- Disk I/O performance
- CPU resources
- Image size (larger images = longer scans)

---

### CORS Configuration

#### `CORS_ORIGIN`

**Type**: String (URL)
**Default**: `http://localhost:3000`

Allowed origin(s) for Cross-Origin Resource Sharing.

Single origin:

```env
CORS_ORIGIN=http://localhost:3000
CORS_ORIGIN=https://example.com
```

Multiple origins (comma-separated, requires code modification):

```env
CORS_ORIGIN=http://localhost:3000,https://example.com,https://app.example.com
```

---

### Rate Limiting Configuration

#### `RATE_LIMIT_WINDOW_MS`

**Type**: Number (milliseconds)
**Default**: `900000`
**Recommended**: `900000` (15 minutes)

Time window for rate limiting.

```env
RATE_LIMIT_WINDOW_MS=900000   # 15 minutes
RATE_LIMIT_WINDOW_MS=600000   # 10 minutes
RATE_LIMIT_WINDOW_MS=60000    # 1 minute
```

#### `RATE_LIMIT_MAX_REQUESTS`

**Type**: Number
**Default**: `100`

Maximum number of requests allowed within the time window per IP address.

```env
RATE_LIMIT_MAX_REQUESTS=100    # 100 requests per window
RATE_LIMIT_MAX_REQUESTS=50     # 50 requests per window (stricter)
RATE_LIMIT_MAX_REQUESTS=200    # 200 requests per window (lenient)
```

---

## Configuration Examples

### Development Setup

```env
NODE_ENV=development
PORT=5000
HOST=localhost

MONGODB_URI=mongodb://localhost:27017/containerguard

JWT_SECRET=dev-secret-key-change-in-production-12345678
JWT_EXPIRES_IN=15m

TRIVY_TIMEOUT=300000

CORS_ORIGIN=http://localhost:3000

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Production Setup

```env
NODE_ENV=production
PORT=5000
HOST=0.0.0.0

MONGODB_URI_PROD=mongodb+srv://secure_user:secure_password@prod-cluster.mongodb.net/containerguard?retryWrites=true&w=majority

JWT_SECRET=<32-character-random-secure-key-generated-securely>
JWT_EXPIRES_IN=15m

TRIVY_TIMEOUT=300000

CORS_ORIGIN=https://app.example.com

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Testing Setup

```env
NODE_ENV=test
PORT=5001
HOST=localhost

MONGODB_URI=mongodb://localhost:27017/containerguard-test

JWT_SECRET=test-secret-key-not-for-production

TRIVY_TIMEOUT=300000

CORS_ORIGIN=http://localhost:3000

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=1000
```

---

## Security Best Practices

### Secret Management

1. **Never commit `.env` to version control**

   ```bash
   # .env is already in .gitignore
   ```

2. **Use different secrets for each environment**

   ```env
   # .env (development)
   JWT_SECRET=dev-key-only-for-development

   # Production (use environment variables or secrets manager)
   JWT_SECRET=<stored-in-aws-secrets-manager>
   ```

3. **Generate strong secrets**

   ```bash
   # Node.js
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. **Rotate secrets periodically**
   - Change `JWT_SECRET` in production quarterly
   - Update MongoDB credentials when staff changes

### Environment-Specific Secrets

**Development**: Store plaintext in `.env` ✓
**Production**: Use a secrets manager

- AWS Secrets Manager
- Azure Key Vault
- HashiCorp Vault
- LastPass Enterprise
- 1Password Business

---

## Troubleshooting

### MongoDB Connection Fails

**Error**: "TypeError: Cannot read property 'connect' of undefined"

**Solution**: Check `MONGODB_URI`

```bash
# Test connection (require MongoDB CLI tools)
mongosh "mongodb://localhost:27017/containerguard"

# Or verify with Node.js
node -e "const mongoose = require('mongoose'); mongoose.connect(process.env.MONGODB_URI).then(() => console.log('✓ Connected')).catch(e => console.error('✗ Failed:', e.message))"
```

### Rate Limiting Too Strict

**Error**: Too many requests (429) despite low traffic

**Solution**: Increase limits

```env
RATE_LIMIT_WINDOW_MS=1800000  # 30 minutes
RATE_LIMIT_MAX_REQUESTS=250   # 250 requests
```

### JWT Token Expiring Too Fast

**Error**: "Token expired" errors frequently

**Solution**: Increase token lifespan

```env
JWT_EXPIRES_IN=1h    # 1 hour instead of 15 minutes
```

Tradeoff: Longer tokens = better UX but less secure.

### Trivy Scan Timeout

**Error**: Scan timeout for large images

**Solution**: Increase timeout

```env
TRIVY_TIMEOUT=600000  # 10 minutes instead of 5
TRIVY_TIMEOUT=900000  # 15 minutes for very large images
```

---

## Environment Variable Validation

On startup, the application validates that all required variables are set:

```javascript
required: ["NODE_ENV", "PORT", "MONGODB_URI", "JWT_SECRET"];
```

If missing, the server won't start. This is intentional - it prevents misconfiguration in production.

---

## References

- [Node.js Environment Variables](https://nodejs.org/en/knowledge/file-system/how-to-read-and-write-json-to-a-file/)
- [MongoDB Connection String URI Scheme](https://docs.mongodb.com/manual/reference/connection-string/)
- [JWT Best Practices](https://tools.ietf.org/html/rfc7519)
- [CORS Specification](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
