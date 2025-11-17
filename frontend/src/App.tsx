// import './index.css';
// import { useEffect, useState } from 'react';
// import RFMExport from './exportcsv';
import './index.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Navbar from './components/Navbar';
import Visuals from './components/Visuals';
import RFMExport from './exportcsv';

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        {/* Landing Page */}
        <Route
          path="/"
          element={
            <main
              style={{
                display: 'flex',
                justifyContent: 'center',
                flexDirection: 'column',
                alignItems: 'center',
                minHeight: '100vh',
                padding: '40px 20px',
                overflowY: 'auto',
                paddingTop: '100px', // makes room for navbar
              }}
            >
              {/* === YOUR ORIGINAL LANDING CONTENT UNCHANGED === */}
              <img
                src="splash.png"
                style={{
                  width: '300px',
                  height: '300px',
                  marginBottom: '20px',
                }}
              ></img>
              <h1
                style={{
                  fontSize: '28px',
                  marginBottom: '40px',
                  textAlign: 'center',
                  fontStyle: 'italic',
                  maxWidth: '700px',
                }}
              >
                &quot; From large and overwhelming spreadsheets to clear visual
                insight, all in the blink of an eye &quot;
              </h1>
              {/* keep ALL your existing sections and API test block exactly as-is */}
              <div style={{ maxWidth: '800px', textAlign: 'left' }}>
                {/* ... ALL your current <section> blocks ... */}
                <div
                  style={{
                    marginTop: '30px',
                    padding: '20px',
                    backgroundColor: '#e8f5e9',
                    borderRadius: '8px',
                    textAlign: 'center',
                  }}
                >
                  <RFMExport />
                </div>
              </div>
            </main>
          }
        />
        {/* Visuals Page */}
        <Route path="/visuals" element={<Visuals />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
