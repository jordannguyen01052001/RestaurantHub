# Terms of Service + Privacy Policy Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add public Terms of Service and Privacy Policy pages, in Vietnamese, describing what RestaurantHub actually does and what data it actually collects — linked from the Sign Up page.

**Architecture:** Two new static routes, `src/app/terms/page.tsx` and `src/app/privacy/page.tsx`, following the same simple server-component pattern as the existing public `src/app/page.tsx`/`login`/`signup` pages (no auth required to view). Content is templated from this codebase's actual data model (Firestore collections, Cloudinary/VietQR third-party services) — not generic boilerplate — but ships with clearly marked placeholders (`[TÊN CÔNG TY/CHỦ SỞ HỮU]`, `[EMAIL LIÊN HỆ]`, `[NGÀY HIỆU LỰC]`) for the operator to fill in per customer, and a visible disclaimer that this is a starting template, not a substitute for review by a licensed lawyer.

**Tech Stack:** Next.js (App Router), TypeScript, Tailwind CSS. No new dependencies, no Firestore access needed (pure static content).

## Global Constraints

- No test framework is configured in this repo — verification is `npx tsc --noEmit`, `npm run lint`, and reading the content. Do not introduce a test framework.
- **These pages are a starting template, not legal advice.** Both pages must carry a visible disclaimer to that effect, and use bracketed placeholders for anything requiring the business operator's real details (legal entity name, contact email, effective date) rather than inventing fake specifics.
- Content must accurately describe what this app actually does and actually collects — do not describe features that don't exist (e.g. do not claim automatic payment processing, since payment confirmation is manual; do not claim data is never shared with third parties, since Cloudinary and VietQR.io are used).
- New pages are in Vietnamese, matching this codebase's established pattern of new user-facing copy being Vietnamese (see prior Reports/Excel and VietQR plans).

---

### Task 1: Terms of Service page

**Files:**
- Create: `src/app/terms/page.tsx`

**Interfaces:**
- Produces: a page rendered at `/terms`, linked by Task 3.

- [ ] **Step 1: Write the page**

Create `src/app/terms/page.tsx`:

```tsx
export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background px-gutter-mobile md:px-gutter-desktop py-12">
      <div className="max-w-2xl mx-auto space-y-6 text-on-background">
        <a href="/" className="text-primary underline text-sm">← Về trang chủ</a>
        <h1 className="font-headline-lg text-headline-lg">Điều khoản dịch vụ</h1>

        <div className="bg-status-pending/10 border border-status-pending/30 rounded-lg p-4 text-sm">
          <strong>Lưu ý:</strong> Đây là bản mẫu điều khoản dịch vụ khởi điểm, chưa được luật
          sư xem xét. Trước khi sử dụng chính thức cho khách hàng trả phí, vui lòng điền đầy
          đủ các phần để trong ngoặc vuông và tham khảo ý kiến luật sư để đảm bảo phù hợp với
          quy định pháp luật hiện hành.
        </div>

        <p className="text-sm text-text-muted">Có hiệu lực từ: [NGÀY HIỆU LỰC]</p>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">1. Giới thiệu dịch vụ</h2>
          <p>
            RestaurantHub ("Dịch vụ") là phần mềm quản lý nhà hàng, cung cấp các chức năng:
            quản lý đơn hàng, quản lý thực đơn, quản lý bàn, xử lý thanh toán (quét mã QR
            chuyển khoản ngân hàng hoặc tiền mặt, xác nhận thủ công bởi nhân viên), báo cáo
            doanh thu, và quản lý nhân viên. Dịch vụ được cung cấp bởi [TÊN CÔNG TY/CHỦ SỞ
            HỮU] ("chúng tôi").
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">2. Tài khoản</h2>
          <p>
            Mỗi nhà hàng sử dụng Dịch vụ có dữ liệu được cách ly riêng biệt. Chủ nhà hàng
            (quản trị viên) chịu trách nhiệm về tính chính xác của thông tin đăng ký, và về
            việc quản lý tài khoản nhân viên (bao gồm cấp/thu hồi quyền truy cập) trong phạm
            vi nhà hàng của mình.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">3. Thanh toán qua Dịch vụ</h2>
          <p>
            Mã QR thanh toán được tạo dựa trên thông tin tài khoản ngân hàng do nhà hàng tự
            cấu hình. Dịch vụ không xử lý, không giữ, và không có quyền truy cập vào tiền
            chuyển khoản — việc chuyển khoản diễn ra trực tiếp giữa khách hàng và tài khoản
            ngân hàng của nhà hàng qua ứng dụng ngân hàng/ví điện tử của khách. Nhân viên nhà
            hàng xác nhận thanh toán thủ công sau khi nhận được tiền; Dịch vụ không tự động
            xác minh giao dịch đã hoàn tất.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">4. Trách nhiệm của người dùng</h2>
          <p>
            Người dùng cam kết sử dụng Dịch vụ đúng mục đích kinh doanh nhà hàng, không sử
            dụng để lưu trữ dữ liệu trái pháp luật, và tự chịu trách nhiệm về tính chính xác
            của thông tin tài khoản ngân hàng, thực đơn, giá cả nhập vào hệ thống.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">5. Giới hạn trách nhiệm</h2>
          <p>
            Dịch vụ được cung cấp "nguyên trạng". Trong phạm vi pháp luật cho phép, [TÊN CÔNG
            TY/CHỦ SỞ HỮU] không chịu trách nhiệm cho các thiệt hại gián tiếp phát sinh từ
            việc sử dụng hoặc không thể sử dụng Dịch vụ, bao gồm nhưng không giới hạn ở sai
            sót trong xác nhận thanh toán thủ công, gián đoạn dịch vụ, hoặc mất dữ liệu.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">6. Chấm dứt dịch vụ</h2>
          <p>
            [TÊN CÔNG TY/CHỦ SỞ HỮU] có quyền tạm ngừng hoặc chấm dứt quyền truy cập Dịch vụ
            của một nhà hàng nếu vi phạm điều khoản này. Nhà hàng có thể ngừng sử dụng Dịch vụ
            bất kỳ lúc nào; xem <a href="/privacy" className="text-primary underline">Chính
            sách bảo mật</a> về việc xử lý dữ liệu sau khi chấm dứt.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">7. Luật áp dụng</h2>
          <p>Điều khoản này được điều chỉnh theo pháp luật Việt Nam.</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">8. Liên hệ</h2>
          <p>Mọi thắc mắc về điều khoản dịch vụ, vui lòng liên hệ: [EMAIL LIÊN HỆ]</p>
        </section>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/terms/page.tsx
git commit -m "feat: add Terms of Service page"
```

---

### Task 2: Privacy Policy page

**Files:**
- Create: `src/app/privacy/page.tsx`

**Interfaces:**
- Produces: a page rendered at `/privacy`, linked by Task 1 and Task 3.

- [ ] **Step 1: Write the page**

Create `src/app/privacy/page.tsx`:

```tsx
export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background px-gutter-mobile md:px-gutter-desktop py-12">
      <div className="max-w-2xl mx-auto space-y-6 text-on-background">
        <a href="/" className="text-primary underline text-sm">← Về trang chủ</a>
        <h1 className="font-headline-lg text-headline-lg">Chính sách bảo mật</h1>

        <div className="bg-status-pending/10 border border-status-pending/30 rounded-lg p-4 text-sm">
          <strong>Lưu ý:</strong> Đây là bản mẫu chính sách bảo mật khởi điểm, chưa được luật
          sư xem xét. Trước khi sử dụng chính thức cho khách hàng trả phí, vui lòng điền đầy
          đủ các phần để trong ngoặc vuông và tham khảo ý kiến luật sư để đảm bảo phù hợp với
          quy định pháp luật hiện hành (bao gồm Nghị định về bảo vệ dữ liệu cá nhân, nếu áp
          dụng).
        </div>

        <p className="text-sm text-text-muted">Có hiệu lực từ: [NGÀY HIỆU LỰC]</p>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">1. Dữ liệu chúng tôi thu thập</h2>
          <p>Khi sử dụng RestaurantHub, chúng tôi lưu trữ:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>
              <strong>Thông tin tài khoản nhân viên:</strong> email, tên hiển thị, vai trò
              (admin/quản lý/nhân viên), thuộc về nhà hàng cụ thể của bạn.
            </li>
            <li>
              <strong>Dữ liệu vận hành nhà hàng:</strong> đơn hàng, thực đơn, bàn, giao dịch
              thanh toán, báo cáo doanh thu — do nhà hàng hoặc nhân viên nhập vào trong quá
              trình sử dụng.
            </li>
            <li>
              <strong>Thông tin tài khoản ngân hàng nhận tiền:</strong> tên ngân hàng, số tài
              khoản, tên chủ tài khoản — do quản trị viên nhà hàng tự nhập tại trang Cài đặt,
              dùng để tạo mã QR chuyển khoản hiển thị cho khách hàng khi thanh toán.
            </li>
          </ul>
          <p>
            Chúng tôi <strong>không</strong> thu thập thông tin cá nhân của thực khách (khách
            hàng của nhà hàng) ngoài dữ liệu đơn hàng ẩn danh (món ăn, số lượng, thời gian).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">2. Nơi lưu trữ dữ liệu</h2>
          <p>
            Dữ liệu được lưu trữ trên Firebase (Google Cloud Platform) và ứng dụng được vận
            hành trên Vercel. Dữ liệu của mỗi nhà hàng được cách ly về mặt logic với dữ liệu
            của các nhà hàng khác sử dụng cùng Dịch vụ.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">3. Chia sẻ với bên thứ ba</h2>
          <p>Dữ liệu có thể được xử lý bởi các bên thứ ba sau, chỉ trong phạm vi cần thiết để vận hành các tính năng tương ứng:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>
              <strong>VietQR.io:</strong> tạo ảnh mã QR chuyển khoản dựa trên tên ngân hàng,
              số tài khoản, tên chủ tài khoản, và số tiền của đơn hàng — không lưu trữ các
              thông tin này, chỉ dùng để tạo ảnh QR theo yêu cầu.
            </li>
            <li>
              <strong>Cloudinary</strong> (tùy chọn, nếu nhà hàng bật tính năng tải ảnh món
              ăn): lưu trữ ảnh món ăn do quản lý tải lên.
            </li>
          </ul>
          <p>Chúng tôi không bán dữ liệu cho bên thứ ba với mục đích quảng cáo.</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">4. Thời gian lưu trữ</h2>
          <p>
            Dữ liệu được lưu trữ trong suốt thời gian nhà hàng sử dụng Dịch vụ. Khi chấm dứt
            sử dụng, [TÊN CÔNG TY/CHỦ SỞ HỮU] sẽ [MÔ TẢ QUY TRÌNH XÓA/BÀN GIAO DỮ LIỆU — ví
            dụ: xóa dữ liệu trong vòng X ngày kể từ khi chấm dứt, hoặc xuất dữ liệu cho nhà
            hàng theo yêu cầu].
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">5. Quyền của bạn</h2>
          <p>
            Quản trị viên nhà hàng có thể yêu cầu xuất hoặc xóa dữ liệu của nhà hàng mình bất
            kỳ lúc nào bằng cách liên hệ [EMAIL LIÊN HỆ].
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">6. Liên hệ</h2>
          <p>Mọi thắc mắc về chính sách bảo mật, vui lòng liên hệ: [EMAIL LIÊN HỆ]</p>
        </section>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/privacy/page.tsx
git commit -m "feat: add Privacy Policy page"
```

---

### Task 3: Link both pages from Sign Up

**Files:**
- Modify: `src/components/auth/signup-form.tsx`

**Interfaces:**
- Consumes: `/terms` (Task 1), `/privacy` (Task 2).

- [ ] **Step 1: Add the links**

In `src/components/auth/signup-form.tsx`, find the closing `</form>` tag area — specifically
the paragraph right before it:

```tsx
      <p className="text-center text-body-md text-text-muted">
        Already have an account?{' '}
        <a href="/login" className="text-primary font-label-md text-label-md hover:underline">Log in</a>
      </p>
    </form>
```

Add a new paragraph immediately after it (still inside the `<form>`, right before its closing
tag):

```tsx
      <p className="text-center text-body-md text-text-muted">
        Already have an account?{' '}
        <a href="/login" className="text-primary font-label-md text-label-md hover:underline">Log in</a>
      </p>
      <p className="text-center text-xs text-text-muted">
        Bằng việc đăng ký, bạn đồng ý với{' '}
        <a href="/terms" className="text-primary underline">Điều khoản dịch vụ</a>{' '}
        và{' '}
        <a href="/privacy" className="text-primary underline">Chính sách bảo mật</a>.
      </p>
    </form>
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manually verify**

Run `npm run dev`, visit `/signup`. Confirm the new line renders below the "Already have an
account?" line, and that both `/terms` and `/privacy` links navigate to the new pages.

- [ ] **Step 4: Commit**

```bash
git add src/components/auth/signup-form.tsx
git commit -m "feat: link Terms of Service and Privacy Policy from Sign Up"
```

---

## Post-plan verification

- [ ] Run `npx tsc --noEmit` one final time across the whole repo — expect zero errors.
- [ ] Run `npm run lint` — expect zero new warnings/errors in files touched by this plan.
- [ ] Manually visit `/terms` and `/privacy` directly (no login required) and confirm both
  render correctly, the disclaimer banner is visible on both, and the placeholder bracketed
  text (`[TÊN CÔNG TY/CHỦ SỞ HỮU]`, `[EMAIL LIÊN HỆ]`, `[NGÀY HIỆU LỰC]`) is clearly visible
  so the business operator knows to fill it in before real customer use.
