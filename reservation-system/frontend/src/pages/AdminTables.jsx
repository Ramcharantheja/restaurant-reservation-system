import { useEffect, useState } from "react";
import api from "../api/axios";

const AdminTables = () => {
  const [tables, setTables] = useState([]);
  const [form, setForm] = useState({ tableNumber: "", capacity: "" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadTables = async () => {
    try {
      const { data } = await api.get("/tables");
      setTables(data.tables);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load tables");
    }
  };

  useEffect(() => {
    loadTables();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await api.post("/tables", {
        tableNumber: Number(form.tableNumber),
        capacity: Number(form.capacity),
      });
      setMessage("Table added");
      setForm({ tableNumber: "", capacity: "" });
      loadTables();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add table");
    }
  };

  const handleDeactivate = async (id) => {
    if (!window.confirm("Deactivate this table? It will no longer accept new bookings.")) return;
    try {
      await api.delete(`/tables/${id}`);
      loadTables();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to deactivate table");
    }
  };

  return (
    <div className="container">
      <h2>Manage Tables</h2>
      {error && <div className="error">{error}</div>}
      {message && <div className="success">{message}</div>}

      <div className="card">
        <h3>Add Table</h3>
        <form onSubmit={handleCreate}>
          <div>
            <label>Table Number</label>
            <input
              type="number"
              required
              value={form.tableNumber}
              onChange={(e) => setForm({ ...form, tableNumber: e.target.value })}
            />
          </div>
          <div>
            <label>Capacity</label>
            <input
              type="number"
              min={1}
              required
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            />
          </div>
          <button type="submit">Add Table</button>
        </form>
      </div>

      <table>
        <thead>
          <tr>
            <th>Table #</th>
            <th>Capacity</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {tables.map((t) => (
            <tr key={t._id}>
              <td>{t.tableNumber}</td>
              <td>{t.capacity}</td>
              <td>
                <button className="danger" onClick={() => handleDeactivate(t._id)}>
                  Deactivate
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AdminTables;
