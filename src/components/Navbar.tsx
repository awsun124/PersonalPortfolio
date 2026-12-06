import { useEffect, useState, type SVGProps } from "react";
import { Check, FolderOpen, House, Mail, Menu, Puzzle, Route, UserRound, X } from "lucide-react";
import { Link, useLocation, useOutletContext } from "react-router-dom";

import type { PackTheBagContext } from "@/components/home/PackTheBag";

function BasketballIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3v18M5.7 5.7c4 2 4 10.6 0 12.6m12.6-12.6c-4 2-4 10.6 0 12.6" />
    </svg>
  );
}

const lineupPath = "/courtside-lineup";
const navItems = [
  { label: "About", id: "about", icon: UserRound },
  { label: "Projects", id: "projects", icon: FolderOpen },
  { label: "Lineup game", id: "lineup-game", icon: BasketballIcon, path: lineupPath },
  { label: "Journey", id: "journey", icon: Route },
  { label: "Contact", id: "contact", icon: Mail },
];

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const location = useLocation();
  const { puzzle, puzzleSolved } = useOutletContext<PackTheBagContext>();

  useEffect(() => {
    setIsMenuOpen(false);
    if (location.pathname !== "/") {
      setActiveSection(location.pathname === lineupPath ? "lineup-game" : "projects");
      return;
    }

    if (location.hash === "#home") {
      window.scrollTo({ top: 0, behavior: "auto" });
    } else {
      const target = location.hash && document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView({ behavior: "auto" });
    }

    const updateSection = () => {
      let current = "";
      for (const { id, path } of navItems) {
        if (path) continue;
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= window.innerHeight * 0.45) current = id;
      }
      setActiveSection(current);
    };
    updateSection();
    window.addEventListener("scroll", updateSection, { passive: true });
    return () => window.removeEventListener("scroll", updateSection);
  }, [location.pathname, location.hash]);

  const links = navItems.map(({ label, id, icon: Icon, path }) => (
    <Link
      key={id}
      to={path ?? `/#${id}`}
      viewTransition={location.pathname !== (path ?? "/")}
      onClick={() => {
        setIsMenuOpen(false);
        if (!path && location.pathname === "/") document.getElementById(id)?.scrollIntoView({ behavior: "auto" });
      }}
      aria-current={activeSection === id ? (path ? "page" : "location") : undefined}
      className={`flex items-center gap-3 rounded-full px-5 py-4 text-base transition-colors ${activeSection === id ? "bg-accent/10 text-accent" : path ? "text-muted-foreground hover:bg-accent/10 hover:text-accent" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
    >
      <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />{label}
    </Link>
  ));

  const dailyPuzzle = (
    <button type="button" aria-haspopup="dialog" onClick={() => puzzle.current?.show()}
      className="flex w-full items-center gap-3 rounded-full px-5 py-4 text-left text-base text-muted-foreground transition-colors hover:bg-accent/10 hover:text-accent">
      {puzzleSolved
        ? <Check className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
        : <Puzzle className="h-5 w-5 shrink-0" aria-hidden="true" />}
      Daily puzzle{puzzleSolved && <span className="sr-only">, solved today</span>}
    </button>
  );

  return (
    <header className="sticky top-0 z-50 p-3 lg:fixed lg:top-1/2 lg:right-5 lg:-translate-y-1/2 lg:p-0">
      <nav aria-label="Main navigation" className="pill-nav flex items-center justify-between px-5 py-3 lg:flex-col lg:rounded-[2rem] lg:p-4 lg:gap-5">
        <Link to="/#home" viewTransition={location.pathname !== "/"} aria-label="Andy Sun, home" onClick={() => { setIsMenuOpen(false); if (location.pathname === "/") window.scrollTo({ top: 0, behavior: "auto" }); }} className="font-serif font-bold lg:py-3">
          <span className="lg:hidden">Andy Sun</span>
          <House className="hidden lg:block w-6 h-6" />
        </Link>
        <div className="hidden lg:flex flex-col gap-2 border-t border-border/60 pt-3">{links}{dailyPuzzle}</div>
        <button type="button" className="lg:hidden p-2" aria-label={isMenuOpen ? "Close menu" : "Open menu"} aria-expanded={isMenuOpen} aria-controls="mobile-navigation" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>
      {isMenuOpen && <nav id="mobile-navigation" aria-label="Mobile navigation" className="lg:hidden mt-2 p-3 rounded-2xl border border-border bg-popover shadow-sm">{links}{dailyPuzzle}</nav>}
    </header>
  );
};

export default Navbar;
