const { GoogleGenerativeAI } = require("@google/generative-ai");
const axios = require('axios');
const cheerio = require('cheerio');

// --- AI Reporting ---
exports.generateAiReport = async (req, res) => {
    const { scanData } = req.body;

    if (!process.env.GEMINI_API_KEY) {
        console.warn("GEMINI_API_KEY missing. Returning mock report.");
        return res.json({
            report: `## ⚠️ DEMO MODE: Gemini API Key Missing
### Executive Summary
**Target:** ${scanData.target || 'Unknown'}
**Risk Level:** 🔴 CRITICAL

This is a **simulated report** because the backend \`GEMINI_API_KEY\` is not configured. 

### Critical Findings (Simulated)
1. **Open Port 80 (HTTP)**: Unencrypted traffic detected.
    - *Risk*: Man-in-the-Middle attacks.
2. **Missing Security Headers**: \`X-Frame-Options\` and \`Content-Security-Policy\` not found.
    - *Risk*: Clickjacking and XSS.

### Remediation Steps
1. Enforce HTTPS.
2. implements security headers using Helmet.js.

### Security Score
**45/100** (F)`
        });
    }

    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

        const prompt = `
        You are a Senior Penetration Tester. Analyze the following scan data for ${scanData.target} and generate a professional security report in Markdown format.

        Scan Data:
        ${JSON.stringify(scanData, null, 2)}

        The report should include:
        1. **Executive Summary**: High-level risk assessment.
        2. **Critical Findings**: Specific vulnerabilities found (e.g., missing headers, open ports).
        3. **Remediation Steps**: Concrete technical commands or code changes to fix the issues.
        4. **Score**: Give a security score out of 100.

        Format the output as clean Markdown.
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        res.json({ report: text });
    } catch (error) {
        console.error("AI Generation Error:", error);
        return res.json({
            report: `## ⚠️ AI Generation Failed
**Error:** ${error.message}

### Fallback Analysis
**Target:** ${scanData.target || 'Unknown'}

Since the AI model failed to respond, here is a static analysis:
1. Ensure the target has **PORT 443 (HTTPS)** open.
2. Check for **Strict-Transport-Security** header.
3. Validate **SPF/DMARC** records for email security.
`
        });
    }
};

// --- Subdomain Enumeration (CRT.sh) ---
exports.enumSubdomains = async (req, res) => {
    const { domain } = req.body;
    try {
        const response = await axios.get(`https://crt.sh/?q=%.${domain}&output=json`);
        // handle cases where crt.sh returns nothing or error
        if (!response.data || !Array.isArray(response.data)) {
            return res.json({ subdomains: [] });
        }
        const rawSubdomains = response.data.map(entry => entry.name_value)
            .join('\n')
            .split('\n')
            .map(sub => sub.trim())
            .filter(sub => sub.length > 0 && !sub.includes('*')); // Filter wildcards for cleaner graph

        const subdomains = [...new Set(rawSubdomains)];
        res.json({ subdomains: subdomains.slice(0, 50) }); // Limit to 50
    } catch (error) {
        console.error("Subdomain Enum Error:", error);
        res.json({ subdomains: [] }); // Return empty instead of crash
    }
};

// --- Vulnerability Scanner ---
// 1. Check CORS Misconfiguration
exports.checkCors = async (req, res) => {
    const { url } = req.body;
    try {
        const response = await axios.get(url, {
            headers: { 'Origin': 'https://evil.com' },
            validateStatus: () => true
        });

        const acao = response.headers['access-control-allow-origin'];
        const isVulnerable = acao === '*' || acao === 'https://evil.com';

        res.json({
            vulnerable: isVulnerable,
            acaoHeader: acao || 'Not Present'
        });
    } catch (error) {
        res.json({ vulnerable: false, error: error.message });
    }
};

// 2. Check Git Exposure
exports.checkGit = async (req, res) => {
    const { url } = req.body;
    try {
        const gitUrl = url.endsWith('/') ? `${url}.git/HEAD` : `${url}/.git/HEAD`;
        const response = await axios.get(gitUrl, { validateStatus: false, timeout: 5000 });

        const isExposed = response.status === 200 && response.data.includes('refs/heads');

        res.json({
            exposed: isExposed,
            url: gitUrl,
            status: response.status
        });
    } catch (error) {
        res.json({ exposed: false, error: error.message });
    }
};

// 3. Check S3 Bucket (Simple Guessing)
exports.checkS3 = async (req, res) => {
    const { domain } = req.body;
    const bucketName = domain.split('.')[0]; // simplistic guess
    const s3Url = `http://${bucketName}.s3.amazonaws.com`;

    try {
        const response = await axios.get(s3Url, { validateStatus: false, timeout: 3000 });

        // 200 = Public, 403 = Exists but Private, 404 = Not Found
        let status = 'Not Found';
        if (response.status === 200) status = 'Public (High Risk)';
        if (response.status === 403) status = 'Private (Exists)';

        res.json({
            bucket: bucketName,
            url: s3Url,
            status: status,
            code: response.status
        });
    } catch (error) {
        res.json({ bucket: bucketName, status: 'Not Found/Error', error: error.message });
    }
};
