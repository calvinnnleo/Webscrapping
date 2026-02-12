export function Navbar() {
  return (
    <nav className="bg-white border-b shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo Kiri */}
          <a href="/" className="text-xl font-bold">SPIL</a>
          
          {/* Menu Tengah */}
          <div className="flex items-center space-x-10 absolute left-1/2 transform -translate-x-1/2">
            <a href="/" className="font-semibold">Home</a>
            <a href="/analytics" className="font-semibold">Analytics</a>
            {/* <a href="/sop" className="font-semibold">SOP</a>
            <a href="/divisi" className="font-semibold">Divisi</a> */}
          </div>
          
          {/* Spacer Kanan */}
          <div className="w-24"></div>
        </div>
      </div>
    </nav>
  );
}
