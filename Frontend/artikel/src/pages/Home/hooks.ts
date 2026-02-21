import { useState, useRef, useEffect } from "react";
import { useLocation } from "react-router-dom";
<<<<<<< HEAD
import type { Article } from "@/types/Article";
=======
import { Article } from "@/types/Article";
>>>>>>> origin/calvin

interface UseHomeFilterReturn {
  selectedCabang: string;
  selectedCategories: string[];
  searchQuery: string;
  currentPage: number;
  articlesPerPage: number;
  filteredArticles: Article[];
  paginatedArticles: Article[];
  totalPages: number;
  handlers: {
    setCabang: (c: string) => void;
    toggleCategory: (c: string) => void;
    resetCategories: () => void;
    setSearch: (q: string) => void;
    setPerPage: (n: number) => void;
    setPage: (p: number) => void;
    resetAll: () => void;
  };
}

export const useHomeFilter = (allArticles: Article[]): UseHomeFilterReturn => {
  const articlesRef = useRef<HTMLElement>(null);
  const [selectedCabang, setSelectedCabang] = useState("Semua Cabang");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [articlesPerPage, setArticlesPerPage] = useState(12);

  const filteredArticles = allArticles.filter((article) => {
    const matchCabang = selectedCabang === "Semua Cabang" || article.cabang === selectedCabang;
    const matchCategory = selectedCategories.length === 0 || article.category.some((cat) => selectedCategories.includes(cat));
    const matchSearch = searchQuery === "" ||
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.category.some((cat) => cat.toLowerCase().includes(searchQuery.toLowerCase())) ||
      article.cabang.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCabang && matchCategory && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / articlesPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedArticles = filteredArticles.slice((safePage - 1) * articlesPerPage, safePage * articlesPerPage);

  return {
    selectedCabang,
    selectedCategories,
    searchQuery,
    currentPage: safePage,
    articlesPerPage,
    filteredArticles,
    paginatedArticles,
    totalPages,
    handlers: {
      setCabang: (c: string) => { setSelectedCabang(c); setCurrentPage(1); },
      toggleCategory: (c: string) => { setSelectedCategories(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c]); setCurrentPage(1); },
      resetCategories: () => { setSelectedCategories([]); setCurrentPage(1); },
      setSearch: (q: string) => { setSearchQuery(q); setCurrentPage(1); },
      setPerPage: (n: number) => { setArticlesPerPage(n); setCurrentPage(1); },
      setPage: (p: number) => { if (p >= 1 && p <= totalPages) { setCurrentPage(p); articlesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); } },
      resetAll: () => { setSearchQuery(""); setSelectedCabang("Semua Cabang"); setSelectedCategories([]); setCurrentPage(1); },
    },
  };
};

export const useScrollToArticles = () => {
  const location = useLocation();
  const articlesRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (location.state?.scrollToSection === "articles" && articlesRef.current) {
      setTimeout(() => {
        articlesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, [location]);

  return articlesRef;
};
