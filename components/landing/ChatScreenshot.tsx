/** Phone screenshots styled like the chat apps people already use. All conversations are invented. */

/** [who sent it, text] — "day" is the date divider a chat app shows. The phone's owner is "me". */
export type Line = ["day" | "me" | "them", string];

export interface Chat {
  app: "instagram" | "whatsapp";
  name: string;
  /** Phone clock, "HH:MM". Message times count back from it. */
  time: string;
  status: string;
  lines: Line[];
}

function Icon({ d, className = "size-4" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const PHONE = "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z";
const VIDEO = "M3 7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm12 4 6-4v10l-6-4";
const CAMERA = "M4 8h3l2-3h6l2 3h3v11H4V8Zm8 2.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z";
const MIC = "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-7 8a7 7 0 0 0 14 0M12 18v3";
const IMAGE = "M4 4h16v16H4V4Zm0 12 5-5 5 5 2-2 4 4M15 8.5h.01";
const BACK = "M15 4 7 12l8 8";

function StatusBar({ time, className }: { time: string; className: string }) {
  return (
    <div aria-hidden="true" className={`relative flex h-9 shrink-0 items-center justify-between px-5 text-[10px] font-semibold ${className}`}>
      <span>{time}</span>
      <span className="absolute left-1/2 top-1.5 h-5 w-16 -translate-x-1/2 rounded-full bg-black" />
      <span className="flex items-center gap-1">
        <span className="flex items-end gap-px">
          {["h-1", "h-1.5", "h-2", "h-2.5"].map((h) => (
            <span key={h} className={`w-0.5 bg-current ${h}`} />
          ))}
        </span>
        <span className="h-2 w-4 rounded-[2px] border border-current p-px">
          <span className="block h-full w-1/2 bg-current" />
        </span>
      </span>
    </div>
  );
}

const Speaker = ({ who }: { who: string }) => <span className="sr-only">{who}: </span>;

const Face = ({ name, className }: { name: string; className: string }) => (
  <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-[#cfd4da] font-semibold text-white ${className}`}>
    {name.split(" ").pop()![0]}
  </span>
);

function Instagram({ chat }: { chat: Chat }) {
  return (
    <>
      <StatusBar time={chat.time} className="bg-white text-black" />
      <div className="flex shrink-0 items-center gap-2 border-b border-[#efefef] bg-white px-2.5 py-2 text-black">
        <Icon d={BACK} className="size-5" />
        <span aria-hidden="true" className="rounded-full bg-linear-to-tr from-[#feda75] via-[#d62976] to-[#962fbf] p-[2px]">
          <Face name={chat.name} className="size-7 border-2 border-white text-[11px]" />
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-xs font-semibold">{chat.name}</span>
          <span className="block text-[9px] text-[#737373]">Active today</span>
        </span>
        <Icon d={PHONE} />
        <Icon d={VIDEO} className="size-5" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-hidden bg-white px-2.5 py-2 text-[12.5px] leading-snug text-black">
        {chat.lines.map(([from, text], i) => {
          if (from === "day") return <p key={i} className="py-1 text-center text-[9px] font-medium uppercase text-[#737373]">{text}</p>;
          if (from === "me")
            return (
              <p key={i} className="max-w-[78%] self-end rounded-[18px] bg-linear-to-br from-[#a033ff] to-[#5a4cf5] px-3 py-1.5 text-white">
                <Speaker who="You" />
                {text}
              </p>
            );
          return (
            <div key={i} className="flex items-end gap-1.5">
              {/* The avatar shows once, beside the last message of a run. */}
              {chat.lines[i + 1]?.[0] === "them" ? <span className="size-5 shrink-0" /> : <Face name={chat.name} className="size-5 text-[9px]" />}
              <p className="max-w-[74%] rounded-[18px] bg-[#efefef] px-3 py-1.5">
                <Speaker who={chat.name} />
                {text}
              </p>
            </div>
          );
        })}
        <p className="text-right text-[9px] text-[#737373]">{chat.status}</p>
      </div>
      <div aria-hidden="true" className="shrink-0 bg-white px-2.5 pb-3 pt-1">
        <div className="flex items-center gap-2 rounded-full border border-[#dbdbdb] p-1 pr-3 text-black">
          <span className="grid size-7 place-items-center rounded-full bg-[#3797f0] text-white">
            <Icon d={CAMERA} />
          </span>
          <span className="flex-1 text-[11px] text-[#737373]">Message...</span>
          <Icon d={MIC} />
          <Icon d={IMAGE} />
        </div>
      </div>
    </>
  );
}

function Ticks({ read }: { read: boolean }) {
  return (
    <svg viewBox="0 0 18 11" className={`h-2.5 w-4 ${read ? "text-[#53bdeb]" : "text-[#8696a0]"}`} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="m1 6 3 3 7-8M7 8l1 1 8-8" />
    </svg>
  );
}

function WhatsApp({ chat }: { chat: Chat }) {
  const [hour, minute] = chat.time.split(":").map(Number);
  const messages = chat.lines.filter(([from]) => from !== "day").length;
  let sent = 0;
  return (
    <>
      <StatusBar time={chat.time} className="bg-[#008069] text-white" />
      <div className="flex shrink-0 items-center gap-2 bg-[#008069] px-2 py-2 text-white">
        <Icon d={BACK} className="size-5" />
        <Face name={chat.name} className="size-8 text-xs" />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[13px] font-semibold">{chat.name}</span>
          <span className="block text-[9px] text-white/80">{chat.status}</span>
        </span>
        <Icon d={VIDEO} className="size-5" />
        <Icon d={PHONE} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-hidden bg-[#efeae2] px-2.5 py-2 text-[12.5px] leading-snug text-[#111b21]">
        {chat.lines.map(([from, text], i) => {
          if (from === "day")
            return (
              <p key={i} className="my-0.5 self-center rounded-md bg-white px-2 py-0.5 text-[9px] font-medium uppercase text-[#54656f] shadow-sm">
                {text}
              </p>
            );
          const total = hour * 60 + minute - (messages - ++sent) * 2 - 1;
          const stamp = `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
          const me = from === "me";
          return (
            <p key={i} className={`max-w-[84%] rounded-lg px-2 py-1 shadow-sm ${me ? "self-end rounded-tr-none bg-[#d9fdd3]" : "self-start rounded-tl-none bg-white"}`}>
              <Speaker who={me ? "You" : chat.name} />
              {text}
              <span className="float-right ml-2 mt-1.5 flex items-center gap-0.5 text-[9px] text-[#667781]">
                {stamp}
                {me && <Ticks read={i < chat.lines.length - 1} />}
              </span>
            </p>
          );
        })}
      </div>
      <div aria-hidden="true" className="flex shrink-0 items-center gap-1.5 bg-[#efeae2] px-2 pb-3 pt-1">
        <div className="flex flex-1 items-center gap-2 rounded-full bg-white px-3 py-2 text-[#8696a0] shadow-sm">
          <span className="flex-1 text-[11px]">Message</span>
          <Icon d={CAMERA} />
        </div>
        <span className="grid size-9 place-items-center rounded-full bg-[#008069] text-white">
          <Icon d={MIC} />
        </span>
      </div>
    </>
  );
}

/** 250 x 502 px; callers scale it with CSS zoom. */
export function ChatScreenshot({ chat }: { chat: Chat }) {
  return (
    <div className="light-scope w-[250px] rounded-[2.4rem] bg-black p-1.5 text-left dark:ring-1 dark:ring-white/25">
      <div className="flex h-[490px] flex-col overflow-hidden rounded-[2rem] bg-white">
        {chat.app === "instagram" ? <Instagram chat={chat} /> : <WhatsApp chat={chat} />}
      </div>
    </div>
  );
}
