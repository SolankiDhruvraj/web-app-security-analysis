const axios = require('axios');
const cheerio = require('cheerio');
const sslChecker = require('ssl-checker');
const geoip = require('geoip-lite');
const dns = require('dns');
const net = require('net');
const URL = require('url').URL;

// Helper for Real-Time Emits
const emitProgress = (req, module, message, data = {}) => {
    if (req.io) {
        req.io.emit('scan:progress', { module, message, ...data, timestamp: new Date() });
    }
};

// --- Helper Functions ---
const getDomain = (url) => {
    try {
        const hostname = new URL(url).hostname;
        return hostname;
    } catch (e) {
        return url; // Assume it's already a hostname if URL parsing fails
    }
};

// --- Recon Module (Shodan-Lite) ---

// 1. IP Geolocation & ASN
exports.getIpInfo = async (req, res) => {
    const { host } = req.body;
    try {
        const domain = getDomain(host);

        // Resolve domain to IP first
        dns.lookup(domain, (err, address, family) => {
            if (err) return res.status(400).json({ error: 'Could not resolve domain' });

            const geo = geoip.lookup(address);
            res.json({
                ip: address,
                geo: geo || 'Unknown'
            });
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 2. Port Scanner (Simple - first 1000 ports or specific list)
exports.scanPorts = async (req, res) => {
    const { host } = req.body;
    const domain = getDomain(host);
    const commonPorts = [21, 22, 23, 25, 53, 80, 110, 143, 443, 465, 587, 993, 995, 3306, 3389, 5432, 6379, 8080, 8443];
    const openPorts = [];

    let checked = 0;

    commonPorts.forEach(port => {
        const socket = new net.Socket();
        socket.setTimeout(2000); // 2s timeout

        socket.on('connect', () => {
            openPorts.push(port);
            emitProgress(req, 'Recon', `Port ${port} is OPEN`, { port });
            socket.destroy();
        });

        socket.on('timeout', () => {
            socket.destroy();
        });

        socket.on('error', (e) => {
            socket.destroy();
        });

        socket.on('close', () => {
            checked++;
            if (checked === commonPorts.length) {
                res.json({ openPorts });
            }
        });

        socket.connect(port, domain);
    });
};

// 3. Tech Detector (Headers + Meta)
exports.detectTech = async (req, res) => {
    const { url } = req.body;
    try {
        const response = await axios.get(url, {
            validateStatus: false,
            timeout: 10000, // 10s Timeout
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36' }
        });
        const headers = response.headers;
        const $ = cheerio.load(response.data);

        const tech = {
            server: headers['server'] || 'Unknown',
            xPoweredBy: headers['x-powered-by'] || 'Unknown',
            metaGenerator: $('meta[name="generator"]').attr('content') || 'Unknown',
            // Add more simple checks here
        };

        emitProgress(req, 'Recon', `Tech Detected: ${tech.server}`, { tech });

        res.json(tech);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// --- Web Analysis Module (Burp-Lite) ---

// 4. Header Scanner
exports.scanHeaders = async (req, res) => {
    const { url } = req.body;
    try {
        const response = await axios.get(url, {
            validateStatus: false,
            timeout: 10000,
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36' }
        });
        const headers = response.headers;

        const securityHeaders = {
            'Strict-Transport-Security': headers['strict-transport-security'] ? 'Present' : 'Missing',
            'X-Frame-Options': headers['x-frame-options'] ? 'Present' : 'Missing',
            'X-Content-Type-Options': headers['x-content-type-options'] ? 'Present' : 'Missing',
            'Content-Security-Policy': headers['content-security-policy'] ? 'Present' : 'Missing',
            'X-XSS-Protection': headers['x-xss-protection'] ? 'Present' : 'Missing (Deprecated but checked)',
            'Referrer-Policy': headers['referrer-policy'] ? 'Present' : 'Missing'
        };

        emitProgress(req, 'Web', `Headers Analyzed`, { securityHeaders });

        res.json({
            allHeaders: headers,
            securityAnalysis: securityHeaders
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 5. SSL Checker
exports.scanSSL = async (req, res) => {
    const { host } = req.body;
    const domain = getDomain(host);

    try {
        emitProgress(req, 'Web', `Checking SSL for ${domain}...`);
        const sslDetails = await sslChecker(domain);
        emitProgress(req, 'Web', `SSL Valid: ${sslDetails.valid}`, { ssl: sslDetails });
        res.json(sslDetails);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 6. Cookie Analyzer
exports.analyzeCookies = async (req, res) => {
    const { url } = req.body;
    try {
        const response = await axios.get(url, {
            validateStatus: false,
            timeout: 10000,
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36' }
        });
        const cookies = response.headers['set-cookie'];

        if (!cookies) return res.json({ cookies: [] });

        const analysis = cookies.map(cookieStr => {
            return {
                raw: cookieStr,
                secure: /Secure/i.test(cookieStr),
                httpOnly: /HttpOnly/i.test(cookieStr),
                sameSite: /SameSite/i.test(cookieStr)
            };
        });

        emitProgress(req, 'Web', `Found ${cookies.length} cookies`, { cookies: analysis });

        res.json({ cookies: analysis });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 7. Endpoint Crawler
exports.crawlEndpoints = async (req, res) => {
    const { url } = req.body;
    try {
        const response = await axios.get(url, {
            timeout: 10000,
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36' }
        });
        const $ = cheerio.load(response.data);
        const links = new Set();

        $('a').each((i, link) => {
            const href = $(link).attr('href');
            if (href) links.add(href);
        });

        emitProgress(req, 'Web', `Crawled ${links.size} internal links`);

        res.json({
            count: links.size,
            links: Array.from(links)
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// --- Tools ---

// 8. Request Repeater
exports.repeatRequest = async (req, res) => {
    const { method, url, headers, body } = req.body;

    try {
        const config = {
            method: method || 'GET',
            url: url,
            headers: headers || {},
            data: body || null,
            validateStatus: () => true // Resolve promise for all status codes
        };

        const response = await axios(config);

        res.json({
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
            data: response.data
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
