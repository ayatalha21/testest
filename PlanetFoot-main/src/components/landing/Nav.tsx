import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn, Calendar } from "lucide-react";

const links = [
  { href: "/#categories", label: "Catégories" },
  { href: "/#showreel", label: "Le complexe" },
  { href: "/#horaires", label: "Horaires & Tarifs" },
  { href: "/#regles", label: "Règles" },
];

export const Nav = () => {
  const [scrolled, setScrolled] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isHomePage = location.pathname === "/";

  // Re-check login state on every route change
  useEffect(() => {
    setIsLoggedIn(!!localStorage.getItem("userToken"));
  }, [location]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    const sectionId = href.replace("/#", "");

    if (isHomePage) {
      // Already on home, just scroll
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
    } else {
      // Navigate to home first, then scroll after render
      navigate("/");
      setTimeout(() => {
        const element = document.getElementById(sectionId);
        if (element) {
          element.scrollIntoView({ behavior: "smooth" });
        }
      }, 300);
    }
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ease-stadium ${
        scrolled || !isHomePage
          ? "bg-background/80 backdrop-blur-xl border-b border-border"
          : "bg-transparent"
      }`}
    >
      <nav className="container flex items-center justify-between h-20">
        <Link to="/" className="flex items-center gap-2 group">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-md bg-gradient-primary text-primary-foreground font-display text-xl shadow-neon transition-transform group-hover:scale-110">
            P
          </span>
          <span className="font-display text-2xl tracking-wide hidden sm:inline">
            PLANÈTE<span className="text-primary">.</span>FOOT
          </span>
        </Link>

        <ul className="hidden lg:flex items-center gap-8">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                onClick={(e) => handleLinkClick(e, l.href)}
                className="text-xs font-mono-pf uppercase text-muted-foreground hover:text-primary transition-colors tracking-widest"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          {!isLoggedIn ? (
            <Link to="/login">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-xs font-mono-pf uppercase tracking-widest hover:text-primary"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Connexion
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/my-reservations">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-xs font-mono-pf uppercase tracking-widest hover:text-primary"
                >
                  Mes réservations
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-xs font-mono-pf uppercase hover:text-destructive"
                onClick={() => {
                  localStorage.removeItem("userToken");
                  localStorage.removeItem("userData");
                  setIsLoggedIn(false);
                  navigate("/");
                }}
              >
                Déconnexion
              </Button>
            </>
          )}

          <Link to="/booking">
            <Button 
              variant="default" 
              size="sm" 
              className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-neon/20 px-6 font-bold uppercase tracking-wider h-11 rounded-full"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Réserver
            </Button>
          </Link>
        </div>
      </nav>
    </header>
  );
};