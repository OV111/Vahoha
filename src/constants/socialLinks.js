import { Github, Linkedin } from "lucide-react";
import { FaXTwitter, FaMedium } from "react-icons/fa6";

const SOCIAL_LINKS = [
  {
    key: "githubLink",
    label: "GitHub",
    icon: Github,
    hover: "hover:text-gray-900 dark:hover:text-gray-100",
    filled: "text-gray-900 dark:text-white",
  },
  {
    key: "linkedinLink",
    label: "LinkedIn",
    icon: Linkedin,
    hover: "hover:text-blue-600 dark:hover:text-blue-400",
    filled: "text-[#0A66C2] dark:text-blue-400",
  },
  {
    key: "twitterLink",
    label: "X",
    icon: FaXTwitter,
    hover: "hover:text-gray-900 dark:hover:text-gray-100",
    filled: "text-gray-900 dark:text-white",
  },
  {
    key: "mediumLink",
    label: "Medium",
    icon: FaMedium,
    hover: "hover:text-gray-900 dark:hover:text-gray-100",
    filled: "text-gray-900 dark:text-white",
  },
];

export default SOCIAL_LINKS;
