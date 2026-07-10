import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

const TIME_SLOTS = ["12:00", "13:00", "14:00", "18:00", "19:00", "20:00", "21:00"];

const NewReservation = () => {
  const navigate = useNavigate();
  const today = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState({ date: today, timeSlot: "", guests: 2, tableId: "" });
  const [availability, setAvailability] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Re-check availability whenever date or guests changes
  useEffect(() => {
    const checkAvailability = async () => {
      if (!form.date) return;
      setChecking(true);
      setError("");
      try {
        const { data } = await api.get("/reservations/availability", {
          params: { date: form.date, guests: form.guests },
        });
        setAvailability(data.availability);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to check availability");
      } finally {
        setChecking(false);
      }
    };
    checkAvailability();
  }, [form.date, form.guests]);

  const tablesForSelectedSlot =
    availability.find((a) => a.timeSlot === form.timeSlot)?.availableTables || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.timeSlot) {
      setError("Please select a time slot");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        date: form.date,
        timeSlot: form.timeSlot,
        guests: Number(form.guests),
      };
      if (form.tableId) payload.tableId = form.tableId;

      await api.post("/reservations", payload);
      setSuccess("Reservation confirmed!");
      setTimeout(() => navigate("/"), 1000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create reservation");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: 480 }}>
        <h2>New Reservation</h2>
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div>
            <label>Date</label>
            <input
              type="date"
              required
              min={today}
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value, timeSlot: "", tableId: "" })}
            />
          </div>

          <div>
            <label>Number of Guests</label>
            <input
              type="number"
              min={1}
              required
              value={form.guests}
              onChange={(e) =>
                setForm({ ...form, guests: e.target.value, timeSlot: "", tableId: "" })
              }
            />
          </div>

          <div>
            <label>Time Slot</label>
            <select
              required
              value={form.timeSlot}
              onChange={(e) => setForm({ ...form, timeSlot: e.target.value, tableId: "" })}
            >
              <option value="">-- Select a time slot --</option>
              {TIME_SLOTS.map((slot) => {
                const entry = availability.find((a) => a.timeSlot === slot);
                const openCount = entry?.availableTables.length || 0;
                return (
                  <option key={slot} value={slot} disabled={openCount === 0}>
                    {slot} {openCount === 0 ? "(fully booked)" : `(${openCount} table(s) open)`}
                  </option>
                );
              })}
            </select>
          </div>

          {form.timeSlot && (
            <div>
              <label>Table (optional — leave blank to auto-assign best fit)</label>
              <select
                value={form.tableId}
                onChange={(e) => setForm({ ...form, tableId: e.target.value })}
              >
                <option value="">Auto-assign</option>
                {tablesForSelectedSlot.map((t) => (
                  <option key={t._id} value={t._id}>
                    Table {t.tableNumber} (seats {t.capacity})
                  </option>
                ))}
              </select>
            </div>
          )}

          <button type="submit" disabled={submitting || checking}>
            {submitting ? "Booking..." : "Confirm Reservation"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default NewReservation;
