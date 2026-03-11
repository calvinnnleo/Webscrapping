import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Home } from "./pages/Home";
import { ArticleDetail } from "./pages/ArticleDetail";
import { Analytics } from "./pages/Analytics";
import { NotFound } from "./pages/NotFound";
import { BranchDetail } from "./pages/BranchDetail";

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/article/:slug" element={<ArticleDetail />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/cabang/:cabang" element={<BranchDetail />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;

