import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

const CustomerDashboard = () => {
  const [reservations, setReservations] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadReservations = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/reservations/my");
      setReservations(data.reservations);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load reservations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReservations();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this reservation?")) return;
    try {
      await api.delete(`/reservations/${id}`);
      setMessage("Reservation cancelled");
      loadReservations();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to cancel reservation");
    }
  };

  return (
    <div className="container">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>My Reservations</h2>
        <Link to="/new">
          <button>+ New Reservation</button>
        </Link>
      </div>

      {error && <div className="error">{error}</div>}
      {message && <div className="success">{message}</div>}

      {loading ? (
        <p>Loading...</p>
      ) : reservations.length === 0 ? (
        <div className="card">You have no reservations yet.</div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Time</th>
              <th>Table</th>
              <th>Guests</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {reservations.map((r) => (
              <tr key={r._id}>
                <td>{r.date}</td>
                <td>{r.timeSlot}</td>
                <td>
                  Table {r.table?.tableNumber} (seats {r.table?.capacity})
                </td>
                <td>{r.guests}</td>
                <td className={`status-${r.status}`}>{r.status}</td>
                <td>
                  {r.status === "confirmed" && (
                    <button className="danger" onClick={() => handleCancel(r._id)}>
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default CustomerDashboard;
