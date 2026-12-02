import { listSupportConversations } from "@/actions/support";
import SupportConsole from "@/components/admin/SupportConsole";

export const metadata = { title: "Live Support, Admin" };

interface Props {
  searchParams: Promise<{ c?: string }>;
}

export default async function AdminSupportPage({ searchParams }: Props) {
  const { c } = await searchParams;
  const conversations = await listSupportConversations();

  const waitingForRep = conversations.filter((x) => x.status === "WAITING_FOR_REP").length;
  const unread = conversations.filter((x) => x.unread).length;

  return (
    <div>
      <div className="mb-8">
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">People</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900 flex items-center flex-wrap gap-3">
          Live Chat
          {waitingForRep > 0 && (
            <span className="align-middle text-[13px] tracking-widest uppercase font-semibold text-white bg-red-600 px-3 py-1 rounded-full animate-pulse">
              {waitingForRep} waiting for rep
            </span>
          )}
          {unread > 0 && (
            <span className="align-middle text-[13px] tracking-widest uppercase font-semibold text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
              {unread} unread
            </span>
          )}
        </h1>
        <p className="text-[14px] text-stone-500 mt-2">
          Every customer chat lands here from their first message. Accept a chat to take ownership; the
          customer sees you&apos;ve joined.
        </p>
      </div>

      <SupportConsole initial={conversations} initialOpenId={c} />
    </div>
  );
}
