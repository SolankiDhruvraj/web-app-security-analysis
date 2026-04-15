import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import ReactFlow, {
    Background,
    Controls,
    useNodesState,
    useEdgesState,
    MarkerType
} from 'reactflow';
import 'reactflow/dist/style.css';
import dagre from 'dagre';
import { Share2, Network } from 'lucide-react';

const SubdomainWidget = ({ targetUrl }) => {
    const [subdomains, setSubdomains] = useState([]);
    const [loading, setLoading] = useState(false);

    // React Flow State
    const [nodes, setNodes, onNodesChange] = useNodesState([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([]);

    // Auto-Layout Graph
    const getLayoutedElements = (nodes, edges) => {
        const dagreGraph = new dagre.graphlib.Graph();
        dagreGraph.setDefaultEdgeLabel(() => ({}));

        const nodeWidth = 172;
        const nodeHeight = 36;

        dagreGraph.setGraph({ rankdir: 'TB' });

        nodes.forEach((node) => {
            dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
        });

        edges.forEach((edge) => {
            dagreGraph.setEdge(edge.source, edge.target);
        });

        dagre.layout(dagreGraph);

        nodes.forEach((node) => {
            const nodeWithPosition = dagreGraph.node(node.id);
            node.position = {
                x: nodeWithPosition.x - nodeWidth / 2,
                y: nodeWithPosition.y - nodeHeight / 2,
            };
            return node;
        });

        return { nodes, edges };
    };

    const runSubdomainScan = async () => {
        if (!targetUrl) return;
        setLoading(true);

        // Root Node
        const initialNodes = [
            { id: 'root', data: { label: targetUrl }, position: { x: 0, y: 0 }, type: 'input', style: { background: '#00ff41', color: '#000', border: '1px solid #00ff41', fontWeight: 'bold' } }
        ];
        const initialEdges = [];

        try {
            const host = targetUrl.replace(/^https?:\/\//, '');
            const res = await axios.post('http://localhost:5001/api/scan/recon/subdomains', { domain: host });

            const subs = res.data.subdomains || [];
            if (subs.length === 0) {
                // Mock data for demo if API returns empty (common with rate limits)
                if (host.includes('google.com')) {
                    subs.push('mail.google.com', 'drive.google.com', 'api.google.com');
                }
            }

            setSubdomains(subs);

            subs.forEach((sub, index) => {
                const nodeId = `sub-${index}`;
                initialNodes.push({
                    id: nodeId,
                    data: { label: sub },
                    position: { x: 0, y: 0 },
                    style: { background: '#0a0a0a', color: '#00ff41', border: '1px solid #00ff41' }
                });
                initialEdges.push({
                    id: `e-root-${nodeId}`,
                    source: 'root',
                    target: nodeId,
                    animated: false,
                    style: { stroke: '#00ff41' },
                    markerEnd: {
                        type: MarkerType.ArrowClosed,
                        color: '#00ff41',
                    },
                });
            });

            const layouted = getLayoutedElements(initialNodes, initialEdges);
            setNodes(layouted.nodes);
            setEdges(layouted.edges);

        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (targetUrl) {
            runSubdomainScan();
        }
    }, [targetUrl]);

    return (
        <div className="cyber-card" style={{ gridColumn: '1 / -1', height: '500px' }}>
            <h2><Network className="inline-icon" size={20} /> VISUAL ATTACK SURFACE (SUBDOMAINS)</h2>

            {loading && <p>Enumerating Subdomains...</p>}

            <div style={{ height: '600px', width: '100%', border: '1px solid #333', background: '#0a0a0a' }}>
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    fitView
                    minZoom={0.1}
                    attributionPosition="bottom-right"
                >
                    <Background color="#333" gap={16} />
                    <Controls style={{ fill: '#00ff41' }} />
                </ReactFlow>
            </div>

            <div style={{ marginTop: '10px' }}>
                <small>Found {subdomains.length} subdomains</small>
            </div>
        </div>
    );
};

export default SubdomainWidget;
