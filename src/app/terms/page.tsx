import { LanguageToggle } from '@/components/common/language-toggle';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background px-gutter-mobile md:px-gutter-desktop py-12">
      <div className="max-w-2xl mx-auto space-y-6 text-on-background">
        <div className="flex justify-between items-center">
          <a href="/" className="text-primary underline text-sm">← Về trang chủ</a>
          <LanguageToggle />
        </div>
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
            RestaurantHub (&ldquo;Dịch vụ&rdquo;) là phần mềm quản lý nhà hàng, cung cấp các chức năng:
            quản lý đơn hàng, quản lý thực đơn, quản lý bàn, xử lý thanh toán (quét mã QR
            chuyển khoản ngân hàng hoặc tiền mặt, xác nhận thủ công bởi nhân viên), báo cáo
            doanh thu, và quản lý nhân viên. Dịch vụ được cung cấp bởi [TÊN CÔNG TY/CHỦ SỞ
            HỮU] (&ldquo;chúng tôi&rdquo;).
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
            Dịch vụ được cung cấp &ldquo;nguyên trạng&rdquo;. Trong phạm vi pháp luật cho phép, [TÊN CÔNG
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
