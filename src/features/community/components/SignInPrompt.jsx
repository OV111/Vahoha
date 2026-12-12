import { Link } from "react-router-dom";
import { DEVELOPER_SIGNUP_PATH } from "@/constants/site";
import { BUTTON, CARD } from "@/features/community/lib/styles";

const SignInPrompt = ({ text }) => (
  <div className={`${CARD} flex flex-col items-start gap-4`}>
    <p className="text-sm leading-6 text-[#A1A0AB]">{text}</p>
    <Link to={DEVELOPER_SIGNUP_PATH} className={BUTTON}>
      Join the community
    </Link>
  </div>
);

export default SignInPrompt;
