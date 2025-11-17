// import './index.css';
// import { useEffect, useState } from 'react';
// import RFMExport from './exportcsv';
import './index.css';
import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Navbar from './components/Navbar';
import Visuals from './components/Visuals';
import RFMExport from './exportcsv';

function App() {
  const [apiStatus, setApiStatus] = useState<string>('Checking API...');

  // Make API calls to demonstrate backend connectivity
  useEffect(() => {
    const testBackendAPI = async () => {
      const backendUrl =
        process.env.REACT_APP_BACKEND_PROXY || 'http://localhost:8080';

      try {
        console.log('=== Testing Backend API ===');

        // 1. Get paginated customers (first 5)
        console.log('\n1. GET /api/rfm/customers?size=5');
        const customersResponse = await fetch(
          `${backendUrl}/api/rfm/customers?size=5`
        );
        const customersData = await customersResponse.json();
        console.log('Response:', customersData);
        console.log(
          `Total Elements: ${customersData.totalElements}, Page: ${customersData.currentPage + 1}/${customersData.totalPages}`
        );

        // 2. Get single customer RFM
        if (customersData.customers && customersData.customers.length > 0) {
          const customerId = customersData.customers[0].customerId;
          console.log(`\n2. GET /api/rfm/customer/${customerId}`);
          const customerResponse = await fetch(
            `${backendUrl}/api/rfm/customer/${customerId}`
          );
          const customerData = await customerResponse.json();
          console.log('Single Customer RFM:', customerData);
        }

        // 3. Get available countries
        console.log('\n3. GET /api/rfm/countries');
        const countriesResponse = await fetch(
          `${backendUrl}/api/rfm/countries`
        );
        const countriesData = await countriesResponse.json();
        console.log('Available Countries:', countriesData);

        // 4. Filter by country with pagination
        if (countriesData && countriesData.length > 0) {
          const country = countriesData[0];
          console.log(
            `\n4. POST /api/rfm/calculate?size=3 (country: ${country})`
          );
          const filterResponse = await fetch(
            `${backendUrl}/api/rfm/calculate?size=3`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ country }),
            }
          );
          const filterData = await filterResponse.json();
          console.log('Filtered RFM:', filterData);
        }

        console.log('\n=== API Tests Complete ===');
        console.log('See backend/README.md for full API documentation');
        setApiStatus('✅ API Connected - Check console for results');
      } catch (error) {
        console.error('API Error:', error);
        setApiStatus('❌ API Connection Failed');
      }
    };

    testBackendAPI();
  }, []);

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
                  <p>
                    <strong>API Status:</strong> {apiStatus}
                  </p>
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
