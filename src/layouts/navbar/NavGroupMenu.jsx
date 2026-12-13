import { NavLink } from "react-router-dom";
import { ChevronDown, Lock } from "lucide-react";
import { TRACK_LINKS } from "@/constants/navbar";
import { navItemPath } from "@/utils/navigation";
import { focusRing, DropdownPanel } from "./navbarParts";

// Which motion each dropdown icon plays on hover (defined in index.css).
const ICON_MOTION = {
  Roadmaps: "sway", "Code Library": "wiggle", Blog: "wiggle", Challenges: "code",
  Tests: "hop", Labs: "hop", Mentor: "wiggle", Capstone: "launch", Team: "pulse",
  Progress: "rise", Candidates: "sway",
};

const itemClass = ({ isActive }) =>
  `group flex rounded-lg px-3 py-2 text-sm transition-colors ${
    isActive ? "text-purple-500" : "text-gray-200 hover:bg-white/5 hover:text-white"
  }`;

// Icon + label + one-line description: explains the product, not just links to it.
// `locked` (guests only): still shown, so guests see the whole product, but
// marked and sent to signup.
const RichItem = ({ label, to, icon: Icon, description, locked, isActive }) => (
  <NavLink
    to={to}
    data-motion-host
    className={itemClass({ isActive })}
    aria-label={locked ? `${label}: sign up to use` : undefined}
  >
    <span
      className={`mt-0.5 mr-3 flex shrink-0 transition-colors ${
        isActive ? "text-purple-500" : "text-gray-400 group-hover:text-white"
      }`}
    >
      <span data-motion={ICON_MOTION[label] ?? "pulse"} className="flex">
        <Icon size={17} strokeWidth={1.75} />
      </span>
    </span>
    <span>
      <span className="flex items-center gap-1.5 font-semibold">
        {label}
        {locked && <Lock size={11} className="text-gray-500" aria-hidden="true" />}
      </span>
      <span className="block text-xs leading-snug text-gray-500">{description}</span>
    </span>
  </NavLink>
);

const PlainItem = ({ label, to, isActive }) => (
  <NavLink to={to} className={itemClass({ isActive })}>
    {label}
  </NavLink>
);

const TrackItem = ({ label, to, trackIcon: Icon, isActive }) => (
  <NavLink to={to} className={`${itemClass({ isActive })} items-center gap-2.5 whitespace-nowrap py-1.5`}>
    {Icon && (
      <Icon
        size={15}
        strokeWidth={1.75}
        className={`shrink-0 transition-colors ${isActive ? "" : "text-gray-500 group-hover:text-white"}`}
      />
    )}
    {label}
  </NavLink>
);

// One desktop menu. Groups with a `to` (Learn/Practice/Build) get a label
// that is a real link plus a chevron button for keyboard and touch; groups
// without one (the guests' Tracks) are a single toggle button.
// `activePath` is decided once for the whole navbar (findActiveNavPath), so
// only one item, and one group, can be active at a time.
const NavGroupMenu = ({ group, activePath, isOpen, onOpen, onClose, onTriggerClick }) => {
  const id = `nav-menu-${group.label.toLowerCase()}`;
  const tracks = group.showTracks ? TRACK_LINKS : [];
  const isRich = group.items.some((item) => item.icon);

  const isItemActive = (item) => !item.locked && navItemPath(item) === activePath;
  const isActive = [...group.items, ...tracks].some(isItemActive);
  const labelColor = isActive || isOpen ? "text-purple-500" : "hover:text-purple-500";

  const chevron = (
    <ChevronDown
      size={13}
      className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
    />
  );
  const toggleProps = {
    onClick: onTriggerClick,
    "aria-haspopup": "menu",
    "aria-expanded": isOpen,
    "aria-controls": id,
  };

  return (
    <li className="relative px-1.5 py-1" onMouseEnter={onOpen} onMouseLeave={onClose}>
      {group.to ? (
        <span className={`flex items-center gap-0.5 transition ${labelColor}`}>
          <NavLink to={group.to} className={`rounded ${focusRing}`}>
            {group.label}
          </NavLink>
          <button
            {...toggleProps}
            aria-label={`Open ${group.label} menu`}
            className={`cursor-pointer rounded ${focusRing}`}
          >
            {chevron}
          </button>
        </span>
      ) : (
        <button
          {...toggleProps}
          className={`flex cursor-pointer items-center gap-1 rounded transition ${focusRing} ${labelColor}`}
        >
          {group.label}
          {chevron}
        </button>
      )}

      <DropdownPanel
        open={isOpen}
        id={id}
        className={`left-1/2 -translate-x-1/2 p-2 ${
          tracks.length ? "w-[32rem]" : isRich ? "w-72" : "w-40"
        }`}
      >
        <div className={tracks.length ? "grid grid-cols-[1fr_12rem] gap-2" : ""}>
          <ul>
            {group.items.map((item) => (
              <li key={item.label}>
                {isRich ? (
                  <RichItem {...item} isActive={isItemActive(item)} />
                ) : (
                  <PlainItem {...item} isActive={isItemActive(item)} />
                )}
              </li>
            ))}
          </ul>

          {tracks.length > 0 && (
            <div className="border-l border-white/10 pl-2">
              <p className="px-3 pt-2 pb-1 text-xs font-medium text-gray-500">
                Career tracks
              </p>
              <ul>
                {tracks.map((item) => (
                  <li key={item.to}>
                    <TrackItem {...item} isActive={isItemActive(item)} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </DropdownPanel>
    </li>
  );
};

export default NavGroupMenu;
