import React, { useState } from 'react';
import axios from 'axios';
import { Send, Code, Database, Globe } from 'lucide-react';

const RepeaterWidget = () => {
    const [method, setMethod] = useState('GET');
    const [url, setUrl] = useState('');
    const [headers, setHeaders] = useState('{\n  "Content-Type": "application/json"\n}');
    const [body, setBody] = useState('');
    const [response, setResponse] = useState(null);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('request'); // 'request' or 'response'

    const sendRequest = async () => {
        setLoading(true);
        setResponse(null);
        setActiveTab('response');

        try {
            let parsedHeaders = {};
            try {
                parsedHeaders = JSON.parse(headers);
            } catch (e) {
                alert("Invalid JSON in Headers");
                setLoading(false);
                return;
            }

            const res = await axios.post('http://localhost:5001/api/scan/tools/repeater', {
                method,
                url,
                headers: parsedHeaders,
                body: body
            });

            setResponse(res.data);
        } catch (err) {
            setResponse(err.response ? err.response.data : { error: err.message });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="cyber-card" style={{ gridColumn: '1 / -1', minHeight: '500px' }}>
            <h2><Globe className="inline-icon" size={20} /> HTTP REPEATER (INTERCEPTOR)</h2>

            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    style={{ width: '100px', background: '#000', color: '#00ff41', border: '1px solid #00ff41' }}
                >
                    <option>GET</option>
                    <option>POST</option>
                    <option>PUT</option>
                    <option>DELETE</option>
                    <option>PATCH</option>
                    <option>HEAD</option>
                    <option>OPTIONS</option>
                </select>
                <input
                    type="text"
                    placeholder="Enter URL (e.g. https://api.example.com/users)"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    style={{ flex: 1 }}
                />
                <button onClick={sendRequest} disabled={!url || loading}>
                    {loading ? 'SENDING...' : <><Send size={16} className="inline-icon" /> SEND</>}
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', height: '400px' }}>

                {/* Request Panel */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <h3 style={{ borderBottom: '1px solid #333', paddingBottom: '5px' }}>Request</h3>

                    <label>Headers (JSON):</label>
                    <textarea
                        value={headers}
                        onChange={(e) => setHeaders(e.target.value)}
                        style={{ height: '120px', fontFamily: 'monospace', fontSize: '12px' }}
                    />

                    <label>Body (Raw):</label>
                    <textarea
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        style={{ flex: 1, fontFamily: 'monospace', fontSize: '12px' }}
                        disabled={method === 'GET' || method === 'HEAD'}
                        placeholder={method === 'GET' ? 'Body not allowed for GET requests' : ''}
                    />
                </div>

                {/* Response Panel */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <h3 style={{ borderBottom: '1px solid #333', paddingBottom: '5px' }}>Response</h3>

                    <div className="data-output" style={{ flex: 1, maxHeight: 'none' }}>
                        {loading && <p>Waiting for response...</p>}
                        {!loading && !response && <p>No request sent yet.</p>}

                        {response && (
                            <>
                                <div style={{ marginBottom: '10px', borderBottom: '1px solid #333', paddingBottom: '5px' }}>
                                    <span style={{
                                        color: response.status >= 200 && response.status < 300 ? '#00ff41' : 'red',
                                        fontWeight: 'bold'
                                    }}>
                                        {response.status} {response.statusText}
                                    </span>
                                </div>
                                <div style={{ fontSize: '12px', color: '#aaa', marginBottom: '10px' }}>
                                    <strong>Headers:</strong>
                                    <pre>{JSON.stringify(response.headers, null, 2)}</pre>
                                </div>
                                <div style={{ borderTop: '1px solid #333', paddingTop: '10px' }}>
                                    <strong>Body:</strong>
                                    <pre style={{ overflowX: 'auto' }}>
                                        {typeof response.data === 'object' ? JSON.stringify(response.data, null, 2) : response.data}
                                    </pre>
                                </div>
                            </>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
};

export default RepeaterWidget;
