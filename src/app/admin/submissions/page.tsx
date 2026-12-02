import { db } from "@/lib/db";

export const metadata = { title: "Submissions, Admin" };

function fmt(d: Date) {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default async function AdminSubmissions() {
  const [contacts, consultations, subscribers] = await Promise.all([
    db.contactSubmission.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    db.consultationSubmission.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    db.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
  ]);

  return (
    <div className="space-y-12">
      <div>
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
          Inbox
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Submissions
        </h1>
      </div>

      {/* Contact inquiries */}
      <section>
        <h2 className="text-[12px] tracking-[0.22em] uppercase font-semibold text-stone-500 mb-4">
          Contact Inquiries{" "}
          <span className="text-stone-300">({contacts.length})</span>
        </h2>
        {contacts.length === 0 ? (
          <Empty />
        ) : (
          <div className="space-y-3">
            {contacts.map((c) => (
              <div key={c.id} className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <p className="text-[15px] font-semibold text-stone-900">{c.name}</p>
                    <p className="text-[13px] text-stone-500 mt-0.5">{c.email}</p>
                  </div>
                  <span className="text-[11px] text-stone-400 whitespace-nowrap mt-1">{fmt(c.createdAt)}</span>
                </div>
                {c.projectNature && (
                  <span className="inline-block text-[10px] tracking-widest uppercase font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full mb-3">
                    {c.projectNature}
                  </span>
                )}
                <p className="text-[14px] text-stone-600 leading-relaxed">{c.brief}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Consultation requests */}
      <section>
        <h2 className="text-[12px] tracking-[0.22em] uppercase font-semibold text-stone-500 mb-4">
          Consultation Requests{" "}
          <span className="text-stone-300">({consultations.length})</span>
        </h2>
        {consultations.length === 0 ? (
          <Empty />
        ) : (
          <div className="space-y-3">
            {consultations.map((c) => (
              <div key={c.id} className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <p className="text-[15px] font-semibold text-stone-900">{c.name}</p>
                    <p className="text-[13px] text-stone-500 mt-0.5">{c.email}</p>
                  </div>
                  <span className="text-[11px] text-stone-400 whitespace-nowrap mt-1">{fmt(c.createdAt)}</span>
                </div>
                {c.projectType && (
                  <span className="inline-block text-[10px] tracking-widest uppercase font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full mb-3">
                    {c.projectType}
                  </span>
                )}
                <p className="text-[14px] text-stone-600 leading-relaxed">{c.brief}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Newsletter subscribers */}
      <section>
        <h2 className="text-[12px] tracking-[0.22em] uppercase font-semibold text-stone-500 mb-4">
          Newsletter Subscribers{" "}
          <span className="text-stone-300">({subscribers.length})</span>
        </h2>
        {subscribers.length === 0 ? (
          <Empty />
        ) : (
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm flex flex-wrap gap-x-6 gap-y-3">
            {subscribers.map((s) => (
              <span key={s.id} className="text-[13px] text-stone-600 bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-full">
                {s.email}
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Empty() {
  return (
    <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
      <p className="text-[14px] text-stone-400">Nothing yet.</p>
    </div>
  );
}
