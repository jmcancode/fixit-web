import { Link } from 'react-router-dom';
import SectionLink from './SectionLink.jsx';
import { useContent } from '../lib/content.jsx';
import { YEAR, telHref } from '../lib/format.js';
import logo from '../assets/logo/logo.webp';
import '../styles/footer.css';

// xtm-construction.com's footer, with this site's pages.
export default function Footer() {
  const { config, plans } = useContent();
  const { phone, email } = config.support;
  const xtmHost = config.links.xtm.replace(/^https?:\/\//, '');

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <img src={logo} alt={config.operatedBy} width="240" height="189" loading="lazy" />
          <p>
            {config.brandName} is a home maintenance plan from {config.operatedBy}, general
            contracting for homes and businesses in San Antonio.
          </p>
        </div>

        <div className="footer-cols">
          <div className="footer-col">
            <h2 className="footer-heading">The plan</h2>
            <SectionLink hash="how">How it works</SectionLink>
            <SectionLink hash="covered">What&apos;s covered</SectionLink>
            <SectionLink hash="plans">Plans</SectionLink>
            <SectionLink hash="faq">FAQ</SectionLink>
          </div>
          <div className="footer-col">
            <h2 className="footer-heading">Contact</h2>
            <a href={telHref(phone)}>{phone}</a>
            <a href={`mailto:${email}`}>{email}</a>
            <span>San Antonio, TX</span>
          </div>
          <div className="footer-col">
            <h2 className="footer-heading">XTM Construction</h2>
            <a href={config.links.xtm} target="_blank" rel="noopener">
              {xtmHost}
            </a>
            <a href={`${config.links.xtm}/services`} target="_blank" rel="noopener">
              All services
            </a>
          </div>
        </div>
      </div>

      <nav className="container footer-legal" aria-label="Legal">
        <Link to="/terms">Plan terms</Link>
        <Link to="/privacy">Privacy policy</Link>
        <Link to="/delete-account">Delete account</Link>
        <span className="footer-disclaimer">{plans.disclaimer}</span>
      </nav>

      <div className="container footer-bar">
        <span>
          © {YEAR} {config.operatedBy}. All rights reserved.
        </span>
        <span>Licensed &amp; Insured · San Antonio, TX</span>
      </div>

      <div className="container footer-credit">
        <a href="https://bboycreative.com" target="_blank" rel="noreferrer">
          bboy creative № 0132
        </a>
      </div>
    </footer>
  );
}
