import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="footer" id="footer">
      <div className="container footer__inner">
        <div className="footer__identity">
          <Link className="footer__brand" to="/">Shruti Pagare<span>.</span></Link>
          <p>AI &amp; Data Analytics Developer</p>
        </div>
        <div className="footer__socials" aria-label="Social profiles">
          <span>GitHub <small>link to be added</small></span>
          <span>LinkedIn <small>link to be added</small></span>
        </div>
        <div className="footer__end">
          <p>© {new Date().getFullYear()} Shruti Pagare</p>
          <a className="footer__top" href="#top">
            Back to top <ArrowUpRight aria-hidden="true" size={14} />
          </a>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
