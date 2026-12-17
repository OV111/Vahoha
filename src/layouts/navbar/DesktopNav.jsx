import { NavLink, useLocation } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { findActiveNavPath, isNavLinkActive } from "@/utils/navigation";
import { NAV_LINKS_GUEST, TRACK_LINKS } from "@/constants/navbar";
import { useNavMenuItems } from "./useNavbar";
import NavGroupMenu from "./NavGroupMenu";
import "./mentorButton.css";

const MentorButton = ({ className = "" }) => (
  <NavLink
    to="/mentor"
    className={`mentor-pill flex items-center gap-1 px-2.5 py-0.5 font-semibold text-purple-200 focus-visible:ring-2 focus-visible:ring-purple-400 focus-visible:outline-none ${className}`}
  >
    <Sparkles size={13} className="text-purple-500" />
    Mentor
  </NavLink>
);

export default function DesktopNav({ auth, openDropdown, setOpenDropdown, closeDropdown, handleTriggerClick }) {
  const location = useLocation();
  const { isRecruiter, navGroups } = useNavMenuItems(auth);
  const activePath = findActiveNavPath(
    location.pathname,
    navGroups.flatMap((g) => [...g.items, ...(g.showTracks ? TRACK_LINKS : [])]),
  );

  return (
    // nav-guest must match the class index.html hides for returning users.
    <ul
      className={`hidden items-center gap-0.5 text-sm font-medium text-gray-100 md:flex ${auth ? "" : "nav-guest"}`}
    >
      {navGroups.map((group) => (
        <NavGroupMenu
          key={group.label}
          group={group}
          activePath={activePath}
          isOpen={openDropdown === group.label}
          onOpen={() => setOpenDropdown(group.label)}
          onClose={closeDropdown}
          onTriggerClick={handleTriggerClick(group.label)}
        />
      ))}

      {isRecruiter ? null : auth ? (
        <li className="px-1.5 py-1">
          <MentorButton />
        </li>
      ) : (
        NAV_LINKS_GUEST.map(({ label, to }) => (
          <li key={to} className="px-1.5 py-1 transition hover:text-purple-500">
            <NavLink
              to={to}
              className={({ isActive }) =>
                isNavLinkActive(to, location, isActive) ? "text-purple-500" : ""
              }
            >
              {label}
            </NavLink>
          </li>
        ))
      )}
    </ul>
  );
}
