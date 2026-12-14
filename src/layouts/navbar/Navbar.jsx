import { useRef } from "react";
import { useMatches, useNavigate } from "react-router-dom";
import useAuthStore from "@/stores/useAuthStore";
import Wordmark from "@/layouts/Wordmark";
import DesktopNav from "./DesktopNav";
import NavSearch from "./NavSearch";
import AvatarMenu from "./AvatarMenu";
import MobileMenu from "./MobileMenu";
import { focusRing, GuestActions, AvatarPlaceholder } from "./NavShared";
import { useNavbarMenus, useNavbarHeightVar } from "./useNavbar";
import { SIGN_IN_PATH } from "@/constants/site";

const Navbar = () => {
  const navigate = useNavigate();
  const auth = useAuthStore((s) => s.auth);
  const sessionHint = useAuthStore((s) => s.sessionHint);
  const logout = useAuthStore((s) => s.logout);
  const authPending = !auth && sessionHint;
  const authLayout = auth || authPending;

  const navRef = useRef(null);
  useNavbarHeightVar(navRef);
  const menus = useNavbarMenus(auth);

  // Guests don't get search. authLayout (not auth) keeps the icon steady while a session restores.
  const hideOnRoute = useMatches().some((m) => m.handle?.hideSearch);
  const showSearch = Boolean(authLayout) && !hideOnRoute;

  const handleLogout = () => {
    logout();
    navigate(SIGN_IN_PATH);
  };

  return (
    <nav
      ref={navRef}
      className="sticky top-0 z-50 flex w-full items-center bg-black pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] text-white backdrop-blur-md lg:px-6"
    >
      {/* Soft bottom edge: content scrolling under the bar fades and blurs out
          instead of being cut by a hard line. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-full h-6 bg-gradient-to-b from-black to-transparent backdrop-blur-sm [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />
      <div className="flex-1">
        <Wordmark
          size="sm"
          look="text-[#E6E6E6] transition-transform duration-200 hover:scale-[1.03]"
          className="leading-6 md:text-[21px]"
        />
      </div>

      <DesktopNav
        auth={authLayout}
        openDropdown={menus.openDropdown}
        setOpenDropdown={menus.setOpenDropdown}
        closeDropdown={menus.closeDropdown}
        handleTriggerClick={menus.handleTriggerClick}
      />

      <div className="flex flex-1 items-center justify-end gap-1">
        {showSearch && (
          <NavSearch
            isOpen={menus.openDropdown === "search"}
            onOpen={() => menus.setOpenDropdown("search")}
            onClose={menus.closeDropdown}
            onTriggerClick={menus.handleTriggerClick("search")}
            value={menus.searchValue}
            onChange={menus.setSearchValue}
          />
        )}

        {authPending ? (
          <AvatarPlaceholder className="ml-1 hidden md:block" />
        ) : auth ? (
          <AvatarMenu
            isOpen={menus.openDropdown === "avatar"}
            onOpen={() => menus.setOpenDropdown("avatar")}
            onClose={menus.closeDropdown}
            onTriggerClick={menus.handleTriggerClick("avatar")}
            onLogout={handleLogout}
          />
        ) : (
          <GuestActions className="nav-guest ml-2 hidden md:flex" />
        )}

        <button
          onClick={() => menus.setIsMobileOpen((open) => !open)}
          aria-label={menus.isMobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={menus.isMobileOpen}
          aria-controls="mobile-menu"
          className={`-mr-2 flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-white/10 md:hidden ${focusRing}`}
        >
          <span className="relative block h-[7px] w-4" aria-hidden="true">
            {[
              menus.isMobileOpen ? "top-1/2 -translate-y-1/2 rotate-45" : "top-0",
              menus.isMobileOpen ? "top-1/2 -translate-y-1/2 -rotate-45" : "bottom-0",
            ].map((pos, i) => (
              <span
                key={i}
                className={`absolute left-0 block h-px w-full rounded-full bg-current transition-all duration-300 ${pos}`}
              />
            ))}
          </span>
        </button>
      </div>

      {menus.isMobileOpen && (
        <MobileMenu
          auth={auth}
          showSearch={showSearch}
          searchValue={menus.searchValue}
          onSearchChange={menus.setSearchValue}
          onClose={() => menus.setIsMobileOpen(false)}
          onLogout={handleLogout}
        />
      )}
    </nav>
  );
};

export default Navbar;
