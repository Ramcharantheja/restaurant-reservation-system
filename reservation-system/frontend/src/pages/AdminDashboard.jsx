import { useEffect, useState } from "react";
import api from "../api/axios";

const AdminDashboard = () => {
  const [reservations, setReservations] = useState([]);
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const loadReservations = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (dateFilter) params.date = dateFilter;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get("/admin/reservations", { params });
      setReservations(data.reservations);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load reservations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReservations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFilter, statusFilter]);

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this reservation?")) return;
    try {
      await api.patch(`/admin/reservations/${id}`, { status: "cancelled" });
      setMessage("Reservation cancelled");
      loadReservations();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to cancel reservation");
    }
  };

  return (
    <div className="container">
      <h2>All Reservations (Admin)</h2>
      {error && <div className="error">{error}</div>}
      {message && <div className="success">{message}</div>}

      <div className="filters">
        <div>
          <label>Filter by date</label>
          <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        </div>
        <div>
          <label>Filter by status</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <button onClick={() => { setDateFilter(""); setStatusFilter(""); }}>
          Clear filters
        </button>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : reservations.length === 0 ? (
        <div className="card">No reservations match these filters.</div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Customer</th>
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
                <td>
                  {r.user?.name}
                  <br />
                  <small>{r.user?.email}</small>
                </td>
                <td>{r.date}</td>
                <td>{r.timeSlot}</td>
                <td>Table {r.table?.tableNumber} (seats {r.table?.capacity})</td>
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

export default AdminDashboard;
