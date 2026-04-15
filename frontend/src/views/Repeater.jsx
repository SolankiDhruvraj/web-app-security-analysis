import React, { useState } from 'react';
import axios from 'axios';
import { Send, RotateCcw } from 'lucide-react';

const Repeater = () => {
    const [url, setUrl] = useState('');
    const [method, setMethod] = useState('GET');
    const [headers, setHeaders] = useState('{\n  "User-Agent": "CyberScanner/1.0"\n}');
    const [body, setBody] = useState('');
    const [response, setResponse] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleSend = async () => {
        setLoading(true);
        setResponse(null);

        let parsedHeaders = {};
        try {
            parsedHeaders = JSON.parse(headers);
        } catch (e) {
            alert('Invalid JSON in Headers');
            setLoading(false);
            return;
        }

        try {
            const res = await axios.post('http://localhost:5001/api/scan/tools/repeater', {
                url,
                method,
                headers: parsedHeaders,
                body: method !== 'GET' ? body : undefined
            });
            setResponse(res.data);
        } catch (err) {
            console.error(err);
            setResponse({ error: err.message });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="dashboard-container">
            <h2><RotateCcw className="inline-icon" /> HTTP REPEATER</h2>

            <div className="grid-layout" style={{ gridTemplateColumns: '1fr 1fr' }}>

                {/* Request Panel */}
                <div className="cyber-card">
                    <h3>REQUEST</h3>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <select value={method} onChange={e => setMethod(e.target.value)} style={{ width: '120px' }}>
                            <option value="GET">GET</option>
                            <option value="POST">POST</option>
                            <option value="PUT">PUT</option>
                            <option value="DELETE">DELETE</option>
                            <option value="HEAD">HEAD</option>
                            <option value="OPTIONS">OPTIONS</option>
                        </select>
                        <input
                            type="text"
                            placeholder="https://example.com/api"
                            value={url}
                            onChange={e => setUrl(e.target.value)}
                        />
                    </div>

                    <label>Headers (JSON)</label>
                    <textarea
                        rows={5}
                        value={headers}
                        onChange={e => setHeaders(e.target.value)}
                        style={{ fontFamily: 'monospace' }}
                    />

                    <label>Body (Raw)</label>
                    <textarea
                        rows={5}
                        value={body}
                        onChange={e => setBody(e.target.value)}
                        disabled={method === 'GET' || method === 'HEAD'}
                    />

                    <button onClick={handleSend} disabled={loading}>
                        {loading ? 'Sending...' : <><Send size={16} /> Send Request</>}
                    </button>
                </div>

                {/* Response Panel */}
                <div className="cyber-card">
                    <h3>RESPONSE</h3>
                    {response ? (
                        <div className="data-output" style={{ height: '500px' }}>
                            <p><strong>Status:</strong> <span style={{ color: response.status >= 400 ? 'red' : '#00ff41' }}>{response.status} {response.statusText}</span></p>
                            <p><strong>Headers:</strong></p>
                            <pre>{JSON.stringify(response.headers, null, 2)}</pre>
                            <p><strong>Body:</strong></p>
                            <pre>{typeof response.data === 'object' ? JSON.stringify(response.data, null, 2) : response.data}</pre>
                        </div>
                    ) : <p>No response yet.</p>}
                </div>

            </div>
        </div>
    );
};

export default Repeater;
