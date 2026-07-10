import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className={`navbar ${user?.role === "admin" ? "admin" : ""}`}>
      <div>
        <Link to="/">Reservations</Link>
        {user?.role === "customer" && <Link to="/new">New Reservation</Link>}
        {user?.role === "admin" && <Link to="/admin/tables">Manage Tables</Link>}
        {user && <span className="badge">{user.role.toUpperCase()}</span>}
      </div>
      <div>
        {user ? (
          <>
            <span style={{ marginRight: 16 }}>{user.name}</span>
            <button onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
