import { LanguageToggle } from '@/components/common/language-toggle';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background px-gutter-mobile md:px-gutter-desktop py-12">
      <div className="max-w-2xl mx-auto space-y-6 text-on-background">
        <div className="flex justify-between items-center">
          <a href="/" className="text-primary underline text-sm">← Về trang chủ</a>
          <LanguageToggle />
        </div>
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
