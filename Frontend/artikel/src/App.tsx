import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Home } from "@/pages/Home";
import { ArticleDetail } from "@/pages/ArticleDetail";
import { Analytics } from "@/pages/Analytics";
import { useState, useEffect } from "react";
// import { NotFound } from "@/pages/NotFound"; 

function App() {
  const [isNavbarVisible, setIsNavbarVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [scrollTimeout, setScrollTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Tampilkan navbar saat di top
      if (currentScrollY < 50) {
        setIsNavbarVisible(true);
      }
      // Sembunyikan navbar saat scroll down (dengan threshold 80px)
      else if (currentScrollY > lastScrollY + 80) {
        setIsNavbarVisible(false);
      }
      // Tampilkan navbar saat scroll up (dengan threshold 50px)
      else if (currentScrollY + 50 < lastScrollY) {
        setIsNavbarVisible(true);
      }

      setLastScrollY(currentScrollY);
    };

    // Debounce scroll handler untuk smoothness
    const scrollListener = () => {
      if (scrollTimeout) clearTimeout(scrollTimeout);
      const timeout = setTimeout(handleScroll, 0);
      setScrollTimeout(timeout);
    };

    window.addEventListener("scroll", scrollListener, { passive: true });
    return () => {
      window.removeEventListener("scroll", scrollListener);
      if (scrollTimeout) clearTimeout(scrollTimeout);
    };
  }, [lastScrollY, scrollTimeout]);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar isVisible={isNavbarVisible} />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/article/:slug" element={<ArticleDetail />} />
          <Route path="/analytics" element={<Analytics />} />
          {/* <Route path="*" element={<NotFound />} /> */}
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
