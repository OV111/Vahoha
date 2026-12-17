import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import useAuthStore from "@/stores/useAuthStore";
import useProfileStore from "@/stores/useProfileStore";
import { FEATURES } from "@/constants/features";
import {
  AVATAR_MENU_ITEMS,
  AVATAR_MENU_ITEMS_RECRUITER,
  NAV_GROUPS_AUTH,
  NAV_GROUPS_GUEST,
  NAV_GROUPS_RECRUITER,
} from "@/constants/navbar";

export function useNavbarMenus(auth) {
  const location = useLocation();
  const [openDropdown, setOpenDropdown] = useState(null);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  const closeDropdown = () => setOpenDropdown(null);

  const handleTriggerClick = (name) => (e) =>
    setOpenDropdown((current) => (e.detail === 0 && current === name ? null : name));

  useEffect(() => {
    setOpenDropdown(null);
    setIsMobileOpen(false);
    setSearchValue("");
  }, [location.key, auth]);

  useEffect(() => {
    if (!isMobileOpen && !openDropdown) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setIsMobileOpen(false);
      setOpenDropdown(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isMobileOpen, openDropdown]);

  useEffect(() => {
    if (!isMobileOpen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [isMobileOpen]);

  return {
    openDropdown,
    setOpenDropdown,
    closeDropdown,
    handleTriggerClick,
    isMobileOpen,
    setIsMobileOpen,
    searchValue,
    setSearchValue,
  };
}

export function useNavbarHeightVar(navRef) {
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const setVar = () =>
      document.documentElement.style.setProperty("--navbar-h", `${el.offsetHeight}px`);
    setVar();
    const observer = new ResizeObserver(setVar);
    observer.observe(el);
    return () => observer.disconnect();
  }, [navRef]);
}

export const useNavMenuItems = (auth) => {
  const storeAuth = useAuthStore((s) => s.auth);
  const role = useProfileStore((s) => s.user?.role);
  const isRecruiter = Boolean(FEATURES.hiring && storeAuth && role === "recruiter");

  return {
    isRecruiter,
    navGroups: isRecruiter ? NAV_GROUPS_RECRUITER : auth ? NAV_GROUPS_AUTH : NAV_GROUPS_GUEST,
    avatarItems: isRecruiter ? AVATAR_MENU_ITEMS_RECRUITER : AVATAR_MENU_ITEMS,
  };
};
