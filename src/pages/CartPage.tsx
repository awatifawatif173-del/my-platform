import { Link } from "react-router-dom";
import { ArrowRight, ShoppingCart, Trash2 } from "lucide-react";

export default function CartPage() {
  const cartItems = [
    { id: 1, name: "حذاء رياضي مريح", price: 299, quantity: 1, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" },
    { id: 2, name: "ساعة ذكية عصرية", price: 599, quantity: 1, image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" },
  ];

  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-neutral-900 mb-8">سلة المشتريات</h1>
      
      {cartItems.length > 0 ? (
        <div className="lg:grid lg:grid-cols-12 lg:gap-x-12 lg:items-start">
          <div className="lg:col-span-7">
            <ul className="border-t border-b border-neutral-200 divide-y divide-neutral-200">
              {cartItems.map((item) => (
                <li key={item.id} className="flex py-6 sm:py-10">
                  <div className="flex-shrink-0">
                    <img src={item.image} alt={item.name} className="w-24 h-24 rounded-md object-center object-cover sm:w-32 sm:h-32" />
                  </div>
                  <div className="ml-4 flex-1 flex flex-col justify-between sm:ml-6">
                    <div className="relative pr-9 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:pr-0">
                      <div>
                        <div className="flex justify-between">
                          <h3 className="text-base text-neutral-900 font-medium">{item.name}</h3>
                        </div>
                        <p className="mt-1 text-sm text-neutral-500">{item.price} ر.س</p>
                      </div>
                      <div className="mt-4 sm:mt-0 sm:pr-9">
                        <select className="max-w-full rounded-md border border-neutral-300 py-1.5 text-base leading-5 font-medium text-neutral-700 text-left shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm">
                          {[1, 2, 3, 4, 5].map(num => (
                            <option key={num} value={num} selected={item.quantity === num}>{num}</option>
                          ))}
                        </select>
                        <div className="absolute top-0 right-0">
                          <button type="button" className="-m-2 p-2 inline-flex text-neutral-400 hover:text-neutral-500">
                            <span className="sr-only">حذف</span>
                            <Trash2 className="h-5 w-5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-16 bg-neutral-50 rounded-lg px-4 py-6 sm:p-6 lg:p-8 lg:mt-0 lg:col-span-5">
            <h2 className="text-lg font-medium text-neutral-900 mb-4">ملخص الطلب</h2>
            <dl className="mt-6 space-y-4 text-sm text-neutral-600">
              <div className="flex items-center justify-between">
                <dt>المجموع الفرعي</dt>
                <dd className="font-medium text-neutral-900">{subtotal} ر.س</dd>
              </div>
              <div className="border-t border-neutral-200 pt-4 flex items-center justify-between">
                <dt className="text-base font-medium text-neutral-900">الإجمالي</dt>
                <dd className="text-base font-medium text-neutral-900">{subtotal} ر.س</dd>
              </div>
            </dl>
            <div className="mt-6">
              <button className="w-full bg-black border border-transparent rounded-full shadow-sm py-3 px-4 text-base font-medium text-white hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-neutral-900">
                إتمام الطلب
              </button>
            </div>
            <div className="mt-6 text-center">
              <Link to="/products" className="text-neutral-500 hover:text-neutral-900 font-medium text-sm flex items-center justify-center">
                أو الاستمرار في التسوق
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-24">
          <ShoppingCart className="mx-auto h-12 w-12 text-neutral-400 mb-4" />
          <h2 className="text-lg font-medium text-neutral-900 mb-2">سلة المشتريات فارغة</h2>
          <p className="text-neutral-500 mb-8">ابدأ التسوق الآن واضف المنتجات إلى سلتك.</p>
          <Link to="/products" className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-full text-white bg-black hover:bg-neutral-800">
            تصفح المنتجات
          </Link>
        </div>
      )}
    </div>
  );
}
