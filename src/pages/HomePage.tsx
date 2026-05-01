import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function HomePage() {
  const featuredProducts = [
    {
      id: 1,
      name: "حذاء رياضي مريح",
      price: "299",
      image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
      category: "أحذية"
    },
    {
      id: 2,
      name: "ساعة ذكية عصرية",
      price: "599",
      image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
      category: "إلكترونيات"
    },
    {
      id: 3,
      name: "نظارة شمسية كلاسيكية",
      price: "159",
      image: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
      category: "إكسسوارات"
    },
    {
      id: 4,
      name: "حقيبة ظهر للسفر",
      price: "349",
      image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
      category: "حقائب"
    }
  ];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-neutral-900 text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80"
            alt="Hero background"
            className="w-full h-full object-cover opacity-40"
          />
        </div>
        <div className="relative max-w-7xl mx-auto py-24 px-4 sm:py-32 sm:px-6 lg:px-8 flex flex-col items-center text-center">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl mb-6">
            تشكيلة الموسم الجديد
          </h1>
          <p className="mt-4 text-xl text-neutral-300 max-w-2xl mb-10">
            اكتشف أحدث صيحات الموضة والإلكترونيات بأسعار لا تقبل المنافسة. جودة عالية وتصاميم عصرية تناسب كل الأذواق.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center justify-center px-8 py-4 border border-transparent text-base font-medium rounded-full text-black bg-white hover:bg-neutral-100 transition-colors"
          >
            تسوق الآن
            <ArrowLeft className="mr-2 h-5 w-5" />
          </Link>
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto py-16 px-4 sm:py-24 sm:px-6 lg:px-8">
        <div className="flex justify-between items-end mb-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">المنتجات المميزة</h2>
            <p className="mt-2 text-neutral-500">مختارة بعناية لتناسب ذوقك الرفيع</p>
          </div>
          <Link to="/products" className="hidden sm:block text-sm font-medium text-blue-600 hover:text-blue-500 hover:underline">
            عرض الكل &larr;
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-y-10 gap-x-6 sm:grid-cols-2 lg:grid-cols-4 xl:gap-x-8">
          {featuredProducts.map((product) => (
            <div key={product.id} className="group relative">
              <div className="w-full min-h-80 bg-neutral-200 aspect-w-1 aspect-h-1 rounded-2xl overflow-hidden group-hover:opacity-75 lg:h-80 lg:aspect-none transition-opacity">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-center object-cover lg:w-full lg:h-full"
                />
              </div>
              <div className="mt-4 flex justify-between">
                <div>
                  <h3 className="text-sm text-neutral-700 font-medium">
                    <Link to={`/product/${product.id}`}>
                      <span aria-hidden="true" className="absolute inset-0" />
                      {product.name}
                    </Link>
                  </h3>
                  <p className="mt-1 text-sm text-neutral-500">{product.category}</p>
                </div>
                <p className="text-sm font-bold text-neutral-900">{product.price} ر.س</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Value Proposition */}
      <section className="bg-neutral-50 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-y-12 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-0 text-center">
            <div>
              <div className="flex items-center justify-center p-4 bg-white rounded-full w-16 h-16 mx-auto mb-6 shadow-sm border border-neutral-100">
                <svg className="w-8 h-8 text-neutral-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-neutral-900 mb-2">شحن مجاني</h3>
              <p className="text-neutral-500">للطلبات الأكثر من 200 ريال</p>
            </div>
            <div>
              <div className="flex items-center justify-center p-4 bg-white rounded-full w-16 h-16 mx-auto mb-6 shadow-sm border border-neutral-100">
                <svg className="w-8 h-8 text-neutral-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-neutral-900 mb-2">إرجاع سهل</h3>
              <p className="text-neutral-500">خلال 30 يوماً من استلام الطلب</p>
            </div>
            <div>
              <div className="flex items-center justify-center p-4 bg-white rounded-full w-16 h-16 mx-auto mb-6 shadow-sm border border-neutral-100">
                <svg className="w-8 h-8 text-neutral-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-neutral-900 mb-2">دفع آمن 100%</h3>
              <p className="text-neutral-500">نضمن لك حماية بياناتك الشخصية</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
