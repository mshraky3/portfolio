import { useRef, useState } from "react";
import { SITE } from "../../data/content";
import { sendNote, track } from "../../utils/api";
import "./Letter.css";

// The contact form, as a letter. `onSend(form, text, promise)` plays the trip and
// answers true only when the server has accepted the message.
export default function Letter({ onSend, stamp }) {
  const form = useRef(null);
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | sent | error

  async function submit(e) {
    e.preventDefault();
    if (state === "sending") return;
    setState("sending");
    document.activeElement?.blur();
    const text = message.trim();
    const sent = sendNote(text, reply.trim());
    sent.catch(() => {});
    if (await onSend(form.current, text, sent)) {
      setState("sent");
      setMessage("");
      track("contact", "note");
    } else setState("error");
  }

  return (
    <div className="lt" id="contact" data-state={state}>
      <form ref={form} onSubmit={submit} inert={state === "sent" || undefined} aria-labelledby="lt-title">
        <div className="lt-head">
          <h3 id="lt-title">Write to me, and watch it travel</h3>
          <img src={stamp} width="72" height="72" alt="" loading="lazy" />
        </div>
        <p className="lt-how">This sends a real email through the system below. You will see it pass every check on its way to my inbox.</p>
        <label>
          Your message
          <textarea name="message" rows={4} maxLength={5000} required value={message} onChange={(e) => (setMessage(e.target.value), state === "error" && setState("idle"))} />
        </label>
        <label>
          Your email or WhatsApp number
          <input name="reply" type="text" inputMode="email" autoComplete="email" maxLength={200} required pattern="^([^\s@]+@[^\s@]+\.[^\s@]+|\+?[0-9][0-9\s\-]{6,19})$" title="An email address or a phone number" value={reply} onChange={(e) => setReply(e.target.value)} />
        </label>
        <button className="w-btn" type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Sending" : "Send message"}
        </button>
      </form>
      <div className="lt-say" role="status">
        {state === "sent" ? (
          <>
            <p>Your message reached me. I usually reply the same day.</p>
            <button className="w-btn" data-quiet="" type="button" onClick={() => setState("idle")}>
              Write another
            </button>
          </>
        ) : null}
        {state === "error" ? (
          <p>
            That did not go through. Your text is still here: try again, or <a href={SITE.whatsapp}>use WhatsApp</a>.
          </p>
        ) : null}
      </div>
    </div>
  );
}
