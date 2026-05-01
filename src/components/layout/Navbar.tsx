import { ShoppingCart, Menu, Search, User, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useState } from "react";

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="bg-white sticky top-0 z-50 border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <button 
              className="p-2 -mr-2 ml-2 text-neutral-600 lg:hidden hover:bg-neutral-100 rounded-md"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <Menu className="h-6 w-6" />
            </button>
            <Link to="/" className="flex-shrink-0 flex items-center">
              <span className="text-2xl font-bold tracking-tight text-neutral-900">متجري</span>
            </Link>
            <div className="hidden lg:mr-8 lg:flex lg:space-x-8 lg:space-x-reverse">
              <Link to="/" className={`${isActive('/') ? 'border-black text-neutral-900' : 'border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-700'} inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium`}>الرئيسية</Link>
              <Link to="/products" className={`${isActive('/products') ? 'border-black text-neutral-900' : 'border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-700'} inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium`}>المنتجات</Link>
              <Link to="/offers" className={`${isActive('/offers') ? 'border-black text-neutral-900' : 'border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-700'} inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium`}>العروض</Link>
              <Link to="/contact" className={`${isActive('/contact') ? 'border-black text-neutral-900' : 'border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-700'} inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium`}>اتصل بنا</Link>
            </div>
          </div>
          <div className="flex items-center space-x-4 space-x-reverse">
            <button className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-full transition-colors hidden sm:block">
              <Search className="h-5 w-5" />
            </button>
            <button className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-full transition-colors hidden sm:block">
              <User className="h-5 w-5" />
            </button>
            <Link to="/cart" className="p-2 text-neutral-600 hover:text-neutral-900 flex items-center hover:bg-neutral-100 rounded-full transition-colors relative">
              <ShoppingCart className="h-5 w-5" />
              <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-black rounded-full">2</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden absolute top-16 right-0 left-0 bg-white border-b border-neutral-200 shadow-lg px-2 pt-2 pb-3 space-y-1 z-40">
           <Link to="/" className="block px-3 py-2 rounded-md text-base font-medium text-neutral-900 hover:bg-neutral-50" onClick={() => setMobileMenuOpen(false)}>الرئيسية</Link>
           <Link to="/products" className="block px-3 py-2 rounded-md text-base font-medium text-neutral-700 hover:bg-neutral-50" onClick={() => setMobileMenuOpen(false)}>المنتجات</Link>
           <Link to="/offers" className="block px-3 py-2 rounded-md text-base font-medium text-neutral-700 hover:bg-neutral-50" onClick={() => setMobileMenuOpen(false)}>العروض</Link>
           <Link to="/contact" className="block px-3 py-2 rounded-md text-base font-medium text-neutral-700 hover:bg-neutral-50" onClick={() => setMobileMenuOpen(false)}>اتصل بنا</Link>
        </div>
      )}
    </nav>
  );
}
