import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Lock, FileText, Link, Cookie } from 'lucide-react';

const WebAnalysisWidget = ({ targetUrl }) => {
    const [headers, setHeaders] = useState(null);
    const [ssl, setSsl] = useState(null);
    const [endpoints, setEndpoints] = useState(null);
    const [cookies, setCookies] = useState(null);
    const [loading, setLoading] = useState({ headers: false, ssl: false, endpoints: false, cookies: false });

    const runAnalysis = async () => {
        if (!targetUrl) return;
        const formattedUrl = targetUrl.startsWith('http') ? targetUrl : `https://${targetUrl}`;

        setLoading({ headers: true, ssl: true, endpoints: true, cookies: true });

        // Headers
        axios.post('http://localhost:5001/api/scan/web/headers', { url: formattedUrl })
            .then(res => setHeaders(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(prev => ({ ...prev, headers: false })));

        // SSL
        axios.post('http://localhost:5001/api/scan/web/ssl', { host: targetUrl })
            .then(res => setSsl(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(prev => ({ ...prev, ssl: false })));

        // Endpoints
        axios.post('http://localhost:5001/api/scan/web/endpoints', { url: formattedUrl })
            .then(res => setEndpoints(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(prev => ({ ...prev, endpoints: false })));

        // Cookies
        axios.post('http://localhost:5001/api/scan/web/cookies', { url: formattedUrl })
            .then(res => setCookies(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(prev => ({ ...prev, cookies: false })));
    };

    useEffect(() => {
        if (targetUrl) {
            runAnalysis();
        }
    }, [targetUrl]);

    return (
        <div className="cyber-card">
            <h2><Lock className="inline-icon" size={20} /> Web Analysis</h2>

            <div className="grid-layout">

                {/* SSL */}
                <div className="data-output">
                    <h3>SSL CERTIFICATE</h3>
                    {loading.ssl ? <p>Checking...</p> : (
                        ssl ? (
                            <div>
                                <p>Valid: <span style={{ color: ssl.valid ? '#00ff41' : 'red' }}>{ssl.valid ? 'YES' : 'NO'}</span></p>
                                <p>Days Remaining: {ssl.daysRemaining}</p>
                                <p>Issuer: {typeof ssl.issuer === 'object' ? JSON.stringify(ssl.issuer) : ssl.issuer}</p>
                            </div>
                        ) : <p>No data</p>
                    )}
                </div>

                {/* Headers */}
                <div className="data-output">
                    <h3><FileText className="inline-icon" size={16} /> SECURITY HEADERS</h3>
                    {loading.headers ? <p>Analyzing...</p> : (
                        headers ? (
                            <pre>{JSON.stringify(headers.securityAnalysis, null, 2)}</pre>
                        ) : <p>No data</p>
                    )}
                </div>

                {/* Cookies */}
                <div className="data-output">
                    <h3><Cookie className="inline-icon" size={16} /> COOKIES</h3>
                    {loading.cookies ? <p>Analyzing...</p> : (
                        cookies ? (
                            <pre>{JSON.stringify(cookies, null, 2)}</pre>
                        ) : <p>No data</p>
                    )}
                </div>

                {/* Endpoints */}
                <div className="data-output">
                    <h3><Link className="inline-icon" size={16} /> CRAWLED LINKS</h3>
                    {loading.endpoints ? <p>Crawling...</p> : (
                        endpoints ? (
                            <div>
                                <p>Found: {endpoints.count}</p>
                                <ul style={{ maxHeight: '100px', overflowY: 'scroll' }}>
                                    {endpoints.links.slice(0, 20).map((l, i) => <li key={i}>{l}</li>)}
                                    {endpoints.links.length > 20 && <li>...and more</li>}
                                </ul>
                            </div>
                        ) : <p>No data</p>
                    )}
                </div>

            </div>
        </div>
    );
};

export default WebAnalysisWidget;
