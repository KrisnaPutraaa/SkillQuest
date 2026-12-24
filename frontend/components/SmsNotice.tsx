import type { Sms } from "@/lib/api";

// A text message that lands on the player's phone during the chat. It is not part of the conversation:
// the character never sees it, and it is never sent to the AI.
export default function SmsNotice({ sms }: { sms: Sms }) {
  return (
    <div className="my-1 w-full max-w-md self-center border-2 border-ink bg-paper px-3.5 py-2.5 leading-snug">
      <p className="text-sm font-bold">New SMS from {sms.from}</p>
      <p className="mt-1 [overflow-wrap:anywhere]">{sms.text}</p>
    </div>
  );
}
