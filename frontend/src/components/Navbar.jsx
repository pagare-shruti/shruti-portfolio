import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const links = [
  { label: "Highlights", href: "/#highlights" },
  { label: "Projects", href: "/#projects" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/#contact" },
];

function Navbar() {
  const { pathname } = useLocation();
  const [activeSection, setActiveSection] = useState("highlights");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (pathname === "/about") {
      setActiveSection("about");
      return undefined;
    }

    const sections = links
      .filter(({ href }) => href.startsWith("/#"))
      .map(({ href }) => document.querySelector(href.slice(1)))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSections = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visibleSections[0]) setActiveSection(visibleSections[0].target.id);
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: [0, 0.1, 0.3, 0.6] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    document.body.classList.toggle("menu-open", menuOpen);
    return () => document.body.classList.remove("menu-open");
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <nav className="nav container" aria-label="Main navigation">
        <Link className="brand" to="/" onClick={closeMenu} aria-label="Shruti Pagare, home">
          <span className="brand__monogram" aria-hidden="true">SP</span>
          <span className="brand__name">Shruti Pagare</span>
        </Link>

        <button
          className="nav__toggle"
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>

        <div
          className={`nav__links${menuOpen ? " nav__links--open" : ""}`}
          id="primary-navigation"
        >
          {links.map(({ label, href }) => {
            const sectionId = href.split("#")[1] || "about";
            const isActive = pathname === "/about"
              ? href === "/about"
              : activeSection === sectionId;
            return href === "/about" ? (
              <Link
                className={`nav__link${isActive ? " nav__link--active" : ""}`}
                to={href}
                aria-current={isActive ? "page" : undefined}
                key={href}
                onClick={closeMenu}
              >
                {label}
              </Link>
            ) : (
              <a
                className={`nav__link${isActive ? " nav__link--active" : ""}`}
                href={pathname === "/" ? href.slice(1) : href}
                aria-current={isActive ? "location" : undefined}
                key={href}
                onClick={closeMenu}
              >
                {label}
              </a>
            );
          })}
        </div>
        <a className="nav__availability" href={pathname === "/" ? "#contact" : "/#contact"}>
          <span aria-hidden="true" />
          Get in touch
        </a>
      </nav>
    </header>
  );
}

export default Navbar;
