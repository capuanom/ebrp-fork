import './index.css';

function App() {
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
      </div>
    </main>
  );
}

export default App;
