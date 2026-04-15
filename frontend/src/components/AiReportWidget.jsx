import React, { useState } from 'react';
import axios from 'axios';
import { Bot, FileText, Loader } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const AiReportWidget = ({ targetUrl, scanData }) => {
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const generateReport = async () => {
        if (!targetUrl) return;
        setLoading(true);
        setError(null);

        try {
            const res = await axios.post('http://localhost:5001/api/scan/advanced/ai-report', {
                scanData: { target: targetUrl, ...scanData }
            });
            setReport(res.data.report);
        } catch (err) {
            console.error(err);
            setError('Failed to generate report. Ensure Gemini API Key is configured.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="cyber-card" style={{ gridColumn: '1 / -1' }}>
            <h2><Bot className="inline-icon" size={20} /> AI THREAT INTELLIGENCE</h2>

            {!report && !loading && (
                <button onClick={generateReport} disabled={!targetUrl} className="cy-button-large">
                    <FileText className="inline-icon" /> GENERATE EXECUTIVE REPORT
                </button>
            )}

            {loading && (
                <div className="loading-state">
                    <Loader className="spin" size={30} />
                    <p>ANALYZING VULNERABILITIES WITH AI...</p>
                </div>
            )}

            {error && <p className="error-text">{error}</p>}

            {report && (
                <div className="report-content" style={{
                    textAlign: 'left',
                    padding: '20px',
                    background: 'rgba(0, 0, 0, 0.6)',
                    border: '1px solid var(--neon-green)',
                    borderRadius: '4px',
                    marginTop: '20px',
                    fontFamily: 'monospace',
                    color: '#e0e0e0',
                    boxShadow: '0 0 10px rgba(0, 255, 65, 0.1)',
                    whiteSpace: 'pre-wrap'
                }}>
                    <ReactMarkdown>{report}</ReactMarkdown>
                </div>
            )}
        </div>
    );
};

export default AiReportWidget;
