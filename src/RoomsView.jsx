import {useEffect, useState} from 'react';
import DateField from './DateField.jsx';

function validateMinCapacity(rawValue) {
  const trimmed = rawValue.trim();
  if (trimmed === '') return {valid: true, value: ''};
  if (!/^\d+$/.test(trimmed)) {
    return {valid: false, error: 'Số người dự họp phải là số nguyên dương (ví dụ: 8)'};
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return {valid: false, error: 'Số người dự họp phải là số nguyên dương (ví dụ: 8)'};
  }
  return {valid: true, value: String(parsed)};
}

export default function RoomsView({onBookRoom}) {
  const [date, setDate] = useState('2027-03-15');
  const [minCapacity, setMinCapacity] = useState('');
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const capacityValidation = validateMinCapacity(minCapacity);
  const activeError = capacityValidation.valid ? error : capacityValidation.error;

  useEffect(() => {
    if (!capacityValidation.valid) {
      setLoading(false);
      setError('');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    const params = new URLSearchParams({date});
    if (capacityValidation.value) {
      params.set('minCapacity', capacityValidation.value);
    }

    fetch(`/api/rooms?${params.toString()}`)
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.error || 'Không tải được danh sách phòng');
        }
        if (!Array.isArray(data)) {
          throw new Error('Dữ liệu danh sách phòng không hợp lệ');
        }
        return data;
      })
      .then((data) => {
        if (!cancelled) setRooms(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [date, capacityValidation.valid, capacityValidation.value]);

  return (
    <section className="page-section">
      <h1 className="page-title">Phòng họp</h1>

      <div className="filter-bar">
        <DateField
          value={date}
          onChange={setDate}
          prefix="Ngày: "
          className="date-pill"
          ariaLabel="Lọc theo ngày"
        />
        <label className={`capacity-filter ${capacityValidation.valid ? '' : 'invalid'}`}>
          <span className="capacity-filter-label">Số người dự họp:</span>
          <input
            type="text"
            inputMode="numeric"
            className="capacity-filter-input"
            value={minCapacity}
            onChange={(event) => setMinCapacity(event.target.value)}
            placeholder="Tất cả"
            aria-label="Số người dự họp"
            aria-invalid={capacityValidation.valid ? undefined : 'true'}
            aria-describedby={capacityValidation.valid ? undefined : 'capacity-filter-error'}
          />
          {minCapacity !== '' && (
            <button
              type="button"
              className="capacity-filter-clear"
              onClick={() => setMinCapacity('')}
              aria-label="Xóa lọc số người dự họp"
              title="Xóa lọc"
            >
              ×
            </button>
          )}
        </label>
      </div>

      {activeError && (
        <p id="capacity-filter-error" className="feedback error" role="alert">
          {activeError}
        </p>
      )}

      {!activeError &&
        (loading ? (
          <p className="muted-text">Đang tải danh sách phòng...</p>
        ) : rooms.length === 0 ? (
          <p className="muted-text">
            {capacityValidation.value
              ? `Không có phòng họp nào chứa được từ ${capacityValidation.value} người.`
              : 'Hiện chưa có phòng họp nào.'}
          </p>
        ) : (
          <div className="card-grid">
            {rooms.map((room) => {
              const slots = room.bookedSlots || [];
              return (
                <article key={room.id} className="card">
                  <h2 className="card-title">{room.name}</h2>
                  <p className="card-meta">Sức chứa: {room.capacity} người</p>
                  <div className="slot-list">
                    {slots.length === 0 ? (
                      <p className="slot-empty">Còn trống cả ngày</p>
                    ) : (
                      slots.map((slot, index) => (
                        <p key={`${slot.startTime}-${slot.endTime}-${index}`} className="slot-booked">
                          {slot.startTime}–{slot.endTime} đã đặt
                        </p>
                      ))
                    )}
                  </div>
                  <div className="card-actions">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => onBookRoom(String(room.id), date)}
                    >
                      Đặt phòng này
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ))}
    </section>
  );
}
