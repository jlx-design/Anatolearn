import { useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Brain, ImagePlus, Send, Sparkles, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { REGIONS } from '@/lib/anatomy';
import PageHeader from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Image } from '@/components/ui/image';

const SUGGESTIONS = [
  'What structures form the boundaries of the axilla?',
  'How do I distinguish the sternal end from the acromial end of the clavicle?',
  'What passes through the quadrangular space?',
  'What are the relations of the brachial artery?',
  'Which structures lie in the anatomical snuffbox?',
  'Explain the origin, insertion and action of pectoralis major.',
];

export default function AiTutor() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [region, setRegion] = useState('all');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const scrollRef = useRef(null);

  const scrollToEnd = () => {
    window.setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, 60);
  };

  const attach = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      setAttachment({ url: file_url, name: file.name });
    } catch {
      setError('The image could not be uploaded. Try a smaller file.');
    } finally {
      setUploading(false);
    }
  };

  const send = async (text) => {
    const question = (text ?? input).trim();
    if (!question || sending) return;
    setError('');
    setInput('');
    const history = messages.map((message) => ({ role: message.role, content: message.content }));
    setMessages((prev) => [...prev, { role: 'user', content: question, image: attachment?.url }]);
    setSending(true);
    scrollToEnd();
    try {
      const response = await base44.functions.invoke('askTutor', {
        question,
        history: history.slice(-8),
        region: region === 'all' ? '' : region,
        imageUrl: attachment?.url || '',
      });
      const answer = response?.data?.answer;
      if (!answer) throw new Error(response?.data?.error || 'No answer returned');
      setMessages((prev) => [...prev, { role: 'assistant', content: answer }]);
      setAttachment(null);
    } catch (sendError) {
      setError(sendError?.response?.data?.error || sendError.message || 'The tutor could not answer just now.');
    } finally {
      setSending(false);
      scrollToEnd();
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="AI anatomy tutor"
        title="Ask a clinical anatomist"
        description="Precise, terminology-first answers on applied anatomy, tied to your approved course notes. Attach a specimen or radiograph and ask what is visible — it will say when the image is not enough."
        actions={
          <Select value={region} onValueChange={setRegion}>
            <SelectTrigger className="h-9 w-full text-[13px] sm:w-[180px]">
              <SelectValue placeholder="All regions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All regions</SelectItem>
              {REGIONS.map((item) => (
                <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div className="flex min-h-[540px] flex-col overflow-hidden rounded-lg border border-border bg-card">
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {!messages.length ? (
              <div className="mx-auto max-w-md py-8 text-center">
                <div className="mx-auto mb-4 grid h-11 w-11 place-items-center rounded-full border border-border bg-secondary">
                  <Brain className="h-5 w-5 text-primary" strokeWidth={1.5} />
                </div>
                <p className="text-[14px] font-medium">What are you revising?</p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
                  Ask about boundaries, relations, courses, origins and insertions, or an image you are struggling with.
                </p>
                <div className="mt-5 grid gap-2 text-left">
                  {SUGGESTIONS.slice(0, 3).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => send(item)}
                      className="rounded-md border border-border px-3 py-2 text-left text-[12.5px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <div key={index} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                  <div
                    className={
                      message.role === 'user'
                        ? 'max-w-[85%] rounded-lg rounded-br-sm bg-primary px-3.5 py-2.5 text-[13px] leading-relaxed text-primary-foreground'
                        : 'max-w-[92%] rounded-lg rounded-bl-sm border border-border bg-background px-3.5 py-3 text-[13px] leading-relaxed'
                    }
                  >
                    {message.image ? (
                      <Image src={message.image} alt="Attached specimen" className="mb-2 max-h-48 w-auto rounded border border-border" fittingType="fit" />
                    ) : null}
                    {message.role === 'user' ? (
                      <p>{message.content}</p>
                    ) : (
                      <ReactMarkdown
                        components={{
                          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                          strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                          ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-4 last:mb-0">{children}</ul>,
                          ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-4 last:mb-0">{children}</ol>,
                          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                          h3: ({ children }) => <h3 className="mb-1.5 mt-3 text-[13.5px] font-semibold first:mt-0">{children}</h3>,
                          h4: ({ children }) => <h4 className="mb-1 mt-3 text-[13px] font-semibold first:mt-0">{children}</h4>,
                          code: ({ children }) => <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[11.5px]">{children}</code>,
                        }}
                      >
                        {message.content}
                      </ReactMarkdown>
                    )}
                  </div>
                </div>
              ))
            )}
            {sending ? (
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                <span className="h-3 w-3 animate-spin rounded-full border border-border border-t-primary" />
                Consulting the approved notes
              </div>
            ) : null}
            {error ? <p className="text-[12.5px] text-destructive">{error}</p> : null}
          </div>

          <div className="border-t border-border p-3 sm:p-4">
            {attachment ? (
              <div className="mb-2 flex items-center gap-2 rounded border border-border bg-secondary px-2 py-1.5">
                <Image src={attachment.url} alt="Attachment preview" className="h-8 w-8 rounded object-cover" />
                <span className="min-w-0 flex-1 truncate text-[11.5px] text-muted-foreground">{attachment.name}</span>
                <button type="button" onClick={() => setAttachment(null)} aria-label="Remove attachment">
                  <X className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </div>
            ) : null}
            <div className="flex items-end gap-2">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={attach} />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-9 w-9 shrink-0"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                aria-label="Attach an image"
              >
                <ImagePlus className="h-4 w-4" />
              </Button>
              <Textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    send();
                  }
                }}
                placeholder="Ask about a structure, a relation, or attach an image…"
                rows={1}
                className="min-h-[38px] resize-none text-[13px]"
              />
              <Button className="h-9 shrink-0 gap-1.5" onClick={() => send()} disabled={sending || uploading || !input.trim()}>
                <Send className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Ask</span>
              </Button>
            </div>
            <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
              Verify against your approved lecture notes before examination use
            </p>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="eyebrow mb-2">Try asking</p>
            <div className="space-y-1.5">
              {SUGGESTIONS.slice(3).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => send(item)}
                  className="block w-full rounded border border-border px-2.5 py-2 text-left text-[12px] leading-snug text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="eyebrow mb-1.5 flex items-center gap-1.5"><Sparkles className="h-3 w-3 text-primary" /> How it answers</p>
            <ul className="space-y-2 text-[11.5px] leading-relaxed text-muted-foreground">
              <li>Uses Terminologia Anatomica and your region selection.</li>
              <li>Refers to published course notes on file for this region.</li>
              <li>States uncertainty rather than inventing a structure.</li>
              <li>Explains why a wrong answer is wrong, then gives the right one.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
