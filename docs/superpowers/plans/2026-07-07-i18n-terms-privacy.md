# Language Toggle: Terms + Privacy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Translate the full legal text of the Terms of Service (`/terms`) and Privacy Policy (`/privacy`) pages into English, and wire the `<LanguageToggle />` already present on both pages (currently a dead decoration — clicking it does nothing since all text is hardcoded Vietnamese) to actually switch their content.

**Architecture:** Add `terms` and `privacy` namespaces to `src/lib/i18n/dictionaries.ts`, one key per paragraph/list item/heading (matching the established pattern from every prior plan — one central dictionary file, no separate content files). Convert both page components to Client Components using `useLanguage()`. Sixth and final plan implementing the language-toggle spec (Plans A-E are complete and merged).

**Tech Stack:** Next.js (App Router), TypeScript, React. No new dependencies.

## Global Constraints

- No test framework is configured in this repo — verification is `npx tsc --noEmit`, `npm run lint`, manual reasoning.
- Do NOT add `as const` to the `vi` object in `dictionaries.ts`.
- Both pages must add `'use client';` as their first line — they currently have no directive because they were server components rendering static Vietnamese text; `useLanguage()` requires client-side rendering.
- Bracketed placeholders meant to be filled in later (e.g. `[TÊN CÔNG TY/CHỦ SỞ HỮU]`, `[NGÀY HIỆU LỰC]`, `[EMAIL LIÊN HỆ]`) ARE translated into their English placeholder-label equivalents (e.g. `[COMPANY NAME/OWNER]`, `[EFFECTIVE DATE]`, `[CONTACT EMAIL]`) — unlike the Excel-export/CLI-command exclusions in earlier plans, these brackets are reader-facing prose in the legal document itself, not code or file identifiers.
- Where the original Vietnamese wraps part of a sentence in `<strong>` or a `<a>` link, split the translation into prefix/label/suffix keys (the same pattern used for the Settings page's embedded Team link in an earlier plan) so the JSX structure is preserved exactly.
- Add two new shared keys to the existing `common` namespace (both pages use these identically): `common.backToHome` (the "← Về trang chủ" link) and `common.noticeLabel` (the "Lưu ý:" bold prefix on the draft-disclaimer box) and `common.effectiveDateLabel` (the "Có hiệu lực từ: [NGÀY HIỆU LỰC]" line, identical wording on both pages).

---

### Task 1: Add `terms`/`privacy` namespaces + shared `common` keys, translate Terms page

**Files:**
- Modify: `src/lib/i18n/dictionaries.ts`
- Modify: `src/app/terms/page.tsx`

**Interfaces:**
- Produces: `dictionaries.vi.terms`/`.privacy` and matching `en` (privacy namespace populated fully here even though only consumed by Task 2, so Task 2 doesn't need to touch `dictionaries.ts` again — avoids two tasks racing on the same file). Also produces `common.backToHome`, `common.noticeLabel`, `common.effectiveDateLabel`.
- Consumes: `useLanguage()` from `src/lib/hooks/use-language.tsx` (existing).

- [ ] **Step 1: Add shared `common` keys**

In `src/lib/i18n/dictionaries.ts`, inside the existing `common` object in `vi`, add:

```ts
    backToHome: '← Về trang chủ',
    noticeLabel: 'Lưu ý:',
    effectiveDateLabel: 'Có hiệu lực từ: [NGÀY HIỆU LỰC]',
```

Inside the existing `common` object in `en`, add:

```ts
    backToHome: '← Back to home',
    noticeLabel: 'Note:',
    effectiveDateLabel: 'Effective date: [EFFECTIVE DATE]',
```

- [ ] **Step 2: Add the `terms` namespace**

Add to `vi` (as a new top-level namespace, alongside `reports`/`settings`/`payment`):

```ts
  terms: {
    title: 'Điều khoản dịch vụ',
    noticeBody: 'Đây là bản mẫu điều khoản dịch vụ khởi điểm, chưa được luật sư xem xét. Trước khi sử dụng chính thức cho khách hàng trả phí, vui lòng điền đầy đủ các phần để trong ngoặc vuông và tham khảo ý kiến luật sư để đảm bảo phù hợp với quy định pháp luật hiện hành.',
    section1Title: '1. Giới thiệu dịch vụ',
    section1Body: 'RestaurantHub (“Dịch vụ”) là phần mềm quản lý nhà hàng, cung cấp các chức năng: quản lý đơn hàng, quản lý thực đơn, quản lý bàn, xử lý thanh toán (quét mã QR chuyển khoản ngân hàng hoặc tiền mặt, xác nhận thủ công bởi nhân viên), báo cáo doanh thu, và quản lý nhân viên. Dịch vụ được cung cấp bởi [TÊN CÔNG TY/CHỦ SỞ HỮU] (“chúng tôi”).',
    section2Title: '2. Tài khoản',
    section2Body: 'Mỗi nhà hàng sử dụng Dịch vụ có dữ liệu được cách ly riêng biệt. Chủ nhà hàng (quản trị viên) chịu trách nhiệm về tính chính xác của thông tin đăng ký, và về việc quản lý tài khoản nhân viên (bao gồm cấp/thu hồi quyền truy cập) trong phạm vi nhà hàng của mình.',
    section3Title: '3. Thanh toán qua Dịch vụ',
    section3Body: 'Mã QR thanh toán được tạo dựa trên thông tin tài khoản ngân hàng do nhà hàng tự cấu hình. Dịch vụ không xử lý, không giữ, và không có quyền truy cập vào tiền chuyển khoản — việc chuyển khoản diễn ra trực tiếp giữa khách hàng và tài khoản ngân hàng của nhà hàng qua ứng dụng ngân hàng/ví điện tử của khách. Nhân viên nhà hàng xác nhận thanh toán thủ công sau khi nhận được tiền; Dịch vụ không tự động xác minh giao dịch đã hoàn tất.',
    section4Title: '4. Trách nhiệm của người dùng',
    section4Body: 'Người dùng cam kết sử dụng Dịch vụ đúng mục đích kinh doanh nhà hàng, không sử dụng để lưu trữ dữ liệu trái pháp luật, và tự chịu trách nhiệm về tính chính xác của thông tin tài khoản ngân hàng, thực đơn, giá cả nhập vào hệ thống.',
    section5Title: '5. Giới hạn trách nhiệm',
    section5Body: 'Dịch vụ được cung cấp “nguyên trạng”. Trong phạm vi pháp luật cho phép, [TÊN CÔNG TY/CHỦ SỞ HỮU] không chịu trách nhiệm cho các thiệt hại gián tiếp phát sinh từ việc sử dụng hoặc không thể sử dụng Dịch vụ, bao gồm nhưng không giới hạn ở sai sót trong xác nhận thanh toán thủ công, gián đoạn dịch vụ, hoặc mất dữ liệu.',
    section6Title: '6. Chấm dứt dịch vụ',
    section6BodyPrefix: '[TÊN CÔNG TY/CHỦ SỞ HỮU] có quyền tạm ngừng hoặc chấm dứt quyền truy cập Dịch vụ của một nhà hàng nếu vi phạm điều khoản này. Nhà hàng có thể ngừng sử dụng Dịch vụ bất kỳ lúc nào; xem',
    privacyPolicyLink: 'Chính sách bảo mật',
    section6BodySuffix: 'về việc xử lý dữ liệu sau khi chấm dứt.',
    section7Title: '7. Luật áp dụng',
    section7Body: 'Điều khoản này được điều chỉnh theo pháp luật Việt Nam.',
    section8Title: '8. Liên hệ',
    section8Body: 'Mọi thắc mắc về điều khoản dịch vụ, vui lòng liên hệ: [EMAIL LIÊN HỆ]',
  },
  privacy: {
    title: 'Chính sách bảo mật',
    noticeBody: 'Đây là bản mẫu chính sách bảo mật khởi điểm, chưa được luật sư xem xét. Trước khi sử dụng chính thức cho khách hàng trả phí, vui lòng điền đầy đủ các phần để trong ngoặc vuông và tham khảo ý kiến luật sư để đảm bảo phù hợp với quy định pháp luật hiện hành (bao gồm Nghị định về bảo vệ dữ liệu cá nhân, nếu áp dụng).',
    section1Title: '1. Dữ liệu chúng tôi thu thập',
    section1Intro: 'Khi sử dụng RestaurantHub, chúng tôi lưu trữ:',
    section1Item1Label: 'Thông tin tài khoản nhân viên:',
    section1Item1Body: 'email, tên hiển thị, vai trò (admin/quản lý/nhân viên), thuộc về nhà hàng cụ thể của bạn.',
    section1Item2Label: 'Dữ liệu vận hành nhà hàng:',
    section1Item2Body: 'đơn hàng, thực đơn, bàn, giao dịch thanh toán, báo cáo doanh thu — do nhà hàng hoặc nhân viên nhập vào trong quá trình sử dụng.',
    section1Item3Label: 'Thông tin tài khoản ngân hàng nhận tiền:',
    section1Item3Body: 'tên ngân hàng, số tài khoản, tên chủ tài khoản — do quản trị viên nhà hàng tự nhập tại trang Cài đặt, dùng để tạo mã QR chuyển khoản hiển thị cho khách hàng khi thanh toán.',
    section1OutroPrefix: 'Chúng tôi',
    section1OutroBold: 'không',
    section1OutroSuffix: 'thu thập thông tin cá nhân của thực khách (khách hàng của nhà hàng) ngoài dữ liệu đơn hàng ẩn danh (món ăn, số lượng, thời gian).',
    section2Title: '2. Nơi lưu trữ dữ liệu',
    section2Body: 'Dữ liệu được lưu trữ trên Firebase (Google Cloud Platform) và ứng dụng được vận hành trên Vercel. Dữ liệu của mỗi nhà hàng được cách ly về mặt logic với dữ liệu của các nhà hàng khác sử dụng cùng Dịch vụ.',
    section3Title: '3. Chia sẻ với bên thứ ba',
    section3Intro: 'Dữ liệu có thể được xử lý bởi các bên thứ ba sau, chỉ trong phạm vi cần thiết để vận hành các tính năng tương ứng:',
    section3Item1Label: 'VietQR.io:',
    section3Item1Body: 'tạo ảnh mã QR chuyển khoản dựa trên tên ngân hàng, số tài khoản, tên chủ tài khoản, và số tiền của đơn hàng — không lưu trữ các thông tin này, chỉ dùng để tạo ảnh QR theo yêu cầu.',
    section3Item2Label: 'Cloudinary',
    section3Item2Suffix: '(tùy chọn, nếu nhà hàng bật tính năng tải ảnh món ăn): lưu trữ ảnh món ăn do quản lý tải lên.',
    section3Outro: 'Chúng tôi không bán dữ liệu cho bên thứ ba với mục đích quảng cáo.',
    section4Title: '4. Thời gian lưu trữ',
    section4Body: 'Dữ liệu được lưu trữ trong suốt thời gian nhà hàng sử dụng Dịch vụ. Khi chấm dứt sử dụng, [TÊN CÔNG TY/CHỦ SỞ HỮU] sẽ [MÔ TẢ QUY TRÌNH XÓA/BÀN GIAO DỮ LIỆU — ví dụ: xóa dữ liệu trong vòng X ngày kể từ khi chấm dứt, hoặc xuất dữ liệu cho nhà hàng theo yêu cầu].',
    section5Title: '5. Quyền của bạn',
    section5Body: 'Quản trị viên nhà hàng có thể yêu cầu xuất hoặc xóa dữ liệu của nhà hàng mình bất kỳ lúc nào bằng cách liên hệ [EMAIL LIÊN HỆ].',
    section6Title: '6. Liên hệ',
    section6Body: 'Mọi thắc mắc về chính sách bảo mật, vui lòng liên hệ: [EMAIL LIÊN HỆ]',
  },
```

Add to `en` (matching key shapes exactly):

```ts
  terms: {
    title: 'Terms of Service',
    noticeBody: 'This is a draft starting-point Terms of Service, not yet reviewed by a lawyer. Before using this officially with paying customers, please fill in all bracketed sections and consult a lawyer to ensure compliance with applicable law.',
    section1Title: '1. Service Description',
    section1Body: 'RestaurantHub (the "Service") is restaurant management software providing: order management, menu management, table management, payment processing (bank transfer via QR code or cash, manually confirmed by staff), revenue reporting, and staff management. The Service is provided by [COMPANY NAME/OWNER] ("we", "us").',
    section2Title: '2. Accounts',
    section2Body: 'Each restaurant using the Service has separately isolated data. The restaurant owner (administrator) is responsible for the accuracy of registration information, and for managing staff accounts (including granting/revoking access) within their restaurant.',
    section3Title: '3. Payments through the Service',
    section3Body: 'Payment QR codes are generated based on bank account information the restaurant configures itself. The Service does not process, hold, or have access to transferred funds — the transfer occurs directly between the customer and the restaurant\'s bank account via the customer\'s banking/e-wallet app. Restaurant staff confirm payment manually after receiving funds; the Service does not automatically verify that a transaction has completed.',
    section4Title: '4. User Responsibilities',
    section4Body: 'Users agree to use the Service solely for legitimate restaurant business purposes, not to store unlawful data, and are solely responsible for the accuracy of bank account information, menu items, and prices entered into the system.',
    section5Title: '5. Limitation of Liability',
    section5Body: 'The Service is provided "as is". To the extent permitted by law, [COMPANY NAME/OWNER] is not liable for indirect damages arising from use or inability to use the Service, including but not limited to errors in manual payment confirmation, service interruptions, or data loss.',
    section6Title: '6. Termination',
    section6BodyPrefix: '[COMPANY NAME/OWNER] may suspend or terminate a restaurant\'s access to the Service for violation of these terms. A restaurant may stop using the Service at any time; see',
    privacyPolicyLink: 'Privacy Policy',
    section6BodySuffix: 'for how data is handled after termination.',
    section7Title: '7. Governing Law',
    section7Body: 'These terms are governed by the laws of Vietnam.',
    section8Title: '8. Contact',
    section8Body: 'For any questions about these Terms of Service, please contact: [CONTACT EMAIL]',
  },
  privacy: {
    title: 'Privacy Policy',
    noticeBody: 'This is a draft starting-point Privacy Policy, not yet reviewed by a lawyer. Before using this officially with paying customers, please fill in all bracketed sections and consult a lawyer to ensure compliance with applicable law (including personal data protection regulations, if applicable).',
    section1Title: '1. Data We Collect',
    section1Intro: 'When you use RestaurantHub, we store:',
    section1Item1Label: 'Staff account information:',
    section1Item1Body: 'email, display name, role (admin/manager/employee), belonging to your specific restaurant.',
    section1Item2Label: 'Restaurant operational data:',
    section1Item2Body: 'orders, menu, tables, payment transactions, revenue reports — entered by the restaurant or staff during use.',
    section1Item3Label: 'Payout bank account information:',
    section1Item3Body: 'bank name, account number, account holder name — entered by the restaurant administrator on the Settings page, used to generate the bank-transfer QR code shown to customers at checkout.',
    section1OutroPrefix: 'We do',
    section1OutroBold: 'not',
    section1OutroSuffix: 'collect personal information about diners (the restaurant\'s customers) beyond anonymous order data (dishes, quantities, timestamps).',
    section2Title: '2. Where Data Is Stored',
    section2Body: 'Data is stored on Firebase (Google Cloud Platform) and the application runs on Vercel. Each restaurant\'s data is logically isolated from other restaurants using the same Service.',
    section3Title: '3. Third-Party Sharing',
    section3Intro: 'Data may be processed by the following third parties, only to the extent necessary to operate the corresponding features:',
    section3Item1Label: 'VietQR.io:',
    section3Item1Body: 'generates the bank-transfer QR code image based on bank name, account number, account holder name, and order amount — does not store this information, only uses it to generate the QR image on request.',
    section3Item2Label: 'Cloudinary',
    section3Item2Suffix: '(optional, if the restaurant enables dish photo uploads): stores dish photos uploaded by managers.',
    section3Outro: 'We do not sell data to third parties for advertising purposes.',
    section4Title: '4. Retention Period',
    section4Body: 'Data is retained for as long as the restaurant uses the Service. Upon termination, [COMPANY NAME/OWNER] will [DESCRIBE DATA DELETION/HANDOVER PROCESS — e.g., delete data within X days of termination, or export data to the restaurant upon request].',
    section5Title: '5. Your Rights',
    section5Body: 'Restaurant administrators may request to export or delete their restaurant\'s data at any time by contacting [CONTACT EMAIL].',
    section6Title: '6. Contact',
    section6Body: 'For any questions about this Privacy Policy, please contact: [CONTACT EMAIL]',
  },
```

- [ ] **Step 3: Translate the Terms page**

Replace the full contents of `src/app/terms/page.tsx`:

```tsx
'use client';

import { LanguageToggle } from '@/components/common/language-toggle';
import { useLanguage } from '@/lib/hooks/use-language';

export default function TermsPage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background px-gutter-mobile md:px-gutter-desktop py-12">
      <div className="max-w-2xl mx-auto space-y-6 text-on-background">
        <div className="flex justify-between items-center">
          <a href="/" className="text-primary underline text-sm">{t('common.backToHome')}</a>
          <LanguageToggle />
        </div>
        <h1 className="font-headline-lg text-headline-lg">{t('terms.title')}</h1>

        <div className="bg-status-pending/10 border border-status-pending/30 rounded-lg p-4 text-sm">
          <strong>{t('common.noticeLabel')}</strong> {t('terms.noticeBody')}
        </div>

        <p className="text-sm text-text-muted">{t('common.effectiveDateLabel')}</p>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section1Title')}</h2>
          <p>{t('terms.section1Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section2Title')}</h2>
          <p>{t('terms.section2Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section3Title')}</h2>
          <p>{t('terms.section3Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section4Title')}</h2>
          <p>{t('terms.section4Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section5Title')}</h2>
          <p>{t('terms.section5Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section6Title')}</h2>
          <p>
            {t('terms.section6BodyPrefix')}{' '}
            <a href="/privacy" className="text-primary underline">{t('terms.privacyPolicyLink')}</a>{' '}
            {t('terms.section6BodySuffix')}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section7Title')}</h2>
          <p>{t('terms.section7Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section8Title')}</h2>
          <p>{t('terms.section8Body')}</p>
        </section>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Manually verify**

Run `npm run dev`, visit `/terms`, toggle EN/VIE. Confirm every section's heading and body switches language, the embedded Privacy Policy link inside Section 6 still works and its surrounding text reads correctly in both languages, and the back-to-home link + notice label + effective-date line at the top all switch too.

- [ ] **Step 6: Commit**

```bash
git add src/lib/i18n/dictionaries.ts src/app/terms/page.tsx
git commit -m "feat: translate Terms of Service page, add terms/privacy i18n namespaces"
```

---

### Task 2: Translate Privacy page

**Files:**
- Modify: `src/app/privacy/page.tsx`

**Interfaces:**
- Consumes: `useLanguage()`, `dictionaries.*.privacy`, `.common.backToHome`, `.common.noticeLabel`, `.common.effectiveDateLabel` (all added in Task 1).

- [ ] **Step 1: Translate the Privacy page**

Replace the full contents of `src/app/privacy/page.tsx`:

```tsx
'use client';

import { useLanguage } from '@/lib/hooks/use-language';
import { LanguageToggle } from '@/components/common/language-toggle';

export default function PrivacyPage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background px-gutter-mobile md:px-gutter-desktop py-12">
      <div className="max-w-2xl mx-auto space-y-6 text-on-background">
        <div className="flex justify-between items-center">
          <a href="/" className="text-primary underline text-sm">{t('common.backToHome')}</a>
          <LanguageToggle />
        </div>
        <h1 className="font-headline-lg text-headline-lg">{t('privacy.title')}</h1>

        <div className="bg-status-pending/10 border border-status-pending/30 rounded-lg p-4 text-sm">
          <strong>{t('common.noticeLabel')}</strong> {t('privacy.noticeBody')}
        </div>

        <p className="text-sm text-text-muted">{t('common.effectiveDateLabel')}</p>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('privacy.section1Title')}</h2>
          <p>{t('privacy.section1Intro')}</p>
          <ul className="list-disc list-inside space-y-1">
            <li>
              <strong>{t('privacy.section1Item1Label')}</strong> {t('privacy.section1Item1Body')}
            </li>
            <li>
              <strong>{t('privacy.section1Item2Label')}</strong> {t('privacy.section1Item2Body')}
            </li>
            <li>
              <strong>{t('privacy.section1Item3Label')}</strong> {t('privacy.section1Item3Body')}
            </li>
          </ul>
          <p>
            {t('privacy.section1OutroPrefix')} <strong>{t('privacy.section1OutroBold')}</strong> {t('privacy.section1OutroSuffix')}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('privacy.section2Title')}</h2>
          <p>{t('privacy.section2Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('privacy.section3Title')}</h2>
          <p>{t('privacy.section3Intro')}</p>
          <ul className="list-disc list-inside space-y-1">
            <li>
              <strong>{t('privacy.section3Item1Label')}</strong> {t('privacy.section3Item1Body')}
            </li>
            <li>
              <strong>{t('privacy.section3Item2Label')}</strong> {t('privacy.section3Item2Suffix')}
            </li>
          </ul>
          <p>{t('privacy.section3Outro')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('privacy.section4Title')}</h2>
          <p>{t('privacy.section4Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('privacy.section5Title')}</h2>
          <p>{t('privacy.section5Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('privacy.section6Title')}</h2>
          <p>{t('privacy.section6Body')}</p>
        </section>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors — this is the last task of the last plan, whole repo should type-check cleanly.

- [ ] **Step 3: Manually verify**

Run `npm run dev`, visit `/privacy`, toggle EN/VIE. Confirm every section (including both bulleted lists and the bolded "not"/"không" in Section 1's outro sentence) switches language correctly, and cross-check by visiting `/terms` again to confirm its Section 6 link to `/privacy` still round-trips correctly.

- [ ] **Step 4: Commit**

```bash
git add src/app/privacy/page.tsx
git commit -m "feat: translate Privacy Policy page"
```

---

## Post-plan verification

- [ ] Run `npx tsc --noEmit` one final time across the whole repo — expect zero errors. This is the last plan of the 6-plan language-toggle initiative; a clean compile here means the entire app (auth, dashboard, orders, menu, tables, inventory, team, reports, settings, payment, terms, privacy) is now fully bilingual.
- [ ] Run `npm run lint` — expect zero new warnings/errors in files touched by this plan.
- [ ] Manual walkthrough: toggle to EN on `/terms` and `/privacy` (both reachable from Sign Up per an earlier commit), confirm every heading/paragraph/list item is in English, confirm the cross-link between the two pages still works in both languages, and confirm switching back to VIE restores the original Vietnamese legal text exactly as it was before this plan.
