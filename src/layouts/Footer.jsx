import { parsePath, useLocation } from "react-router-dom";
import Wordmark from "@/layouts/Wordmark";
import FooterLinkColumn from "./FooterLinkColumn";
import {
  AI_LINKS,
  CATEGORY_LINKS,
  COMPANY_LINKS,
  FOOTER_SOCIAL_LINKS,
  PRODUCT_LINKS,
} from "@/constants/footer";

// Product before AI Era, so on /roadmaps "Roadmaps" wins over "Voice exams".
const ALL_LINKS = [
  ...CATEGORY_LINKS,
  ...PRODUCT_LINKS,
  ...AI_LINKS,
  ...COMPANY_LINKS,
];

// One winner across every column: the longest path the URL sits under, with the
// same query and hash. So /labs/foundations lights Foundations, not Labs too.
const findActiveLink = ({ pathname, search, hash }) =>
  ALL_LINKS.reduce((best, link) => {
    const target = parsePath(link.to);
    const matches =
      (target.search ?? "") === search &&
      (target.hash ?? "") === hash &&
      (pathname === target.pathname ||
        pathname.startsWith(`${target.pathname}/`));
    if (!matches) return best;
    return !best || target.pathname.length > parsePath(best.to).pathname.length
      ? link
      : best;
  }, null);

const Footer = () => {
  const activeLink = findActiveLink(useLocation());

  return (
    <footer className="relative z-1 mt-16">
      <div className="px-5 pt-12 sm:px-8 sm:pt-16 lg:px-12">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 sm:gap-10 lg:grid-cols-[1.8fr_1fr_1.3fr_1fr_1fr]">
          <div className="col-span-2 flex flex-col items-start sm:col-span-4 lg:col-span-1">
            <Wordmark className="mb-4" />
            <p className="mb-6 max-w-sm text-sm leading-6 text-[#A1A0AB]">
              Learn it, prove it, get seen for it.
            </p>

            <h2 className="mb-2 text-sm font-medium text-[#F7F7F8] sm:mb-3">
              Follow us
            </h2>
            <div className="flex items-center gap-3">
              {FOOTER_SOCIAL_LINKS.map(({ label, href, Icon, size }) => (
                <a
                  key={label}
                  href={href}
                  target={href.startsWith("mailto:") ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="group flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 transition duration-200 hover:border-white/40 hover:bg-white/20"
                >
                  <Icon
                    size={size}
                    className="text-[#A1A0AB] transition group-hover:text-white"
                  />
                </a>
              ))}
            </div>
          </div>

          <FooterLinkColumn
            title="Topics"
            links={CATEGORY_LINKS}
            activeLink={activeLink}
            twoColumns
            mobileLimit={6}
            className="col-span-2 sm:col-span-1"
          />
          <FooterLinkColumn
            title="AI Era"
            links={AI_LINKS}
            activeLink={activeLink}
            className="max-sm:order-1"
          />
          <FooterLinkColumn
            title="Product"
            links={PRODUCT_LINKS}
            activeLink={activeLink}
            twoColumns
            className="col-span-2 sm:col-span-1"
          />
          <FooterLinkColumn
            title="Company"
            links={COMPANY_LINKS}
            activeLink={activeLink}
            className="max-sm:order-1"
          />
        </div>

        <div className="mx-auto mt-8 max-w-7xl border-t border-white/10 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-sm text-[#A1A0AB] sm:mt-12">
          <p>© {new Date().getFullYear()} Vahoha. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
