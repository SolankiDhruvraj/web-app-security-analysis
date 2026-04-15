import React, { useState } from 'react';
import Dashboard from './views/Dashboard';
import Repeater from './views/Repeater';

function App() {
  const [view, setView] = useState('dashboard');

  return (
    <div>
      <nav className="navbar">
        <div className="logo" style={{ fontWeight: 'bold', fontSize: '1.2em', color: '#00ff41' }}>
          CYBER<span style={{ color: 'white' }}>SCANNER</span>
        </div>
        <div className="nav-links">
          <button className={view === 'dashboard' ? 'active' : ''} onClick={() => setView('dashboard')}>DASHBOARD</button>
          <button className={view === 'repeater' ? 'active' : ''} onClick={() => setView('repeater')}>REPEATER</button>
        </div>
      </nav>

      {view === 'dashboard' && <Dashboard />}
      {view === 'repeater' && <Repeater />}
    </div>
  );
}

export default App;