import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Shield, Globe, Server, Terminal } from 'lucide-react';

const ReconWidget = ({ targetUrl }) => {
    const [ipInfo, setIpInfo] = useState(null);
    const [ports, setPorts] = useState(null);
    const [tech, setTech] = useState(null);
    const [loading, setLoading] = useState({ ip: false, ports: false, tech: false });

    const runRecon = async () => {
        if (!targetUrl) return;

        setLoading({ ip: true, ports: true, tech: true });

        // IP Info
        axios.post('http://localhost:5001/api/scan/recon/ip', { host: targetUrl })
            .then(res => setIpInfo(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(prev => ({ ...prev, ip: false })));

        // Ports
        axios.post('http://localhost:5001/api/scan/recon/ports', { host: targetUrl })
            .then(res => setPorts(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(prev => ({ ...prev, ports: false })));

        // Tech
        axios.post('http://localhost:5001/api/scan/recon/tech', { url: targetUrl.startsWith('http') ? targetUrl : `https://${targetUrl}` })
            .then(res => setTech(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(prev => ({ ...prev, tech: false })));
    };

    useEffect(() => {
        if (targetUrl) {
            runRecon();
        }
    }, [targetUrl]);

    return (
        <div className="cyber-card">
            <h2><Globe className="inline-icon" size={20} /> Reconnaissance</h2>

            <div className="grid-layout">
                {/* IP Info */}
                <div className="data-output">
                    <h3>TARGET INFO</h3>
                    {loading.ip ? <p>Scanning...</p> : (
                        ipInfo ? (
                            <pre>{JSON.stringify(ipInfo, null, 2)}</pre>
                        ) : <p>No data</p>
                    )}
                </div>

                {/* Ports */}
                <div className="data-output">
                    <h3><Server className="inline-icon" size={16} /> OPEN PORTS</h3>
                    {loading.ports ? <p>Scanning ports (this may take time)...</p> : (
                        ports ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                                {ports.openPorts.length > 0 ? ports.openPorts.map(p => (
                                    <span key={p} className="status-badge status-open">{p}</span>
                                )) : <p>No open ports found (or firewall blocked)</p>}
                            </div>
                        ) : <p>No data</p>
                    )}
                </div>

                {/* Tech */}
                <div className="data-output">
                    <h3><Terminal className="inline-icon" size={16} /> TECH STACK</h3>
                    {loading.tech ? <p>Detecting...</p> : (
                        tech ? (
                            <ul>
                                <li>Server: {tech.server}</li>
                                <li>Powered By: {tech.xPoweredBy}</li>
                                <li>Generator: {tech.metaGenerator}</li>
                            </ul>
                        ) : <p>No data</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ReconWidget;
