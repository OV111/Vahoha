import { Link } from "react-router-dom";

const FooterLinkColumn = ({ title, links, activeLink, className = "", twoColumns = false, mobileLimit = Infinity }) => (
  <nav aria-label={title} className={`flex flex-col gap-0 sm:gap-1 ${className}`}>
    <h2 className="mb-2 text-sm font-medium text-[#F7F7F8] sm:mb-3">{title}</h2>
    <div
      className={
        twoColumns ? "grid grid-cols-2 gap-x-6 sm:flex sm:flex-col sm:gap-1" : "flex flex-col sm:gap-1"
      }
    >
      {links.map((link, index) => (
        <Link
          key={link.title}
          to={link.to}
          aria-current={link === activeLink ? "page" : undefined}
          className={`items-center py-1 text-sm transition hover:text-purple-500 sm:py-0 ${
            index >= mobileLimit ? "hidden sm:flex" : "flex"
          } ${link === activeLink ? "text-purple-500" : "text-[#A1A0AB]"}`}
        >
          {link.title}
        </Link>
      ))}
    </div>
  </nav>
);

export default FooterLinkColumn;
