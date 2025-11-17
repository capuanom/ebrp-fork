import { Link } from 'react-router-dom';

const Navbar = () => {
  return (
    <nav
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '10px 20px',
        backgroundColor: '#2c3e50',
        color: 'white',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: '60px',
        zIndex: 1000,
      }}
    >
      <h2 style={{ margin: 0 }}>RFM Dashboard</h2>

      <div style={{ display: 'flex', gap: '20px' }}>
        <Link style={{ color: 'white', textDecoration: 'none' }} to="/">
          Home
        </Link>

        <Link style={{ color: 'white', textDecoration: 'none' }} to="/visuals">
          Visuals
        </Link>
      </div>
    </nav>
  );
};

export default Navbar;
