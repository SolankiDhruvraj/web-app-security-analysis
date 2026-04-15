import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import ReconWidget from '../components/ReconWidget';
import WebAnalysisWidget from '../components/WebAnalysisWidget';
import AiReportWidget from '../components/AiReportWidget';
import SubdomainWidget from '../components/SubdomainWidget';
import RepeaterWidget from '../components/RepeaterWidget';
import { Search } from 'lucide-react';

const Dashboard = () => {
    const [target, setTarget] = useState('');
    const [activeTarget, setActiveTarget] = useState('');

    useEffect(() => {
        const socket = io('http://localhost:5001');

        socket.on('connect', () => {
            console.log('Connected to Real-Time Scanner:', socket.id);
        });

        socket.on('scan:progress', (data) => {
            console.log('Real-Time Update:', data);
        });

        return () => socket.disconnect();
    }, []);

    const handleScan = () => {
        if (target) {
            setActiveTarget(target);
        }
    };

    return (
        <div className="dashboard-container">
            <div style={{ textAlign: 'center', marginBottom: '30px' }}>
                <h1><Search size={32} /> THREAT INTELLIGENCE DASHBOARD</h1>
                <div style={{ maxWidth: '600px', margin: '0 auto', display: 'flex', gap: '10px' }}>
                    <input
                        type="text"
                        placeholder="Enter Target Domain or URL (e.g., google.com)"
                        value={target}
                        onChange={(e) => setTarget(e.target.value)}
                    />
                    <button onClick={handleScan} style={{ width: '150px' }}>SCAN TARGET</button>
                </div>
            </div>

            {activeTarget && (
                <div>
                    <ReconWidget targetUrl={activeTarget} />
                    <WebAnalysisWidget targetUrl={activeTarget} />
                    <SubdomainWidget targetUrl={activeTarget} />
                    <RepeaterWidget />
                    <AiReportWidget targetUrl={activeTarget} scanData={{ target: activeTarget }} />
                </div>
            )}
        </div>
    );
};

export default Dashboard;
