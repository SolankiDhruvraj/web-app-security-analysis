const express = require('express');
const router = express.Router();
const {
    getIpInfo,
    scanPorts,
    detectTech,
    scanHeaders,
    scanSSL,
    crawlEndpoints,
    analyzeCookies,
    repeatRequest
} = require('../controllers/scanController');

const {
    generateAiReport,
    enumSubdomains,
    checkCors,
    checkGit,
    checkS3
} = require('../controllers/advancedController');

// Recon Module (Shodan-Lite)
router.post('/recon/ip', getIpInfo);
router.post('/recon/ports', scanPorts);
router.post('/recon/tech', detectTech);
router.post('/recon/subdomains', enumSubdomains); // NEW

// Web Analysis Module (Burp-Lite)
router.post('/web/headers', scanHeaders);
router.post('/web/ssl', scanSSL);
router.post('/web/cookies', analyzeCookies);
router.post('/web/endpoints', crawlEndpoints);

// Advanced / AI
router.post('/advanced/ai-report', generateAiReport);
router.post('/advanced/vuln/cors', checkCors);
router.post('/advanced/vuln/git', checkGit); // NEW
router.post('/advanced/vuln/s3', checkS3);   // NEW

// Tools
router.post('/tools/repeater', repeatRequest);

module.exports = router;
