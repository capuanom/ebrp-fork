import './index.css';
import { useEffect, useState } from 'react';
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
    <main
      style={{
        display: 'flex',
        justifyContent: 'center',
        flexDirection: 'column',
        alignItems: 'center',
        minHeight: '100vh',
        padding: '40px 20px',
        overflowY: 'auto',
      }}
    >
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
        &quot;From large and overwhelming spreadsheets to clear visual insight,
        all in the blink of an eye&quot;
      </h1>

      <div style={{ maxWidth: '800px', textAlign: 'left' }}>
        <section style={{ marginBottom: '30px' }}>
          <h2
            style={{ fontSize: '24px', marginBottom: '12px', color: '#2c3e50' }}
          >
            The Problem
          </h2>
          <p style={{ fontSize: '16px', lineHeight: '1.6', color: '#34495e' }}>
            Retailers collect enormous amounts of transactional data but
            struggle to extract actionable insights. Data analysts spend large
            amounts of time cleaning CSV files, calculating RFM metrics, and
            building static charts. This slows down marketing development and
            blocks opportunities for growing businesses and their revenue.
          </p>
        </section>

        <section style={{ marginBottom: '30px' }}>
          <h2
            style={{ fontSize: '24px', marginBottom: '12px', color: '#2c3e50' }}
          >
            Our Target Users
          </h2>
          <ul
            style={{
              fontSize: '16px',
              lineHeight: '1.8',
              color: '#34495e',
              paddingLeft: '20px',
            }}
          >
            <li>Business and Data Analysts in retail or e-commerce</li>
            <li>Marketing Managers who want insight on customer segments</li>
            <li>
              Teachers and students researching or exploring retail data
              analytics
            </li>
          </ul>
        </section>

        <section style={{ marginBottom: '30px' }}>
          <h2
            style={{ fontSize: '24px', marginBottom: '12px', color: '#2c3e50' }}
          >
            What We Deliver
          </h2>
          <ul
            style={{
              fontSize: '16px',
              lineHeight: '1.8',
              color: '#34495e',
              paddingLeft: '20px',
            }}
          >
            <li>Process public or private retail datasets</li>
            <li>Provide actionable insights quickly</li>
            <li>
              Enable data-driven marketing and customer retention strategies
            </li>
            <li>Built to smoothly support premium features in the future</li>
          </ul>
        </section>

        <p
          style={{
            fontSize: '20px',
            textAlign: 'center',
            marginTop: '40px',
            padding: '20px',
            backgroundColor: '#ecf0f1',
            borderRadius: '8px',
          }}
        >
          <strong>Coming soon</strong>
        </p>

        <div
          style={{
            marginTop: '30px',
            padding: '20px',
            backgroundColor: '#e8f5e9',
            borderRadius: '8px',
            textAlign: 'center',
          }}
        >
          <RFMExport/>
          
          <p style={{ fontSize: '16px', marginBottom: '10px' }}>
            <strong>API Status:</strong> {apiStatus}
          </p>
          <p style={{ fontSize: '14px', color: '#555' }}>
            Open browser console (F12) to see live API calls
          </p>
          <p style={{ fontSize: '14px', color: '#555', marginTop: '8px' }}>
            Full documentation: <code>backend/README.md</code>
          </p>
        </div>
      </div>
    </main>
  );
}

export default App;
