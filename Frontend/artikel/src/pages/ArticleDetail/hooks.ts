import { useEffect, useState } from "react";

export const useArticleScroll = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMainNavVisible, setIsMainNavVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setIsScrolled(currentScrollY > 5);

      if (currentScrollY === 0) {
        setIsMainNavVisible(true);
      } else if (currentScrollY > lastScrollY) {
        setIsMainNavVisible(false);
      } else {
        setIsMainNavVisible(true);
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  useEffect(() => {
    const mainNav = document.querySelector("#main-navbar") as HTMLElement | null;
    if (!mainNav) return;

    mainNav.style.transform = isMainNavVisible ? "translateY(0)" : "translateY(-100%)";
    mainNav.style.opacity = isMainNavVisible ? "1" : "0";
  }, [isMainNavVisible]);

  return { isScrolled, isMainNavVisible };
};
