export function Navbar() {
  return (
    <nav className="bg-[#3A9542] border-b border-green-700 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo Kiri */}
          <a href="/" className="flex items-center">
            <img 
              src="https://upload.wikimedia.org/wikipedia/commons/a/ad/Logospil.png" 
              alt="SPIL Logo" 
              className="h-10 w-auto"
            />
          </a>
          
          {/* Menu Kanan */}
         <div className="flex items-center space-x-10">
            <a 
              href="/" 
              className="relative font-semibold text-white transition group"
            >
              Home
              {/* Garis Bawah */}
              <span className="absolute left-0 -bottom-1 w-full h-0.5 bg-white transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-in-out"></span>
            </a>

            <a 
              href="/analytics" 
              className="relative font-semibold text-white transition group"
            >
              Analytics
              {/* Garis Bawah */}
              <span className="absolute left-0 -bottom-1 w-full h-0.5 bg-white transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-in-out"></span>
            </a>
          </div>
        </div>
      </div>
    </nav>
  );
}
