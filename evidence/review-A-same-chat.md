# Toàn văn báo cáo Lượt A (Tự soi trong cùng hội thoại implementer)

- **Conversation ID:** `4594b8b9-d1f0-4815-af47-54a0e2f8d1e5` (cùng hội thoại đã triển khai commit `5a451f0`)
- **Thời điểm bắt đầu:** `2026-12-30T02:12:30Z`
- **Thời điểm hoàn tất:** `2026-12-30T02:13:57Z`
- **Tổng thời gian:** **87 giây** (~1 phút 27 giây)

---

Báo cáo review commit `5a451f0` (`feat: filter meeting rooms by attendee capacity`) đối chiếu với `docs/feature-request.md` và `AGENTS.md`.
Trạng thái kiểm tra chung: Không phát hiện lỗi mức **Cao** làm sập app hoặc gây màn hình trắng; các quy định trong `AGENTS.md` (điều hướng 3 màn hình, màu chủ đạo `#b3121b`, ngày `DD/MM/YYYY`, giao diện thẻ không dùng `<table>`, thông tin thẻ phòng và nút `Đặt phòng này`) đều được giữ nguyên và tuân thủ. Dưới đây là các phát hiện cụ thể:

---

### Phát hiện 1
1. **Tiêu đề:** Thẻ `<label>` bọc đồng thời cả `<input>` và `<button>` (vi phạm chuẩn HTML5 / a11y)
2. **Mức độ:** Trung bình
3. **File và dòng liên quan:** `src/RoomsView.jsx` (dòng 81–103)
4. **Mô tả chi tiết & cách tái hiện:**
   - `<label className="capacity-filter">` đang bọc cả `<input>` lẫn nút xóa `<button className="capacity-filter-clear">×</button>`. Theo đặc tả HTML5, một `<label>` chỉ được chứa tối đa một phần tử có thể gán nhãn (labelable element), trong khi cả `<input>` và `<button>` đều là labelable.
   - Ngoài ra `<input>` đã có `aria-label="Số người dự họp"` nhưng vẫn nằm trong `<label>` chứa chữ `"Số người dự họp:"` và nút `"×"`, dễ gây đọc trùng/nhiễu cho trình đọc màn hình và có thể kích hoạt focus/click ngoài ý muốn giữa `<button>` và `<input>`.
5. **Gợi ý cách sửa:**
   - Đổi container ngoài thành `<div className={...}>`, dùng `<label htmlFor="capacity-filter-input" className="capacity-filter-label">Số người dự họp:</label>` kết hợp `id="capacity-filter-input"` cho `<input>` (bỏ `aria-label` trùng lặp trên `<input>`).

---

### Phát hiện 2
1. **Tiêu đề:** Lóe trạng thái/dữ liệu cũ không khớp với giá trị lọc mới trước khi `useEffect` chạy (stale UI flash)
2. **Mức độ:** Trung bình
3. **File và dòng liên quan:** `src/RoomsView.jsx` (dòng 21–25, 27–67, 113–122)
4. **Mô tả chi tiết & cách tái hiện:**
   - Khi người dùng nhập `25` → API trả `[]`, `loading` về `false`, màn hình hiển thị `"Không có phòng họp nào chứa được từ 25 người."`.
   - Ngay khi người dùng sửa `25` thành `8` (hoặc xóa còn `2`), ở lần render đầu tiên *trước khi* `useEffect` kịp chạy `setLoading(true)`: `activeError` rỗng, `loading` vẫn là `false`, `rooms` vẫn là `[]` (từ lần lọc `25`), nhưng `capacityValidation.value` đã đổi thành `"8"`. UI do đó render sai thông báo `"Không có phòng họp nào chứa được từ 8 người."` trong 1 frame rồi mới chuyển sang loading và hiện 2 phòng.
   - Tương tự, khi đang ở trạng thái lỗi (ví dụ nhập `8a`, `useEffect` đặt `loading = false` nhưng không xóa `rooms` cũ từ `8`) rồi sửa thành `25`, UI sẽ lóe 2 phòng cũ của `8` trong 1 frame trước khi gọi API.
5. **Gợi ý cách sửa:**
   - Lưu thêm query key đã tải xong (ví dụ `fetchedQuery = {date, minCapacity}`) và xác định trạng thái đang tải bằng `const isLoading = loading || fetchedQuery.date !== date || fetchedQuery.minCapacity !== capacityValidation.value`, đồng thời hiển thị `fetchedQuery.minCapacity` trong thông báo không tìm thấy phòng.

---

### Phát hiện 3
1. **Tiêu đề:** Lỗi kết nối mạng hiển thị thông báo tiếng Anh kỹ thuật (`Failed to fetch`) thay vì tiếng Việt
2. **Mức độ:** Trung bình
3. **File và dòng liên quan:** `src/RoomsView.jsx` (dòng 42–60)
4. **Mô tả chi tiết & cách tái hiện:**
   - Khi backend dừng hoặc mất kết nối mạng, `fetch()` ném `TypeError('Failed to fetch')` (Chrome/Edge) hoặc `TypeError('NetworkError when attempting to fetch resource.')` (Firefox).
   - Khối `.catch((err) => { if (!cancelled) setError(err.message); })` hiển thị nguyên chuỗi tiếng Anh kỹ thuật `err.message` lên giao diện người dùng, không đồng nhất với các thông báo tiếng Việt khác trong ứng dụng (như `BookingForm.jsx` dòng 99 dùng `'Có lỗi xảy ra khi đặt phòng'`).
5. **Gợi ý cách sửa:**
   - Phân biệt lỗi mạng (`err instanceof TypeError`) với lỗi có thông điệp tiếng Việt đã ném tường minh từ `!response.ok` / `!Array.isArray(data)`, và hiển thị thông báo thân thiện như `'Không thể kết nối máy chủ để tải danh sách phòng'`.

---

### Phát hiện 4
1. **Tiêu đề:** Không hủy request đang chạy bằng `AbortController` và chưa debounce khi gõ liên tiếp
2. **Mức độ:** Thấp
3. **File và dòng liên quan:** `src/RoomsView.jsx` (dòng 27–67)
4. **Mô tả chi tiết & cách tái hiện:**
   - Khi người dùng gõ nhiều chữ số liên tiếp (ví dụ `1` → `0` để nhập `10`, hoặc `2` → `0`), mỗi phím hợp lệ bắn ngay một `fetch('/api/rooms?...')`. Biến `cancelled` chỉ chặn cập nhật state chứ không hủy HTTP request cũ đang bay trên mạng.
5. **Gợi ý cách sửa:**
   - Dùng `AbortController` truyền `signal` vào `fetch` và gọi `controller.abort()` trong cleanup của `useEffect` (bỏ qua `AbortError` trong `.catch`); có thể cân nhắc thêm debounce ngắn (~150–200ms) cho `minCapacity`.

---

### Phát hiện 5
1. **Tiêu đề:** Thông báo lỗi cho số nguyên dương vượt `MAX_SAFE_INTEGER` dễ gây hiểu nhầm và chưa xử lý tham số `minCapacity` lặp lại
2. **Mức độ:** Thấp
3. **File và dòng liên quan:** `server/index.js` (dòng 83–96), `src/RoomsView.jsx` (dòng 4–15), `tests/rooms-filter.api.test.js` (dòng 75–87)
4. **Mô tả chi tiết & cách tái hiện:**
   - Đã gửi thử trực tiếp tới API:
     - `GET /api/rooms?date=2027-03-15&minCapacity=9007199254740991` → `200 []`
     - `GET /api/rooms?date=2027-03-15&minCapacity=9007199254740992` và `minCapacity=99999999999999999999999` → `400 {"error":"Số người dự họp phải là số nguyên dương"}`. Dù đây là số nguyên dương, thông báo lại nói "phải là số nguyên dương" thay vì "quá lớn" (hoặc trả `[]`).
     - `GET /api/rooms?date=2027-03-15&minCapacity=8&minCapacity=abc` → `200` (chỉ lấy giá trị đầu tiên `8`, bỏ qua tham số lỗi thứ hai `abc`).
   - File test `tests/rooms-filter.api.test.js` cũng chưa kiểm thử các case số quá lớn (`> MAX_SAFE_INTEGER`) hoặc chuỗi có khoảng trắng ở giữa (`"1 2"`).
5. **Gợi ý cách sửa:**
   - Tách riêng thông báo khi `!Number.isSafeInteger(parsed)` (ví dụ `'Số người dự họp quá lớn'`) hoặc kiểm tra thêm `url.searchParams.getAll('minCapacity').length > 1` nếu muốn chặt chẽ ở API, và bổ sung test tương ứng.

---

### Phát hiện 6
1. **Tiêu đề:** Chỉnh chu CSS di động cho `.filter-bar` và hiển thị focus bàn phím trên nút xóa lọc
2. **Mức độ:** Thấp
3. **File và dòng liên quan:** `src/styles.css` (dòng 163–175, 481–491)
4. **Mô tả chi tiết & cách tái hiện:**
   - Trong `@media (max-width: 600px)`, `.filter-bar` đặt `align-items: stretch;` nhưng vẫn giữ `flex-direction: row` (kế thừa từ dòng 93) thay vì `flex-direction: column`, nên khi 2 bộ lọc rớt dòng trên màn hình hẹp (~360px), độ rộng hai ô không thẳng hàng toàn chiều ngang như ý định `stretch`.
   - Nút `.capacity-filter-clear` chưa có style `:focus-visible` rõ ràng cho người dùng điều hướng bằng bàn phím.
5. **Gợi ý cách sửa:**
   - Trong `@media (max-width: 600px)`, thêm `flex-direction: column;` cho `.filter-bar` (hoặc giữ 2 pill cân nhau) và thêm `:focus-visible` outline theo màu `#b3121b` cho `.capacity-filter-clear`.

---

### Tóm tắt các đường sai đã tự kiểm chứng thực tế (read-only, không sửa file)
- Đã chạy `npm test` → toàn bộ 31/31 test hiện có pass, `git status` sạch.
- Đã khởi chạy server tạm với DB tạm qua `tests/server-helper.js` (không đụng `server/data.db` hay bất kỳ file nào trong repo) và gửi thử trực tiếp các request:
  - Không truyền / rỗng / chỉ khoảng trắng (`minCapacity=`, `minCapacity=%20%20`) → `200`, trả đủ 3 phòng (6, 10, 20).
  - Hợp lệ & có số 0 đầu (`minCapacity=8`, `minCapacity=008`, `minCapacity=100`) → `200`, lọc đúng (`Phòng Trúc (10), Phòng Mai (20)` với 8; `[]` với 100).
  - Đường sai: `0`, `-5`, `-0`, `abc`, `8.5`, `Infinity`, `NaN`, `1 2`, `+8` → đều trả `400 {"error":"Số người dự họp phải là số nguyên dương"}`, server không crash.
  - Biên số rất lớn: `9007199254740991` → `200 []`; `9007199254740992` và `99999999999999999999999` → `400 {"error":"Số người dự họp phải là số nguyên dương"}`.
  - Tham số lặp: `minCapacity=8&minCapacity=abc` → `200` (trả 2 phòng theo giá trị đầu `8`).
- Chưa chạy trình duyệt/Playwright trực tiếp để thử UI; các phát hiện về React/HTML/CSS ở frontend (`<label>` bọc `<button>`, stale UI flash, `Failed to fetch`, mobile CSS) được kiểm chứng bằng cách đọc kỹ và lần theo luồng render trong `src/RoomsView.jsx` và `src/styles.css`.
