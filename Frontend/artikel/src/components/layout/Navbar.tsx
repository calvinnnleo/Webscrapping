import { Link, useLocation } from "react-router-dom";

// 1. Sentralisasi Data Navigasi
const NAV_ITEMS = [
  { label: "Home", path: "/" },
  { label: "Analytics", path: "/analytics" },
];

export function Navbar() {
  const location = useLocation();

  return (
    <nav 
      className="bg-[#3A9542] border-b border-green-700 shadow-sm sticky top-0 z-50"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          
          {/* Logo Kiri - Diganti menggunakan Link */}
          <Link to="/" className="flex items-center">
            <img 
              src="https://upload.wikimedia.org/wikipedia/commons/a/ad/Logospil.png" 
              alt="SPIL Logo" 
              className="h-10 w-auto"
            />
          </Link>
          
          {/* Menu Kanan - Dinamis dengan Mapping */}
          <div className="flex items-center space-x-10">
            {NAV_ITEMS.map((item) => {
              const isActive = location.pathname === item.path;
              
              return (
                <Link 
                  key={item.path}
                  to={item.path} 
                  className="relative font-semibold text-white transition group"
                >
                  {item.label}
                  {/* Garis Bawah: Aktif (menetap) ATAU Efek Hover */}
                  <span 
                    className={`absolute left-0 -bottom-1 w-full h-0.5 bg-white transition-transform duration-300 ease-in-out ${
                      isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </Link>
              );
            })}
          </div>
          
        </div>
      </div>
    </nav>
  );
}