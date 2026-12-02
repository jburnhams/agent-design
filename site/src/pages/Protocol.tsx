import { PageHeader, PropertyList, Status } from 'strata-react';
import { Chips, Section, Term } from '../components/bits';
import { Sequence } from '../components/Sequence';
import { D, byId, implTone } from '../data';

// "We use the latest MCP" says nothing. These are the three changes in the 2026-07-28 revision that alter how an
// unattended run behaves, each as before and after, then what Keel does about it and where that stands in code.
const feat = byId(D.features, 'FEAT-MCP-CLIENT')!;

function Change({ n, title, before, after, keel, refs, children }: { n: string; title: string; before: React.ReactNode; after: React.ReactNode; keel: React.ReactNode; refs: string[]; children?: React.ReactNode }) {
  return (
    <section className="mt-8 rounded-surface border border-border bg-card p-5">
      <h3 className="type-heading"><span className="tabular-nums text-muted-foreground">{n}</span> {title}</h3>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <figure><figcaption className="mb-2 text-sm font-medium text-muted-foreground">Before: 2025-11-25 and earlier</figcaption>{before}</figure>
        <figure><figcaption className="mb-2 text-sm font-medium">After: 2026-07-28</figcaption>{after}</figure>
      </div>
      <div className="mt-4 max-w-[75ch]"><p className="font-medium">What Keel does</p><div className="mt-1">{keel}</div>{children}<p className="mt-3 text-sm text-muted-foreground">Decisions: <Chips ids={refs} /></p></div>
    </section>
  );
}

export function Protocol() {
  return (
    <>
      <PageHeader title="MCP" scope="Tool protocol: the 2026-07-28 revision" finding={{ text: 'Keel is designed for the stateless revision. The client in strata-agent sends 2025-03-26 and has no code for elicitation or tasks.' }} />
      <p className="mt-4 max-w-[68ch]">Three changes in the revision of <Term id="mcp">MCP</Term> decide how an unattended run behaves: no sessions, input requests that are answered by calling again, and long jobs that return a handle. Each is shown below as before and after, with the rule Keel puts on it. Message names are schematic, taken from the research notes, not captured from a server.</p>
      <Change n="1" title="Stateless: no session, no handshake" refs={['DEC-KEEL-MCP-REVISION']}
        before={<Sequence title="Before: handshake then session" lanes={['Client', 'Server']} msgs={[{ from: 0, to: 1, text: 'initialize' }, { from: 1, to: 0, text: 'Mcp-Session-Id: abc', reply: true }, { from: 0, to: 1, text: 'tools/call + session id', hot: true }, { from: 1, to: 0, text: 'result', reply: true }]} />}
        after={<Sequence title="After: each call stands alone" lanes={['Client', 'Server']} msgs={[{ from: 0, to: 1, text: 'server/discover' }, { from: 1, to: 0, text: 'tools, extensions', reply: true }, { from: 0, to: 1, text: 'tools/call + client capabilities', hot: true }, { from: 1, to: 0, text: 'result', reply: true }]} />}
        keel={<p>State that must outlive a call travels as a handle the server hands out and the model passes back as an ordinary argument. Keel's own state (such as the read-before-edit cache) lives in the per-run tool process, so a retry never meets a session that no longer exists. Do not replace per-run servers with one shared server.</p>} />
      <Change n="2" title="Elicitation: the answer is a second call" refs={['DEC-KEEL-ELICITATION', 'DEC-KEEL-RESPONDER-REISSUE']}
        before={<Sequence title="Before: asked inside the open call" lanes={['Client', 'Server']} msgs={[{ from: 0, to: 1, text: 'tools/call' }, { from: 1, to: 0, text: 'elicitation request', reply: true, hot: true }, { from: 0, to: 1, text: 'answer' }, { from: 1, to: 0, text: 'result', reply: true }]} />}
        after={<Sequence title="After: input-required, then call again" lanes={['Client', 'Server']} msgs={[{ from: 0, to: 1, text: 'tools/call' }, { from: 1, to: 0, text: 'InputRequiredResult', reply: true }, { from: 0, to: 1, text: 'tools/call again + answers', hot: true }, { from: 1, to: 0, text: 'result', reply: true }]} />}
        keel={<><p>No one is watching, so the harness answers <code>cancel</code> straight away unless the deployment configures a responder for that server. The model never sees the request as something to answer.</p><p className="mt-2">Because the answer is a repeat of the call, whatever the server did before asking can happen twice. A responder may therefore answer only for a tool marked idempotent or read-only. Group settings win over the server's own annotations, which are not a trust boundary.</p></>} />
      <Change n="3" title="Tasks: a long job returns a handle" refs={['DEC-KEEL-TASK-HANDLES']}
        before={<p className="text-sm text-muted-foreground">No handle in the core protocol. The revision moves long-running work out of core into the <code>io.modelcontextprotocol/tasks</code> extension.</p>}
        after={<Sequence title="After: handle, poll, result" lanes={['Client', 'Server']} msgs={[{ from: 0, to: 1, text: 'tools/call' }, { from: 1, to: 0, text: 'task: taskId, ttl, poll interval', reply: true, hot: true }, { from: 0, to: 1, text: 'tasks/get' }, { from: 1, to: 0, text: 'working', reply: true }, { from: 0, to: 1, text: 'tasks/get' }, { from: 1, to: 0, text: 'result', reply: true }]} />}
        keel={<><p>The harness records the handle (server, tool, arguments digest, task id, TTL) and polls it. Calling the tool again could repeat the work, so it never does.</p><ul className="mt-2 list-disc pl-5"><li>Handle lost: the result is <code>outcome: unknown</code>, with a note not to report it done or failed.</li><li>Attempt died: the retry receives <code>pending_tasks</code> and follows each handle before redoing the step.</li><li>Handle expired: the stage stops as <code>expired_task_handle</code>, because nobody can check whether the job ran.</li></ul></>} />
      <Section title="Where this stands in code" lead="The decisions are accepted; the client predates them.">
        <PropertyList items={[
          { term: 'Protocol version sent', value: '2025-03-26 (the design says 2026-07-28)' },
          { term: 'Elicitation handling', value: 'not found in code' }, { term: 'Task handle following', value: 'not found in code' },
          { term: 'Feature record', value: <Status tone={implTone(feat.implementation) as any}>{`${feat.title}: ${feat.implementation}`}</Status> },
        ]} />
        <p className="mt-3 max-w-[68ch] text-sm text-muted-foreground">Also in the revision: sampling, roots and logging are deprecated with a twelve-month window, so nothing here relies on a server asking the client to run a model. Source: the research note on result transport (<Chips ids={['SRC-PROMPTS-TRANSPORT']} />). Whether an unattended run finishes more reliably under the stateless revision has not been measured.</p>
      </Section>
    </>
  );
}
