import {useEffect, useRef, useState} from 'react';
import DateField from './DateField.jsx';
import {parseMinCapacity} from './capacity.js';

export default function RoomsView({onBookRoom}) {
  const [date, setDate] = useState('2027-03-15');
  const [minCapacity, setMinCapacity] = useState('');
  const [rooms, setRooms] = useState([]);
  const [loadedKey, setLoadedKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);
  const inputRef = useRef(null);

  const capacityValidation = parseMinCapacity(minCapacity, {withExample: true});
  const normalizedCapacity = capacityValidation.value === null ? '' : String(capacityValidation.value);
  const currentKey = `${date}|${normalizedCapacity}`;
  const isValidationError = !capacityValidation.valid;
  const activeError = isValidationError ? capacityValidation.error : error;
  const isLoading = !isValidationError && !error && (loading || loadedKey !== currentKey);

  useEffect(() => {
    if (!capacityValidation.valid) {
      setLoading(false);
      setError('');
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError('');

    const params = new URLSearchParams({date});
    if (normalizedCapacity) {
      params.set('minCapacity', normalizedCapacity);
    }

    fetch(`/api/rooms?${params.toString()}`, {signal: controller.signal})
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          const apiError = new Error(data?.error || 'Không tải được danh sách phòng');
          apiError.isAppError = true;
          throw apiError;
        }
        if (!Array.isArray(data)) {
          const shapeError = new Error('Dữ liệu danh sách phòng không hợp lệ');
          shapeError.isAppError = true;
          throw shapeError;
        }
        return data;
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setRooms(data);
          setLoadedKey(currentKey);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === 'AbortError') return;
        const message = err?.isAppError && err.message
          ? err.message
          : 'Không thể kết nối đến máy chủ. Vui lòng thử lại.';
        setError(message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [date, capacityValidation.valid, normalizedCapacity, currentKey, reloadNonce]);

  const handleDateChange = (nextDate) => {
    if (!nextDate) return;
    setDate(nextDate);
  };

  const handleClearCapacity = () => {
    setMinCapacity('');
    inputRef.current?.focus();
  };

  return (
    <section className="page-section">
      <h1 className="page-title">Phòng họp</h1>

      <div className="filter-bar">
        <DateField
          value={date}
          onChange={handleDateChange}
          prefix="Ngày: "
          className="date-pill"
          ariaLabel="Lọc theo ngày"
        />
        <div className={`capacity-filter ${isValidationError ? 'invalid' : ''}`}>
          <label htmlFor="capacity-filter-input" className="capacity-filter-label">
            Số người dự họp:
          </label>
          <input
            ref={inputRef}
            id="capacity-filter-input"
            type="text"
            inputMode="numeric"
            className="capacity-filter-input"
            value={minCapacity}
            onChange={(event) => setMinCapacity(event.target.value)}
            placeholder="Tất cả"
            aria-invalid={isValidationError ? 'true' : undefined}
            aria-describedby={isValidationError ? 'capacity-filter-error' : undefined}
          />
          {minCapacity !== '' && (
            <button
              type="button"
              className="capacity-filter-clear"
              onClick={handleClearCapacity}
              aria-label="Xóa lọc số người dự họp"
              title="Xóa lọc"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {isValidationError && (
        <p id="capacity-filter-error" className="feedback error" role="alert">
          {capacityValidation.error}
        </p>
      )}

      {!isValidationError && error && (
        <div className="feedback-row" role="alert">
          <p className="feedback error">{error}</p>
          <button
            type="button"
            className="btn-secondary btn-retry"
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            Thử lại
          </button>
        </div>
      )}

      {!activeError &&
        (isLoading ? (
          <p className="muted-text">Đang tải danh sách phòng...</p>
        ) : rooms.length === 0 ? (
          <p className="muted-text">
            {normalizedCapacity
              ? `Không có phòng họp nào chứa được từ ${normalizedCapacity} người.`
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
