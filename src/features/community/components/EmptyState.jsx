import { CARD } from "@/features/community/lib/styles";

const EmptyState = ({ title, text, children }) => (
  <div className={`${CARD} flex flex-col items-center gap-2 text-center`}>
    <p className="font-medium text-neutral-200">{title}</p>
    {text && <p className="text-sm text-neutral-500">{text}</p>}
    {children}
  </div>
);

export default EmptyState;
