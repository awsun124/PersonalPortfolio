import { useEffect, useRef, useState, type FormEvent } from "react";

const endpoint = "https://formsubmit.co/ajax/awsun1230@gmail.com";

export default function SongRecommendation({ onBack }: { onBack: () => void }) {
  const songRef = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  useEffect(() => { songRef.current?.focus({ preventScroll: true }); }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current) return;

    const fields = new FormData(event.currentTarget);
    const song = String(fields.get("Song and artist") ?? "").trim();
    const link = String(fields.get("Link") ?? "").trim();
    if (!song) {
      setError("Please enter a song and artist.");
      songRef.current?.focus();
      return;
    }

    submitting.current = true;
    setStatus("sending");
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          "Song and artist": song,
          ...(link ? { Link: link } : {}),
          _subject: "Song recommendation",
          _gotcha: fields.get("_gotcha"),
        }),
      });
      const result: { success?: boolean | string; message?: string } = await response.json();
      if (/activat|confirm your email/i.test(result.message ?? "")) {
        setError("Song recommendations are opening soon. Please try again later.");
        setStatus("idle");
        return;
      }
      if (!response.ok || (result.success !== true && result.success !== "true")) throw new Error("Submission failed");
      setStatus("sent");
    } catch {
      setError("Couldn’t send your recommendation. Try again in a moment.");
      setStatus("idle");
    } finally {
      submitting.current = false;
    }
  };

  return (
    <div className="headphones-form-body">
      {status === "sent" ? (
        <p role="status">Thanks, I’ll give it a listen.</p>
      ) : (
        <form className="headphones-form" onSubmit={submit}>
          <label>
            Song and artist
            <input ref={songRef} type="text" name="Song and artist" required maxLength={150} />
          </label>
          <label>
            <span>Song link <small>(optional)</small></span>
            <input type="url" name="Link" pattern="https?://.+" placeholder="https://…" maxLength={500} />
          </label>
          <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" hidden />
          {error && <p role="alert">{error}</p>}
          <button type="submit" className="headphones-send" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : "Send recommendation"}
          </button>
        </form>
      )}
      <button type="button" className="headphones-back" onClick={onBack}>Back to songs</button>
    </div>
  );
}
