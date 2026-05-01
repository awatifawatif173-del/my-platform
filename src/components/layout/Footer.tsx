import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-neutral-900 border-t border-neutral-800 text-neutral-300">
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:py-16 lg:px-8">
        <div className="xl:grid xl:grid-cols-3 xl:gap-8">
          <div className="space-y-8 xl:col-span-1">
            <span className="text-2xl font-bold tracking-tight text-white">متجري</span>
            <p className="text-neutral-400 text-base max-w-xs">
              أفضل المنتجات بأفضل الأسعار. تسوق بكل ثقة وأمان.
            </p>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-8 xl:mt-0 xl:col-span-2">
            <div className="md:grid md:grid-cols-2 md:gap-8">
              <div>
                <h3 className="text-sm font-semibold tracking-wider text-neutral-100 uppercase">لتسوق</h3>
                <ul className="mt-4 space-y-4">
                  <li><Link to="#" className="text-base hover:text-white transition-colors">رجالي</Link></li>
                  <li><Link to="#" className="text-base hover:text-white transition-colors">نسائي</Link></li>
                  <li><Link to="#" className="text-base hover:text-white transition-colors">أطفال</Link></li>
                  <li><Link to="#" className="text-base hover:text-white transition-colors">إكسسوارات</Link></li>
                </ul>
              </div>
              <div className="mt-12 md:mt-0">
                <h3 className="text-sm font-semibold tracking-wider text-neutral-100 uppercase">الدعم</h3>
                <ul className="mt-4 space-y-4">
                  <li><Link to="#" className="text-base hover:text-white transition-colors">الشحن والتوصيل</Link></li>
                  <li><Link to="#" className="text-base hover:text-white transition-colors">الإرجاع</Link></li>
                  <li><Link to="#" className="text-base hover:text-white transition-colors">الأسئلة الشائعة</Link></li>
                  <li><Link to="#" className="text-base hover:text-white transition-colors">تواصل معنا</Link></li>
                </ul>
              </div>
            </div>
            <div className="md:grid md:grid-cols-2 md:gap-8">
              <div>
                <h3 className="text-sm font-semibold tracking-wider text-neutral-100 uppercase">الشركة</h3>
                <ul className="mt-4 space-y-4">
                  <li><Link to="#" className="text-base hover:text-white transition-colors">من نحن</Link></li>
                  <li><Link to="#" className="text-base hover:text-white transition-colors">المدونة</Link></li>
                  <li><Link to="#" className="text-base hover:text-white transition-colors">الوظائف</Link></li>
                </ul>
              </div>
              <div className="mt-12 md:mt-0">
                <h3 className="text-sm font-semibold tracking-wider text-neutral-100 uppercase">القانونية</h3>
                <ul className="mt-4 space-y-4">
                  <li><Link to="#" className="text-base hover:text-white transition-colors">سياسة الخصوصية</Link></li>
                  <li><Link to="#" className="text-base hover:text-white transition-colors">شروط الاستخدام</Link></li>
                </ul>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-12 border-t border-neutral-800 pt-8 flex flex-col md:flex-row justify-between items-center">
          <p className="text-base xl:text-center text-neutral-400">
            &copy; {new Date().getFullYear()} متجري. جميع الحقوق محفوظة.
          </p>
        </div>
      </div>
    </footer>
  );
}
