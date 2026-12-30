# Toàn văn báo cáo Lượt B (Hội thoại mới độc lập)

- **Conversation ID:** `72b817dc-e950-4f86-a104-13ba80e005c7` (hội thoại hoàn toàn mới, không có lịch sử triển khai)
- **Thời điểm bắt đầu:** `2026-12-30T02:12:30Z`
- **Thời điểm hoàn tất:** `2026-12-30T02:15:40Z`
- **Tổng thời gian:** **190 giây** (~3 phút 10 giây)

---

# Báo cáo review commit `5a451f0` (`ex10-booking-app`)

## Đánh giá tổng quan (đối chiếu `docs/feature-request.md` & `AGENTS.md`)
- **Yêu cầu tính năng (`docs/feature-request.md`)**: Đáp ứng được luồng chính — nhập `8` lọc đúng phòng `>= 8` người (`Phòng Trúc` 10, `Phòng Mai` 20), để trống hoặc chỉ khoảng trắng hiện tất cả 3 phòng, nhập số âm (`-1`, `-8`), `0`, chữ (`abc`, `8abc`) đều báo lỗi tiếng Việt rõ ràng và ẩn danh sách phòng thay vì gây màn hình trắng.
- **Tuân thủ `AGENTS.md`**: Tuân thủ đầy đủ cả 10 quy định (điều hướng 3 màn hình, màu chủ đạo `#b3121b`, ngày hiển thị `DD/MM/YYYY` trong khi API giữ `YYYY-MM-DD`, danh sách dạng thẻ không dùng `<table>`, màn `Phòng họp` vẫn giữ đủ bộ lọc ngày, sức chứa, khung giờ đã đặt / `Còn trống cả ngày`, nút `Đặt phòng này`, không thêm CRUD phòng hay dữ liệu giả).
- **Không có phát hiện mức độ Cao** gây crash hay màn hình trắng; dưới đây là **7 phát hiện** (4 Trung bình, 3 Thấp) về logic biên, xử lý lỗi/trạng thái hiển thị, UX/a11y và kiểm thử.

---

## Danh sách phát hiện

### Phát hiện 1
1. **Tiêu đề**: Số nguyên dương rất lớn vượt `Number.MAX_SAFE_INTEGER` bị báo lỗi sai bản chất
2. **Mức độ**: Trung bình
3. **File và dòng liên quan**:
   - `server/index.js` (dòng 88–96)
   - `src/RoomsView.jsx` (dòng 7–14)
4. **Mô tả chi tiết vấn đề & cách tái hiện**:
   - Cả backend và frontend đều kiểm tra `!/^\d+$/.test(trimmed)` rồi `Number.isSafeInteger(parsed)`. Khi người dùng nhập một số nguyên dương rất lớn (> `9007199254740991`, ví dụ `9007199254740992` hoặc `99999999999999999999`), hàm vẫn trả về lỗi `"Số người dự họp phải là số nguyên dương"` (frontend thêm `(ví dụ: 8)`).
   - Điều này gây mâu thuẫn vì giá trị nhập vào thực sự là số nguyên dương toàn chữ số; trong khi nhập `9007199254740991` (16 chữ số) lại trả về `200 []` và hiển thị `"Không có phòng họp nào chứa được từ 9007199254740991 người."`, chỉ cần tăng thêm 1 đơn vị là đột ngột chuyển thành lỗi sai định dạng.
   - **Đã thử thực tế**: Gọi trực tiếp server qua `tests/server-helper.js`:
     - `GET /api/rooms?date=2027-03-15&minCapacity=9007199254740991` → `200` (`rooms=0`).
     - `GET /api/rooms?date=2027-03-15&minCapacity=9007199254740992` → `400 {"error":"Số người dự họp phải là số nguyên dương"}`.
     - `GET /api/rooms?date=2027-03-15&minCapacity=99999999999999999999` → `400 {"error":"Số người dự họp phải là số nguyên dương"}`.
5. **Gợi ý cách sửa**:
   - Phân tách trường hợp vượt giới hạn với thông báo chính xác hơn (ví dụ `"Số người dự họp quá lớn"`), hoặc đặt giới hạn tối đa hợp lý/coi mọi chuỗi toàn chữ số hợp lệ `>= 1` vượt `MAX_SAFE_INTEGER` là không có phòng phù hợp (`200 []`) mà không làm mất độ chính xác của chuỗi hiển thị.

---

### Phát hiện 2
1. **Tiêu đề**: Đặt `<button>` xóa lọc bên trong `<label>` cùng với `<input>` (HTML không hợp lệ) và mất focus bàn phím khi xóa lọc
2. **Mức độ**: Trung bình
3. **File và dòng liên quan**:
   - `src/RoomsView.jsx` (dòng 81–106)
4. **Mô tả chi tiết vấn đề & cách tái hiện**:
   - Thẻ `<label className="capacity-filter ...">` đang bọc đồng thời 2 phần tử labelable là `<input>` (dòng 83) và `<button className="capacity-filter-clear">` (dòng 95). Theo HTML Living Standard, một `<label>` chỉ được chứa tối đa **một** phần tử labelable.
   - Ngoài ra, `<input>` gắn `aria-label="Số người dự họp"` bị trùng lặp với nhãn hiển thị `<span className="capacity-filter-label">Số người dự họp:</span>` trong `<label>`.
   - Khi người dùng điều hướng bằng bàn phím tới nút `×` và nhấn Enter/Space (hoặc click `×`), `setMinCapacity('')` làm nút `<button>` unmount ngay lập tức, khiến focus rơi về `document.body` thay vì quay về ô nhập.
   - **Cách tái hiện**: Nhập `8` vào ô `Số người dự họp`, nhấn `Tab` sang nút `×`, nhấn `Enter` → nút `×` biến mất và focus không còn nằm trong ô nhập.
5. **Gợi ý cách sửa**:
   - Đổi container `.capacity-filter` từ `<label>` thành `<div>`, dùng `<label htmlFor="capacity-filter-input" className="capacity-filter-label">` liên kết rõ với `<input id="capacity-filter-input" ...>` (bỏ `aria-label` thừa).
   - Dùng `useRef` cho `<input>` và gọi `inputRef.current?.focus()` sau khi `setMinCapacity('')` trong handler của nút `×`.

---

### Phát hiện 3
1. **Tiêu đề**: Lỗi mạng/API hiển thị chuỗi tiếng Anh thô từ trình duyệt, có nguy cơ lọt dữ liệu cũ nếu `err.message` rỗng và thiếu nút thử lại
2. **Mức độ**: Trung bình
3. **File và dòng liên quan**:
   - `src/RoomsView.jsx` (dòng 42–61, 109–113)
4. **Mô tả chi tiết vấn đề & cách tái hiện**:
   - Khi mất mạng hoặc server ngừng chạy, `fetch()` reject với `TypeError` có `err.message` là tiếng Anh thô (`"Failed to fetch"`, `"Load failed"`, `"NetworkError when attempting to fetch resource."`). Dòng 57 (`setError(err.message)`) hiển thị nguyên thông báo tiếng Anh này trong giao diện tiếng Việt.
   - Nếu `err?.message` là chuỗi rỗng, `activeError` thành `''`, khi `loading` về `false` ở `.finally()`, nhánh `{!activeError && ...}` sẽ hiển thị lại mảng `rooms` cũ (dữ liệu sai lệch) hoặc `"Hiện chưa có phòng họp nào."`.
   - Khi lỗi mạng xảy ra (đặc biệt lúc mới vào màn `Phòng họp`), không có nút `"Thử lại"`; người dùng phải đổi ngày hoặc nhập rồi xóa bộ lọc mới kích hoạt lại `useEffect`.
   - Ngoài ra, `<p id="capacity-filter-error">` (dòng 110) dùng chung ID của lỗi bộ lọc cho cả lỗi tải API chung.
   - **Cách tái hiện**: Mở màn `Phòng họp`, tắt backend (`server/index.js`), rồi nhập `8` (hoặc đổi ngày) → màn hình hiện `Failed to fetch` bằng tiếng Anh và không có nút thử lại.
5. **Gợi ý cách sửa**:
   - Trong `.catch`, phân biệt lỗi nghiệp vụ đã ném từ response với lỗi mạng của `fetch`, luôn fallback về thông báo tiếng Việt thân thiện (ví dụ `'Không thể kết nối đến máy chủ. Vui lòng thử lại.'`) để đảm bảo `error` không bao giờ rỗng hoặc hiện tiếng Anh thô.
   - Thêm nút `"Thử lại"` khi `error` (lỗi API/mạng) xuất hiện, dùng thêm một state `reloadKey` trong dependencies của `useEffect`.

---

### Phát hiện 4
1. **Tiêu đề**: Lóe dữ liệu cũ (1 frame) khi chuyển từ trạng thái lỗi/bộ lọc cũ sang giá trị hợp lệ mới; thiếu `AbortController` và debounce khi gõ
2. **Mức độ**: Trung bình
3. **File và dòng liên quan**:
   - `src/RoomsView.jsx` (dòng 27–67, 115–124)
4. **Mô tả chi tiết vấn đề & cách tái hiện**:
   - **Lóe dữ liệu cũ (stale flash)**: Khi nhập giá trị sai (ví dụ `-5`), `useEffect` gọi `setLoading(false)` nhưng vẫn giữ nguyên state `rooms` của lần tải trước. Nếu người dùng đổi ngày (khi ô lọc đang lỗi) rồi xóa `-5` hoặc sửa thành `25`, ở lần render ngay sau `setMinCapacity(...)` (trước khi `useEffect` kịp chạy `setLoading(true)`): `capacityValidation.valid === true`, `activeError === ''`, `loading === false` → giao diện kịp render danh sách `rooms` cũ (sai ngày/sai sức chứa) trong 1 khung hình trước khi chuyển sang `"Đang tải danh sách phòng..."`. Tương tự khi đổi trực tiếp từ `8` sang `20`.
   - **Thiếu `AbortController` & giật layout khi gõ nhanh**: Cờ `cancelled` (dòng 34) đã chặn được race condition ghi đè state từ response đến muộn, nhưng request HTTP cũ không bị hủy thực sự (`AbortController`), và mỗi phím số hợp lệ gõ liên tiếp (ví dụ gõ `1` → `12` → `120`) đều bắn ngay 1 request + gỡ toàn bộ `.card-grid` để hiện chữ `"Đang tải danh sách phòng..."` gây nhấp nháy giao diện.
5. **Gợi ý cách sửa**:
   - Lưu kèm `loadedKey` (ví dụ `${date}|${capacityValidation.value}`) cùng với `rooms`, coi là đang tải nếu `loading || loadedKey !== currentKey` để tuyệt đối không bao giờ render `rooms` không khớp bộ lọc hiện tại.
   - Sử dụng `AbortController` trong `useEffect` để hủy request cũ khi unmount/thay đổi bộ lọc, và cân nhắc debounce ngắn (~200–300ms) cho `minCapacity`.

---

### Phát hiện 5
1. **Tiêu đề**: Backend bỏ qua các tham số `minCapacity` trùng lặp; khi `date` bị rỗng sẽ trả phòng không có `bookedSlots`
2. **Mức độ**: Thấp
3. **File và dòng liên quan**:
   - `server/index.js` (dòng 81–96, 101–106)
4. **Mô tả chi tiết vấn đề & cách tái hiện**:
   - `url.searchParams.get('minCapacity')` chỉ lấy tham số đầu tiên và âm thầm bỏ qua các tham số `minCapacity` trùng tên phía sau.
   - **Đã thử thực tế**:
     - `GET /api/rooms?date=2027-03-15&minCapacity=8&minCapacity=abc` → `200` (`rooms=2`, bỏ qua `abc`).
     - `GET /api/rooms?date=2027-03-15&minCapacity=&minCapacity=8` → `200` (`rooms=3`, bỏ qua `8`).
   - Ngoài ra (tương tác với `DateField` có sẵn): nếu người dùng xóa trống trường ngày, request gửi `GET /api/rooms?date=&minCapacity=8` → backend trả về `200` nhưng không kèm `bookedSlots` (`hasBookedSlots=false`), khiến `RoomsView` (`room.bookedSlots || []`) hiển thị tất cả phòng là `"Còn trống cả ngày"` dù không chọn ngày nào.
5. **Gợi ý cách sửa**:
   - Kiểm tra `const values = url.searchParams.getAll('minCapacity')`; nếu `values.length > 1` thì trả `400` (`{error: 'Tham số số người dự họp không hợp lệ'}`).
   - Ở frontend (`RoomsView`/`DateField`), bỏ qua cập nhật nếu `nextDate` rỗng (hoặc validate `date` theo chuẩn `YYYY-MM-DD`).

---

### Phát hiện 6
1. **Tiêu đề**: Mất dấu hiệu focus ở trạng thái lỗi và bố cục mobile (`<= 600px`) của thanh lọc chưa nhất quán
2. **Mức độ**: Thấp
3. **File và dòng liên quan**:
   - `src/styles.css` (dòng 113–163, 479–490)
4. **Mô tả chi tiết vấn đề & cách tái hiện**:
   - `.capacity-filter-input` đặt `outline: none` (dòng 144) và chỉ dựa vào `.capacity-filter:focus-within { border-color: var(--primary); }`. Khi ô đang lỗi (`.capacity-filter.invalid`), viền vốn đã là `var(--primary)` nên người dùng dùng bàn phím không thể phân biệt ô đang focus hay không.
   - Ở `@media (max-width: 600px)` (dòng 479–490): `.filter-bar` đặt `align-items: stretch` nhưng vẫn giữ `flex-direction: row` (mặc định), `.capacity-filter` vẫn là `inline-flex` không có `width: 100%` nên `justify-content: space-between` ít tác dụng; nếu có đủ chiều rộng thì 3 phần tử con (`span`, `input`, `button`) với `justify-content: space-between` sẽ đẩy `<input>` tách khỏi nút `×`. Đồng thời `.capacity-filter` bị nhảy chiều rộng khi nút `×` xuất hiện/ẩn đi và nút `×` có vùng chạm nhỏ (`padding: 0 2px`).
5. **Gợi ý cách sửa**:
   - Thêm focus ring rõ ràng (`box-shadow: 0 0 0 3px rgba(179, 18, 27, 0.16)`) cho `.capacity-filter:focus-within`.
   - Trong `@media (max-width: 600px)`, đặt `.filter-bar { flex-direction: column; align-items: stretch; }`, `.capacity-filter { width: 100%; }`, `.capacity-filter-input { flex: 1; min-width: 0; }`, và tăng vùng chạm tối thiểu cho `.capacity-filter-clear` (ví dụ `min-width: 24px; min-height: 24px`).

---

### Phát hiện 7
1. **Tiêu đề**: Logic validate bị nhân đôi giữa backend/frontend và bộ test còn thiếu các ca biên số lớn, khoảng trắng quanh số và kiểm thử logic frontend
2. **Mức độ**: Thấp
3. **File và dòng liên quan**:
   - `tests/rooms-filter.api.test.js` (dòng 1–89)
   - `src/RoomsView.jsx` (dòng 4–15)
   - `server/index.js` (dòng 85–96)
4. **Mô tả chi tiết vấn đề & cách tái hiện**:
   - Logic kiểm tra `minCapacity` bị viết lặp lại ở cả `server/index.js` và `src/RoomsView.jsx` (dễ lệch nhau khi chỉnh sửa về sau).
   - `tests/rooms-filter.api.test.js` chưa kiểm thử các ca: số rất lớn (`9007199254740991`, `9007199254740992`, `99999999999999999999`), khoảng trắng bao quanh số (`%208%20`), số có số 0 ở đầu (`08`, `000`), `-0`, `8,5`, `NaN`, `Infinity`, ký tự số full-width (`８`), tham số trùng lặp (`minCapacity=8&minCapacity=abc`), và chưa có unit test cho `validateMinCapacity` phía frontend.
5. **Gợi ý cách sửa**:
   - Tách hàm validate `minCapacity` thành helper dùng chung (ví dụ `src/capacity.js`, tương tự cách dự án đã tách `src/date.js`) và bổ sung unit test + các ca biên nói trên vào test suite.

---

## Các đường sai đã tự kiểm chứng thực tế
1. **Chạy toàn bộ bộ test tự động hiện có (`npm test`)**: `31/31` test đạt (`rooms-filter.api.test.js`, `booking.api.test.js`, `safety.api.test.js`, `date.test.js`).
2. **Gửi trực tiếp 33 request kiểm thử thực tế tới server thật** (chạy bằng `tests/server-helper.js` với CSDL tạm trong `os.tmpdir()`, không sửa bất kỳ file nào trong dự án) gồm các đường sai và ca biên:
   - Bỏ trống / khoảng trắng: không truyền `minCapacity`, `minCapacity=`, `minCapacity=%20%20%09` → `200` (3 phòng).
   - Khoảng trắng quanh số & số 0 đầu: `%208%20`, `08` → `200` (2 phòng); `000` → `400`.
   - Số `0` và số âm: `0`, `-0`, `-1`, `-999999` → `400` kèm thông báo lỗi tiếng Việt.
   - Chữ, ký tự đặc biệt, số thập phân, khoa học, số full-width: `abc`, `8abc`, `8.5`, `8,5`, `1e2`, `NaN`, `Infinity`, `8%200`, `%EF%BC%98` (`８`) → `400` kèm thông báo lỗi tiếng Việt.
   - Biên sức chứa: `1` (3 phòng), `6` (3 phòng), `8` (2 phòng), `10` (2 phòng), `20` (1 phòng), `21` (0 phòng).
   - Số rất lớn: `9007199254740991` → `200` (0 phòng); `9007199254740992` và `99999999999999999999` → `400` (`"Số người dự họp phải là số nguyên dương"`).
   - Tham số trùng lặp & ngày bất thường: `minCapacity=8&minCapacity=abc` → `200` (2 phòng); `minCapacity=&minCapacity=8` → `200` (3 phòng); `date=&minCapacity=8` → `200` (2 phòng, `hasBookedSlots=false`); `date=invalid-date&minCapacity=8` → `200` (2 phòng, `bookedSlots=[]`).
   - Sau toàn bộ loạt request lỗi, kiểm tra `GET /api/health` → `200 {"ok":true}` (server không bị crash).
3. **Chưa tự chạy trình duyệt E2E (Playwright/browser thật)** cho các kịch bản UI (như tắt mạng khi đang mở trình duyệt, tương tác bàn phím/mobile viewport); các nhận xét về frontend/CSS/a11y/race condition được phân tích trực tiếp từ mã nguồn (`src/RoomsView.jsx`, `src/styles.css`, `src/DateField.jsx`, `src/App.jsx`).
4. **Kiểm tra trạng thái repo**: `git status --short` trống hoàn toàn — không có bất kỳ file nào bị tạo, sửa hoặc xóa.
