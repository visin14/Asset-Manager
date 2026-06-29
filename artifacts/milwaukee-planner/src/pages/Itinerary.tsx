import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useGetTrip } from "@workspace/api-client-react";
import {
  Send, Loader2, RefreshCw, MapPin, Clock, Users,
  Wallet, Zap, ArrowLeft, ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const BUDGET_LABELS: Record<string, string> = {
  budget: "Budget-friendly",
  moderate: "Moderate",
  luxury: "Luxury",
};

const PACE_LABELS: Record<string, string> = {
  relaxed: "Relaxed",
  balanced: "Balanced",
  packed: "Packed",
};

function TypingCursor() {
  return (
    <span className="inline-block w-0.5 h-4 bg-primary ml-0.5 animate-pulse align-middle" />
  );
}

function TripHeader({
  trip,
  isGenerating,
  onRegenerate,
}: {
  trip: { name: string; days: number; budget: string; pace: string; travelers: number; groupType: string };
  isGenerating: boolean;
  onRegenerate: () => void;
}) {
  const [, setLocation] = useLocation();
  return (
    <div className="border-b bg-background/95 backdrop-blur sticky top-0 z-10 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 mt-0.5"
            onClick={() => setLocation("/trips")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-2xl font-serif font-bold text-primary truncate">{trip.name}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <Badge variant="secondary" className="gap-1 font-normal">
                <Clock className="h-3 w-3" />
                {trip.days} {trip.days === 1 ? "Day" : "Days"}
              </Badge>
              <Badge variant="secondary" className="gap-1 font-normal">
                <Wallet className="h-3 w-3" />
                {BUDGET_LABELS[trip.budget] ?? trip.budget}
              </Badge>
              <Badge variant="secondary" className="gap-1 font-normal">
                <Zap className="h-3 w-3" />
                {PACE_LABELS[trip.pace] ?? trip.pace}
              </Badge>
              <Badge variant="secondary" className="gap-1 font-normal">
                <Users className="h-3 w-3" />
                {trip.travelers} {trip.groupType}
              </Badge>
            </div>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onRegenerate}
          disabled={isGenerating}
          className="shrink-0 gap-2"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isGenerating ? "animate-spin" : ""}`} />
          Regenerate
        </Button>
      </div>
    </div>
  );
}

function GeneratingSkeleton() {
  return (
    <div className="space-y-10 animate-pulse">
      {[1, 2].map((day) => (
        <div key={day} className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20" />
            <div className="h-6 w-40 bg-muted rounded" />
          </div>
          <div className="pl-14 space-y-3">
            <div className="h-4 bg-muted rounded w-full" />
            <div className="h-4 bg-muted rounded w-5/6" />
            <div className="h-4 bg-muted rounded w-4/6" />
            <div className="mt-4 h-4 bg-muted rounded w-full" />
            <div className="h-4 bg-muted rounded w-3/4" />
          </div>
        </div>
      ))}
      <div className="flex items-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <p className="font-serif text-base">Crafting your perfect Milwaukee experience…</p>
      </div>
    </div>
  );
}

function ItineraryContent({ content, isStreaming }: { content: string; isStreaming: boolean }) {
  return (
    <div className="prose prose-slate dark:prose-invert max-w-none
      prose-headings:font-serif
      prose-h1:text-3xl prose-h1:font-bold prose-h1:text-primary prose-h1:border-b prose-h1:border-border prose-h1:pb-3 prose-h1:mb-6
      prose-h2:text-xl prose-h2:font-bold prose-h2:text-foreground prose-h2:mt-10 prose-h2:mb-4
      prose-h2:flex prose-h2:items-center prose-h2:gap-2
      prose-h3:text-base prose-h3:font-semibold prose-h3:text-primary/80 prose-h3:mt-6 prose-h3:mb-2
      prose-p:text-foreground/85 prose-p:leading-relaxed prose-p:my-2
      prose-strong:text-foreground prose-strong:font-semibold
      prose-ul:my-3 prose-li:my-1 prose-li:text-foreground/80
      prose-hr:border-border prose-hr:my-8
    ">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2({ children }) {
            const text = String(children);
            const dayMatch = text.match(/day\s*(\d+)/i);
            if (dayMatch) {
              return (
                <div className="mt-10 mb-6 first:mt-0">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-11 h-11 rounded-full bg-primary text-primary-foreground font-serif font-bold text-lg shrink-0 shadow-md">
                      {dayMatch[1]}
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-0.5">
                        Day {dayMatch[1]}
                      </p>
                      <h2 className="text-xl font-serif font-bold text-foreground m-0 leading-tight">
                        {text.replace(/day\s*\d+[:\s-]*/i, "").trim() || `Day ${dayMatch[1]}`}
                      </h2>
                    </div>
                  </div>
                  <div className="mt-4 ml-[60px] h-px bg-border" />
                </div>
              );
            }
            return (
              <h2 className="text-xl font-serif font-bold text-foreground mt-8 mb-4 pb-2 border-b border-border">
                {children}
              </h2>
            );
          },
          h3({ children }) {
            const text = String(children);
            const timeMatch = text.match(/^\d{1,2}:\d{2}/);
            if (timeMatch) {
              return (
                <div className="flex items-baseline gap-3 mt-5 mb-1">
                  <span className="text-xs font-mono font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded shrink-0">
                    {timeMatch[0]}
                  </span>
                  <h3 className="text-base font-semibold text-foreground m-0">
                    {text.replace(timeMatch[0], "").replace(/^[\s:–-]+/, "")}
                  </h3>
                </div>
              );
            }
            return <h3 className="text-base font-semibold text-primary/80 mt-5 mb-1">{children}</h3>;
          },
          li({ children }) {
            return (
              <li className="flex items-start gap-2 my-1.5 list-none">
                <ChevronRight className="h-3.5 w-3.5 text-primary/50 shrink-0 mt-1" />
                <span className="text-sm text-foreground/80 leading-relaxed">{children}</span>
              </li>
            );
          },
          ul({ children }) {
            return <ul className="space-y-1 my-3 pl-0">{children}</ul>;
          },
          strong({ children }) {
            return <strong className="font-semibold text-foreground">{children}</strong>;
          },
          p({ children }) {
            return <p className="text-sm text-foreground/80 leading-relaxed my-2">{children}</p>;
          },
          hr() {
            return <hr className="border-border my-8" />;
          },
        }}
      >
        {content}
      </ReactMarkdown>
      {isStreaming && <TypingCursor />}
    </div>
  );
}

function ChatSidebar({
  messages,
  input,
  onInputChange,
  onSubmit,
  isGenerating,
  isChatting,
}: {
  messages: ChatMessage[];
  input: string;
  onInputChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isGenerating: boolean;
  isChatting: boolean;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const suggestions = [
    "Add a brewery tour on day 2",
    "Make the pace more relaxed",
    "Suggest a vegetarian dinner",
    "Add a morning lakefront walk",
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-sm font-semibold">AI Concierge</span>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">Ask me to tweak your itinerary</p>
      </div>

      <ScrollArea className="flex-1 px-4 py-4">
        {messages.length === 0 ? (
          <div className="space-y-4">
            <div className="bg-muted/40 rounded-xl p-4 border border-border/50">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium mb-1">Your Milwaukee Concierge</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    I can swap restaurants, add activities, adjust the pace, or answer any questions about your trip.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Try asking:</p>
              <div className="flex flex-col gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => onInputChange(s)}
                    className="text-left text-xs px-3 py-2 rounded-lg border border-border hover:bg-muted/60 hover:border-primary/40 transition-colors text-foreground/70"
                  >
                    "{s}"
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                {msg.role === "assistant" && (
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mr-2 mt-0.5">
                    <MapPin className="h-3 w-3 text-primary" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-tr-sm"
                      : "bg-muted/60 border border-border/60 text-foreground rounded-tl-sm"
                  }`}
                >
                  {msg.content ? (
                    <div className="whitespace-pre-wrap text-xs leading-relaxed">{msg.content}</div>
                  ) : msg.role === "assistant" && isChatting && i === messages.length - 1 ? (
                    <div className="flex gap-1 items-center py-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </ScrollArea>

      <div className="p-3 border-t bg-background">
        <form onSubmit={onSubmit} className="flex flex-col gap-2">
          <Textarea
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder="Ask for changes to your itinerary…"
            disabled={isGenerating || isChatting}
            rows={2}
            className="text-sm resize-none min-h-0"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSubmit(e as any);
              }
            }}
          />
          <Button
            type="submit"
            size="sm"
            disabled={!input.trim() || isGenerating || isChatting}
            className="w-full gap-2 bg-primary"
          >
            {isChatting ? (
              <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Thinking…</>
            ) : (
              <><Send className="h-3.5 w-3.5" /> Send</>
            )}
          </Button>
        </form>
        <p className="text-[10px] text-muted-foreground text-center mt-2">Enter to send · Shift+Enter for newline</p>
      </div>
    </div>
  );
}

export default function Itinerary() {
  const params = useParams();
  const id = parseInt(params.id || "0");

  const { data: trip, isLoading: isLoadingTrip } = useGetTrip(id, {
    query: { enabled: !!id },
  });

  const [itinerary, setItinerary] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatting, setIsChatting] = useState(false);
  const hasStartedRef = useRef(false);

  useEffect(() => {
    if (trip && !hasStartedRef.current) {
      hasStartedRef.current = true;
      if (trip.itinerary) {
        setItinerary(trip.itinerary);
      } else {
        generateItinerary();
      }
    }
  }, [trip]);

  const generateItinerary = async () => {
    setIsGenerating(true);
    setItinerary("");
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/itinerary/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tripId: id }),
      });
      if (!response.body) throw new Error("No response body");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let full = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        for (const line of chunk.split("\n\n")) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.content) { full += data.content; setItinerary(full); }
          } catch {}
        }
      }
    } catch (err) {
      console.error("Generation failed:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = chatInput.trim();
    if (!msg || isChatting) return;
    setChatInput("");
    setChatMessages((prev) => [...prev, { role: "user", content: msg }]);
    setIsChatting(true);
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/itinerary/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tripId: id, message: msg, currentItinerary: itinerary }),
      });
      if (!response.body) throw new Error("No response body");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let aiText = "";
      let newItinerary = "";
      setChatMessages((prev) => [...prev, { role: "assistant", content: "" }]);
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        for (const line of decoder.decode(value).split("\n\n")) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.content) {
              aiText += data.content;
              newItinerary += data.content;
              setChatMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = { role: "assistant", content: aiText };
                return updated;
              });
            }
            if (data.done && newItinerary.includes("##") && newItinerary.length > 500) {
              setItinerary(newItinerary);
            }
          } catch {}
        }
      }
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I ran into an issue. Please try again." },
      ]);
    } finally {
      setIsChatting(false);
    }
  };

  if (isLoadingTrip) {
    return (
      <div className="h-[calc(100vh-4rem)] flex flex-col">
        <div className="border-b px-6 py-4">
          <Skeleton className="h-7 w-64 mb-2" />
          <div className="flex gap-2">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        </div>
        <div className="flex-1 flex gap-0 overflow-hidden">
          <div className="flex-1 p-8 space-y-6">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-5/6" />
            <Skeleton className="h-5 w-4/6" />
            <Skeleton className="h-32 w-full mt-8 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!trip) return (
    <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
      <p className="text-destructive font-serif text-lg">Trip not found.</p>
    </div>
  );

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] overflow-hidden">
      <TripHeader trip={trip} isGenerating={isGenerating} onRegenerate={() => { hasStartedRef.current = false; generateItinerary(); }} />

      <div className="flex-1 flex overflow-hidden">
        {/* Main itinerary panel */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto px-6 py-8 pb-16">
            {isGenerating && !itinerary ? (
              <GeneratingSkeleton />
            ) : (
              <ItineraryContent content={itinerary} isStreaming={isGenerating} />
            )}
          </div>
        </div>

        {/* Divider */}
        <Separator orientation="vertical" className="shrink-0" />

        {/* Chat sidebar */}
        <div className="w-[340px] shrink-0 flex flex-col overflow-hidden bg-background/50">
          <ChatSidebar
            messages={chatMessages}
            input={chatInput}
            onInputChange={setChatInput}
            onSubmit={handleChat}
            isGenerating={isGenerating}
            isChatting={isChatting}
          />
        </div>
      </div>
    </div>
  );
}
