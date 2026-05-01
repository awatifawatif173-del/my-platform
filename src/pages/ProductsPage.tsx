import { Link } from "react-router-dom";

export default function ProductsPage() {
  const products = [
    { id: 1, name: "حذاء رياضي مريح", price: "299", category: "أحذية", image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" },
    { id: 2, name: "ساعة ذكية عصرية", price: "599", category: "إلكترونيات", image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" },
    { id: 3, name: "نظارة شمسية كلاسيكية", price: "159", category: "إكسسوارات", image: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" },
    { id: 4, name: "حقيبة ظهر للسفر", price: "349", category: "حقائب", image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" },
    { id: 5, name: "عطر فرنسي فاخر", price: "450", category: "عطور", image: "https://images.unsplash.com/photo-1541643600914-78b084683601?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" },
    { id: 6, name: "سماعات لاسلكية", price: "899", category: "إلكترونيات", image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" },
  ];

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-neutral-900 mb-8">جميع المنتجات</h1>
      <div className="grid grid-cols-1 gap-y-10 gap-x-6 sm:grid-cols-2 lg:grid-cols-3 xl:gap-x-8">
        {products.map((product) => (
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
    </div>
  );
}
