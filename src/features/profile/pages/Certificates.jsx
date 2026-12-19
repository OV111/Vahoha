import { Link } from "react-router-dom";
import { Award, ExternalLink } from "lucide-react";
import PageShell from "@/features/profile/components/PageShell";
import useCachedResource from "@/hooks/useCachedResource";
import { capstoneApi } from "@/features/capstone/capstoneApi";
import { PROFILE_CERTIFICATES_COPY as COPY } from "@/constants/profileCertificates";

const fetchCertificates = () => capstoneApi.certificates();

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

function CertificateRow({ cert }) {
  return (
    <li className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-white/[0.02] sm:px-5">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/70">
        <Award size={20} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="truncate text-[15px] font-semibold text-white">{cert.track.title}</p>
          {cert.revoked && (
            <span className="rounded-md border border-red-500/30 bg-red-500/10 px-1.5 py-0.5 text-[11px] font-medium text-red-300">
              {COPY.revoked}
            </span>
          )}
        </div>
        <p className="mt-1 truncate text-sm text-white/60">{cert.project?.title}</p>
        <p className="mt-1 text-xs text-white/35">{COPY.issued(formatDate(cert.issuedAt))}</p>
      </div>
      <Link
        to={cert.verifyPath}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
      >
        {COPY.view}
        <ExternalLink size={14} aria-hidden="true" />
      </Link>
    </li>
  );
}

function Notice({ title, body, to, cta }) {
  return (
    <div className="flex flex-col items-start gap-2 px-5 py-10">
      <p className="text-base font-semibold text-white">{title}</p>
      {body && <p className="max-w-md text-sm text-white/50">{body}</p>}
      {to && (
        <Link to={to} className="mt-1 text-sm font-medium text-white/80 hover:text-white">
          {cta} →
        </Link>
      )}
    </div>
  );
}

export default function Certificates() {
  const { data, loading, error, refetch } = useCachedResource("capstone:certificates", fetchCertificates);

  return (
    <PageShell title={COPY.title} subtitle={COPY.subtitle}>
      <section className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-black">
        {loading && <p className="px-5 py-10 text-sm text-white/50">{COPY.loading}</p>}
        {!loading && error && !data && (
          <div role="alert" className="flex flex-col items-start gap-2 px-5 py-10">
            <p className="text-base font-semibold text-white">{COPY.errorTitle}</p>
            <p className="text-sm text-white/50">{error.message}</p>
            <button
              type="button"
              onClick={refetch}
              className="mt-1 cursor-pointer rounded-lg border border-white/10 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-white/5"
            >
              {COPY.retry}
            </button>
          </div>
        )}
        {data && data.length === 0 && <Notice {...COPY.empty} />}
        {data && data.length > 0 && (
          <ul className="divide-y divide-white/10">
            {data.map((cert) => (
              <CertificateRow key={cert.publicId} cert={cert} />
            ))}
          </ul>
        )}
      </section>
    </PageShell>
  );
}
