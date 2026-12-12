import { CARD } from "@/features/community/lib/styles";

const PageIntro = ({ section, title = section.title, body = section.body, action }) => {
  const Icon = section.icon;

  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-purple-500">
            <Icon size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight text-[#F7F7F8]">{title}</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-[#A1A0AB]">{body}</p>
          </div>
        </div>
        {action}
      </div>
    </section>
  );
};

export default PageIntro;
