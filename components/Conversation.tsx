import type { TraceEntry } from "@/lib/types";

type Block = { type: string; text?: string; id?: string; name?: string; input?: unknown; tool_use_id?: string; content?: unknown; is_error?: boolean };
const blocks = (content: unknown): Block[] => (typeof content === "string" ? [{ type: "text", text: content }] : (content as Block[]));

function BlockView({ b }: { b: Block }) {
  if (b.type === "text") return <p>{b.text}</p>;
  if (b.type === "tool_use")
    return <p><b>Asks for a tool</b> <span className="chip">{b.id}</span><code>{b.name}({JSON.stringify(b.input)})</code></p>;
  if (b.type === "tool_result")
    return <p className={b.is_error ? "bad" : ""}><b>{b.is_error ? "Tool error" : "Tool result"}</b> <span className="chip">{b.tool_use_id}</span>
      <code>{typeof b.content === "string" ? b.content : JSON.stringify(b.content)}</code></p>;
  return <code>{JSON.stringify(b)}</code>;
}

/** What your code sent on one side, what the model returned on the other. */
export function Conversation({ trace }: { trace: TraceEntry[] }) {
  return (
    <div className="lanes">
      <div className="lane-head"><span>Your code sends</span><span>The model returns</span></div>
      <ol>
        {trace.map((t, i) => {
          const before = trace[i - 1]?.request.messages.length ?? 0;
          const msgs = t.request.messages;
          const continues = before > 0 && msgs.length > before &&
            JSON.stringify(msgs.slice(0, before)) === JSON.stringify(trace[i - 1].request.messages);
          // The model's own reply was just shown on the other side, so count it as repeated.
          const skip = continues ? (msgs[before]?.role === "assistant" ? before + 1 : before) : 0;
          return (
            <li key={i}>
              <div className="msg sent">
                {t.request.system && !continues && <p className="note">System: {t.request.system}</p>}
                {skip > 0 && <p className="note">{skip === 1 ? "1 earlier message" : `${skip} earlier messages`} sent again</p>}
                {msgs.slice(skip).map((m, j) => (
                  <div key={j}>{m.role === "assistant" && <p className="note">Earlier reply, sent again:</p>}{blocks(m.content).map((b, k) => <BlockView key={k} b={b} />)}</div>
                ))}
                <p className="note">{t.request.tools.length ? `Tools offered: ${t.request.tools.map((x) => x.name).join(", ")}. ` : "No tools offered. "}{t.response.usage.input_tokens} tokens</p>
              </div>
              <div className="msg got">
                {blocks(t.response.content).map((b, k) => <BlockView key={k} b={b} />)}
                <p className="note">stop_reason: {t.response.stop_reason}. {t.response.usage.output_tokens} tokens</p>
              </div>
            </li>
          );
        })}
      </ol>
      <details><summary>Raw JSON</summary><pre tabIndex={0}>{JSON.stringify(trace, null, 2)}</pre></details>
    </div>
  );
}
