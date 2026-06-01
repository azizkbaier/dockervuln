# PDF Report Generation - Feature Documentation

## Overview

The ContainerGuard platform now includes a comprehensive PDF report generation system using Puppeteer. This feature allows users to generate professional DevSecOps vulnerability audit reports directly from scan results.

## Features

### 📊 Professional Report Components

1. **Header Section**
   - ContainerGuard branding with shield icon
   - Container image name
   - Scan date and completion timestamp
   - Report metadata

2. **Scan Overview**
   - Container image name
   - Security score (color-coded)
   - Total vulnerability count
   - Real-time vulnerability status

3. **Vulnerability Summary Dashboard**
   - Color-coded severity indicators
   - Counts for CRITICAL, HIGH, MEDIUM, LOW vulnerabilities
   - Visual dashboard layout with emoji indicators

4. **Detailed Vulnerability Table**
   - CVE ID
   - Vulnerability name
   - Package name
   - Installed version
   - Fixed version
   - Severity badge (color-coded)
   - CVSS score
   - Reference links

5. **Security Recommendations**
   - Priority-based recommendations (CRITICAL, HIGH, MEDIUM, LOW)
   - Actionable remediation guidance
   - Best practices for container security
   - CI/CD integration recommendations

6. **Professional Styling**
   - Modern gradient header (purple gradient)
   - Color-coded severity system
   - Clean, readable tables
   - Responsive design
   - Print-optimized layout

## API Endpoint

### POST /api/scans/download-pdf

Generates a PDF report from scan data and returns it as a downloadable attachment.

**Request:**

```bash
curl -X POST http://localhost:5000/api/scans/download-pdf \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "scanData": {
      "imageName": "node:18-alpine",
      "score": 85,
      "summary": {
        "critical": 0,
        "high": 2,
        "medium": 5,
        "low": 10
      },
      "createdAt": "2024-01-15T10:30:00Z",
      "completedAt": "2024-01-15T10:35:00Z",
      "vulnerabilities": [
        {
          "VulnerabilityID": "CVE-2023-1234",
          "Title": "SQL Injection Vulnerability",
          "PkgName": "express",
          "InstalledVersion": "4.17.1",
          "FixedVersion": "4.18.0",
          "Severity": "HIGH",
          "CVSS": 7.5,
          "PrimaryURL": "https://nvd.nist.gov/vuln/detail/CVE-2023-1234",
          "Description": "A SQL injection vulnerability..."
        }
      ]
    }
  }'
```

**Response:**

- Content-Type: `application/pdf`
- Content-Disposition: `attachment; filename="scan-report-*.pdf"`
- PDF Binary Data

## Frontend Integration

### Usage in React/JavaScript

```javascript
async function downloadPDF(scanId) {
  try {
    // 1. Fetch scan details
    const response = await fetch(`${API_URL}/scans/${scanId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await response.json();

    // 2. Prepare scan data
    const scanData = {
      ...data.data.scan,
      vulnerabilities: data.data.vulnerabilities || [],
    };

    // 3. Generate PDF
    const pdfResponse = await fetch(`${API_URL}/scans/download-pdf`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ scanData }),
    });

    // 4. Download PDF
    const pdfBlob = await pdfResponse.blob();
    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `scan-report-${scanData.imageName}-${Date.now()}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("PDF download failed:", error);
  }
}
```

## Report Customization

### Modifying HTML Template

Edit `src/services/generatePdf.js` - `generateHTMLReport()` function:

```javascript
// Add custom sections, modify layout, etc.
const html = `
<!DOCTYPE html>
<html>
  <!-- Your custom HTML template -->
</html>
`;
```

### Modifying CSS Styling

Edit `src/services/generatePdf.js` - `getCSS()` function:

```javascript
function getCSS() {
  return `
    /* Your custom CSS */
    body {
      /* Modify colors, fonts, spacing */
    }
  `;
}
```

### Adding Custom Recommendations

Edit `src/services/generatePdf.js` - `generateSecurityRecommendations()` function:

```javascript
function generateSecurityRecommendations(vulnerabilities) {
  const recommendations = [];

  // Add your custom logic here
  recommendations.push({
    priority: "HIGH",
    title: "Your Custom Recommendation",
    description: "Description",
    action: "Recommended action",
  });

  return recommendations;
}
```

## File Structure

```
src/
├── services/
│   ├── generatePdf.js          # PDF generation service
│   └── trivyService.js          # (existing)
├── controllers/
│   ├── scanController.js        # Updated with downloadPDF()
│   └── ...
├── routes/
│   ├── scanRoutes.js            # Updated with /download-pdf route
│   └── ...
└── ...

frontend/
├── public/
│   ├── app.js                   # Updated with downloadPDF()
│   ├── index.html               # (unchanged)
│   └── style.css                # (unchanged)
```

## Performance Considerations

### Optimization Tips

1. **Puppeteer Headless Mode**
   - Uses `headless: 'new'` for faster rendering
   - Runs without UI overhead

2. **Sandbox Disabled**
   - For Docker/Linux environments
   - Can be re-enabled for higher security

3. **PDF Generation Time**
   - Typical generation time: 2-5 seconds
   - Depends on vulnerability count (200+ vulns may take longer)

4. **Memory Usage**
   - Each PDF generation spawns a browser instance
   - Cleaned up after completion
   - Suitable for small-to-medium workloads

### Scaling Recommendations

- **For high volume:** Consider implementing a queue system (Bull, RabbitMQ)
- **For large reports:** Pre-render templates server-side
- **For better performance:** Cache Puppeteer browsers in a pool

## Troubleshooting

### Issue: "Failed to launch browser"

**Solution:** Install required dependencies:

```bash
# Ubuntu/Debian
sudo apt-get install -y libgconf-2-4 libatk1.0-0 libatk-bridge2.0-0 libgdk-pixbuf2.0-0 libgtk-3-0 libgbm1

# macOS
brew install chromium
```

### Issue: "PDF generation timeout"

**Solution:** Increase timeout in generatePdf.js or check:

- MongoDB connection
- Vulnerability count (may be too large)
- System resources

### Issue: "Special characters not rendering"

**Solution:** HTML template already includes full UTF-8 support via:

```html
<meta charset="UTF-8" />
```

## Security Notes

1. **Token Validation:** PDF endpoint requires valid JWT token
2. **Authorization:** Users can only download their own scans (unless admin)
3. **Data Sensitivity:** PDFs contain vulnerability details
4. **Access Control:** Implement rate limiting for production

## Dependencies

```json
{
  "puppeteer": "^21.0.0"
}
```

**Note:** Puppeteer includes Chromium (~200MB download on first use)

## Example Output

The generated PDF includes:

- Professional header with branding
- Container image details
- Security score visualization
- Comprehensive vulnerability table with all details
- Sorted by severity (CRITICAL → LOW)
- Security recommendations with priorities
- Footer with report generation timestamp

## Future Enhancements

- [ ] Custom logo/branding in header
- [ ] Multi-language support
- [ ] Email delivery integration
- [ ] Scheduled report generation
- [ ] Comparison reports
- [ ] Executive summary option
- [ ] Export to multiple formats (XLSX, JSON)
- [ ] Digital signature support
- [ ] Report archiving/history

## Support

For issues or feature requests:

1. Check troubleshooting section
2. Review generatePdf.js comments
3. Check Puppeteer documentation: https://pptr.dev

---

**Version:** 1.0.0  
**Last Updated:** 2024-01-15  
**Maintained by:** DevSecOps Team
