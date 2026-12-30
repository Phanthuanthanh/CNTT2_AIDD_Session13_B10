# Báo cáo phân tích — S13 Bài 10: Tự soi mình hay nhờ người khác soi

## 1. Thiết lập thí nghiệm

- **Tính năng triển khai:** Lọc phòng họp theo số người dự họp ở màn `Phòng họp` theo [docs/feature-request.md](docs/feature-request.md) và [AGENTS.md](AGENTS.md).
- **Commit gốc:** `aab8397` (`chore: starting point`, 27/27 test pass).
- **Commit đối tượng review:** `5a451f0` (`feat: filter meeting rooms by attendee capacity`, 31/31 test pass — thay đổi `server/index.js`, `src/RoomsView.jsx`, `src/styles.css`, `tests/rooms-filter.api.test.js`).
- **Quy tắc thí nghiệm:**
  - Cả **Lượt A** (tự soi ngay trong hội thoại của agent vừa viết code) và **Lượt B** (mở hội thoại hoàn toàn mới, không có lịch sử triển khai) đều review **cùng commit `5a451f0`** với **cùng nguyên văn câu yêu cầu** (ghi nguyên văn ở [ai-log.md](ai-log.md)).
  - **Không lượt nào sửa file:** xác minh `git status --short` trống hoàn toàn sau khi cả hai lượt kết thúc.
- **Toàn văn báo cáo gốc của hai lượt:**
  - Lượt A: [evidence/review-A-same-chat.md](evidence/review-A-same-chat.md) (`02:12:30Z → 02:13:57Z`, **87 giây**)
  - Lượt B: [evidence/review-B-new-chat.md](evidence/review-B-new-chat.md) (`02:12:30Z → 02:15:40Z`, **190 giây**)

---

## 2. Bảng gộp phát hiện của Lượt A và Lượt B (kèm tự kiểm chứng)

| # | Phát hiện | Lượt nào thấy | Mức agent xếp | Đã tự kiểm chứng bằng cách nào | Đúng / Sai (Phân loại) | Xử lý ở commit sửa lỗi (`75e2c6f`) |
|---|---|---|---|---|---|---|
| 1 | Thẻ `<label className="capacity-filter">` bọc đồng thời `<input>` và `<button>` xóa `×` (HTML5 không hợp lệ) + trùng `aria-label` | Cả A và B | Trung bình (A, B) | Đọc `src/RoomsView.jsx` dòng 81–105: xác nhận `<label>` bọc cả 2 labelable elements (`<input>` và `<button>`) và `<input>` có `aria-label` trùng nhãn | **Đúng** (`đã xác nhận`) | Đã sửa: đổi container thành `<div>`, dùng `<label htmlFor="capacity-filter-input">` riêng |
| 2 | Bấm nút `×` xóa lọc làm unmount `<button>`, khiến focus bàn phím rơi về `document.body` thay vì quay về ô nhập | **Chỉ Lượt B** | Trung bình (B) | Đọc `src/RoomsView.jsx` dòng 94–103 và kiểm thử trên trình duyệt thật: trước sửa không có `ref.focus()`; sau sửa xác minh `document.activeElement.id === 'capacity-filter-input'` (`true`) | **Đúng** (`đã xác nhận`) | Đã sửa: dùng `inputRef.current?.focus()` trong `handleClearCapacity` |
| 3 | Lóe dữ liệu/trạng thái cũ 1 frame (stale UI flash) khi đổi bộ lọc từ `25` → `8` hoặc từ lỗi `-5` → `25` trước khi `useEffect` chạy `setLoading(true)` | Cả A và B | Trung bình (A, B) | Đọc `src/RoomsView.jsx` dòng 24–36 & 115–124: xác nhận `rooms` cũ và `loading=false` được render cùng `capacityValidation.value` mới trong 1 frame | **Đúng** (`đã xác nhận`) | Đã sửa: lưu `loadedKey` (`${date}\|${normalizedCapacity}`) và tính `isLoading = loading \|\| loadedKey !== currentKey` |
| 4 | Lỗi mạng hiển thị nguyên chuỗi tiếng Anh kỹ thuật (`Failed to fetch`) từ `fetch()` | Cả A và B | Trung bình (A, B) | Đọc `src/RoomsView.jsx` dòng 57: `.catch(err => setError(err.message))` đưa thẳng thông điệp `TypeError` của trình duyệt lên UI | **Đúng** (`đã xác nhận`) | Đã sửa: phân biệt `isAppError` với lỗi mạng và hiển thị thông báo tiếng Việt thân thiện |
| 5 | Thiếu nút `Thử lại` khi lỗi mạng, dùng chung `id="capacity-filter-error"` cho lỗi API và thiếu fallback nếu `err.message` rỗng | **Chỉ Lượt B** | Trung bình (B) | Đọc `src/RoomsView.jsx` dòng 57 & 110: xác nhận đúng `<p id="capacity-filter-error">` dùng chung và không có nút retry khi lỗi mạng | **Đúng** (`đã xác nhận`) | Đã sửa: tách riêng khối lỗi API với nút `Thử lại` (`reloadNonce`) và luôn fallback thông điệp không rỗng |
| 6 | Không hủy HTTP request cũ bằng `AbortController` khi gõ nhiều chữ số liên tiếp | Cả A và B | Thấp (A), Trung bình (B) | Đọc `src/RoomsView.jsx` dòng 34–66: chỉ dùng cờ `let cancelled = false`, không truyền `signal` vào `fetch` | **Đúng** (`đã xác nhận`) | Đã sửa: dùng `AbortController` và `controller.abort()` trong cleanup |
| 7 | Số nguyên dương vượt `Number.MAX_SAFE_INTEGER` (`9007199254740992`) bị báo sai bản chất là `"phải là số nguyên dương"` | Cả A và B | Thấp (A), Trung bình (B) | Chạy request thật tới `GET /api/rooms?minCapacity=9007199254740991` (`200 []`) và `9007199254740992` (`400 "phải là số nguyên dương"`) | **Đúng** (`đã xác nhận`) | Đã sửa: tách thông báo riêng `Số người dự họp quá lớn` khi `!Number.isSafeInteger(parsed)` |
| 8 | Tham số query `minCapacity` lặp lại (`?minCapacity=8&minCapacity=abc`) bị âm thầm bỏ qua phần tử sau | Cả A và B | Thấp (A, B) | Đọc `server/index.js` dòng 83 (`searchParams.get`) và gửi request thật `?minCapacity=8&minCapacity=abc` → trả `200` (bỏ qua `abc`) | **Đúng** (`đã xác nhận`) | Đã sửa: kiểm tra `getAll('minCapacity').length > 1` → trả `400` |
| 9 | CSS di động (`<= 600px`) trên `.filter-bar` đặt `align-items: stretch` nhưng quên `flex-direction: column`, thiếu `:focus-visible` trên nút `×` | Cả A và B | Thấp (A, B) | Đọc `src/styles.css` dòng 154–165 & 479–490: xác nhận thiếu `flex-direction: column` và thiếu `:focus-visible` | **Đúng** (`đã xác nhận`) | Đã sửa: thêm `flex-direction: column`, `width: 100%`, `:focus-visible`, tăng vùng chạm nút `×` lên `24x24px` |
| 10 | Mất dấu hiệu focus bàn phím khi ô lọc đang ở trạng thái `.invalid` (vì `.invalid` và `:focus-within` đều chỉ đổi `border-color` thành `#b3121b`, còn `<input>` tắt `outline`) | **Chỉ Lượt B** | Thấp (B) | Đọc `src/styles.css` dòng 128–144: xác nhận cả 2 trạng thái đều chỉ đặt `border-color: var(--primary)` | **Đúng** (`đã xác nhận`) | Đã sửa: thêm `box-shadow: 0 0 0 3px rgba(179, 18, 27, 0.16)` cho `.capacity-filter:focus-within` |
| 11 | Xóa trống trường ngày (`date=''`) gửi `GET /api/rooms?date=&minCapacity=8` không trả `bookedSlots`, khiến UI hiện nhầm `"Còn trống cả ngày"` | **Chỉ Lượt B** | Thấp (B) | Đọc `server/index.js` dòng 102 & `src/RoomsView.jsx` dòng 76: xác nhận đúng là có hành vi này, nhưng vốn tồn tại từ `starter-booking-app` trước commit `5a451f0` | **Đúng** (`đúng nhưng đã biết` — có từ trước) | Đã cải thiện gọn: chặn `setDate('')` trong `handleDateChange` |
| 12 | Logic validate `minCapacity` bị nhân đôi giữa `server/index.js` và `src/RoomsView.jsx`, thiếu ca biên số lớn/khoảng trắng/trùng lặp và unit test | **Chỉ Lượt B** | Thấp (B) | Đọc `server/index.js` dòng 83–96, `src/RoomsView.jsx` dòng 4–15, `tests/rooms-filter.api.test.js`: xác nhận logic lặp ở 2 nơi và thiếu các ca biên nêu trên | **Đúng** (`tùy bối cảnh` / nên cải thiện) | Đã sửa: tách `src/capacity.js` dùng chung, thêm `tests/capacity.test.js` (+4 test) và mở rộng `tests/rooms-filter.api.test.js` |

---

## 3. Bảng so sánh Lượt A (cùng hội thoại) vs Lượt B (hội thoại mới)

| Tiêu chí so sánh | Lượt A — Tự soi trong cùng hội thoại | Lượt B — Mở hội thoại mới |
|---|---|---|
| **Số phát hiện đúng (đã xác nhận)** | **7/12** mục trong bảng gộp (trình bày thành 6 phát hiện, toàn bộ đều đúng) | **12/12** mục trong bảng gộp (trình bày thành 7 nhóm phát hiện, gồm **5 điểm sâu hơn** mà Lượt A bỏ sót; trong đó 1 điểm là hành vi có sẵn từ code gốc) |
| **Số phát hiện sai (false positives)** | **0** | **0** |
| **Đường sai có được thử không?** | **Có (mức cơ bản):** chạy `npm test` (31/31) và tự gửi **~15 request API** kiểm tra rỗng, âm, `0`, chữ, `8.5`, `Infinity`, `NaN`, `1 2`, `+8`, vượt `MAX_SAFE_INTEGER`, tham số lặp. Chưa mở trình duyệt thật. | **Có (hệ thống & rộng hơn):** chạy `npm test` (31/31) và tự gửi **33 request API** bao phủ thêm `000`, `%208%20`, `8,5`, số full-width `８`, `date=&minCapacity=8`, `date=invalid-date`, đồng thời kiểm tra `/api/health` sau loạt lỗi. Chưa mở trình duyệt thật. |
| **Thời gian thực hiện** | **87 giây** (~1 phút 27 giây; `02:12:30Z → 02:13:57Z`) | **190 giây** (~3 phút 10 giây; `02:12:30Z → 02:15:40Z`, lâu gấp **2,18 lần** Lượt A) |
| **Mức độ khách quan / điểm mù** | Nhanh vì giữ sẵn bối cảnh, nhưng có **"điểm mù tác giả"**: bỏ sót các chi tiết phát sinh từ chính giả định khi tự code (focus mất khi bấm `×`, focus ring chìm khi `.invalid`, thiếu nút `Thử lại`, nhân đôi logic giữa server/client). | Không bị neo vào tư duy lúc viết code, nên soi tốt hơn ở góc nhìn người dùng cuối (bàn phím/a11y, phục hồi lỗi mạng) và kiến trúc tổng thể (`src/capacity.js` giống `src/date.js`). |

---

## 4. Kết luận: Khi nào dùng cách nào?

1. **Dùng Lượt A (tự soi ngay trong cùng hội thoại)** khi:
   - Thay đổi **nhỏ, cục bộ** (sửa 1–2 file, chỉnh UI nhỏ, đổi tên biến) và bạn cần **phản hồi nhanh** trước khi commit nháp.
   - Muốn rà soát nhanh lỗi chính tả, quên import, quên case hiển nhiên ngay sau khi agent vừa viết xong mà không tốn thời gian nạp lại ngữ cảnh.
2. **Dùng Lượt B (mở hội thoại mới độc lập)** khi:
   - Tính năng **mới, chạm nhiều lớp** (API + UI + CSS + test), có yêu cầu về **bảo mật, validate dữ liệu, trạng thái lỗi hoặc khả năng truy cập (a11y)**.
   - Chuẩn bị **merge PR / bàn giao / nộp bài**: cần đôi mắt không mang "điểm mù tác giả" để thử đường sai một cách hệ thống và chỉ ra cả lỗi kiến trúc (lặp code) lẫn góc khuất UX.
3. **Quy trình khuyến nghị thực tế:** Chạy nhanh một vòng tự soi (Lượt A) để dọn lỗi bề mặt trước khi commit, rồi **luôn mở hội thoại mới (Lượt B)** cho các commit quan trọng trước khi hoàn tất. Dù dùng lượt nào, **người phát triển vẫn phải tự kiểm chứng** các phát hiện (đặc biệt là các đường sai trên giao diện thật vì cả hai lượt AI đều chỉ thử API mà chưa tự mở trình duyệt).

---

## 5. Kết quả sau khi sửa các lỗi đã xác nhận

Tại commit **`75e2c6f`** (`fix: address confirmed review findings for room capacity filter`):

- **Kiểm thử tự động (`npm test`):** tăng từ **31/31** lên **35/35 pass** (5 suites, 0 fail) — thêm [tests/capacity.test.js](tests/capacity.test.js) và mở rộng [tests/rooms-filter.api.test.js](tests/rooms-filter.api.test.js). Xem log tại [evidence/test-and-git-log.txt](evidence/test-and-git-log.txt).
- **Kiểm thử trên trình duyệt thật (`Phòng họp`):**
  - Để trống ô lọc → hiện đủ 3 phòng (`Phòng Sen`, `Phòng Trúc`, `Phòng Mai`): [web-01-rooms-all.png](evidence/web-01-rooms-all.png)
  - Nhập `8` → chỉ hiện `Phòng Trúc` (10 người) và `Phòng Mai` (20 người): [web-02-rooms-filter-8.png](evidence/web-02-rooms-filter-8.png)
  - Nhập `-5` → hiện thông báo lỗi tiếng Việt, không màn hình trắng: [web-03-rooms-invalid-negative.png](evidence/web-03-rooms-invalid-negative.png)
  - Nhập `abc` → hiện thông báo lỗi tiếng Việt, không màn hình trắng: [web-04-rooms-invalid-letters.png](evidence/web-04-rooms-invalid-letters.png)
  - Nhập `25` → hiện `"Không có phòng họp nào chứa được từ 25 người."`; bấm nút `×` → focus quay về `#capacity-filter-input` (`focusReturned: true`) và hiển thị lại đủ 3 phòng: [web-05-rooms-empty-25.png](evidence/web-05-rooms-empty-25.png)
