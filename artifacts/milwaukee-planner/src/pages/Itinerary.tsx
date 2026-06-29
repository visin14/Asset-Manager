import { useState, useEffect, useRef } from "react";
import { useParams } from "wouter";
import { useGetTrip } from "@workspace/api-client-react";
import { Send, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export default function Itinerary() {
  const params = useParams();
  const id = parseInt(params.id || "0");
  
  const { data: trip, isLoading: isLoadingTrip } = useGetTrip(id, {
    query: { enabled: !!id }
  });

  const [itinerary, setItinerary] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatting, setIsChatting] = useState(false);

  const itineraryRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Initial generation or load
  useEffect(() => {
    if (trip) {
      if (trip.itinerary) {
        setItinerary(trip.itinerary);
      } else if (!isGenerating && !itinerary) {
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
        body: JSON.stringify({ tripId: id })
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      
      let finalItinerary = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split("\n\n");
        
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.replace("data: ", ""));
              if (data.content) {
                finalItinerary += data.content;
                setItinerary(finalItinerary);
              }
              if (data.error) {
                console.error(data.error);
              }
            } catch (e) {
              console.error("Failed to parse chunk", e);
            }
          }
        }
      }
    } catch (error) {
      console.error("Generation failed:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatting) return;

    const userMsg = chatInput.trim();
    setChatInput("");
    setChatMessages(prev => [...prev, { role: "user", content: userMsg }]);
    setIsChatting(true);

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/itinerary/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          tripId: id,
          message: userMsg,
          currentItinerary: itinerary
        })
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      
      let aiResponse = "";
      let newItinerary = "";
      
      // Add empty assistant message
      setChatMessages(prev => [...prev, { role: "assistant", content: "" }]);

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split("\n\n");
        
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.replace("data: ", ""));
              
              if (data.content) {
                aiResponse += data.content;
                newItinerary += data.content;
                setChatMessages(prev => {
                  const newMsgs = [...prev];
                  newMsgs[newMsgs.length - 1].content = aiResponse;
                  return newMsgs;
                });
              }
              
              if (data.done && newItinerary.includes("##") && newItinerary.length > 500) {
                setItinerary(newItinerary);
              }
              
              if (data.error) {
                console.error(data.error);
              }
            } catch (e) {
              console.error("Failed to parse chunk", e);
            }
          }
        }
      }
    } catch (error) {
      console.error("Chat failed:", error);
      setChatMessages(prev => [...prev, { role: "assistant", content: "Sorry, I ran into an issue updating your itinerary." }]);
    } finally {
      setIsChatting(false);
    }
  };

  if (isLoadingTrip) {
    return (
      <div className="container mx-auto py-12 px-4 flex h-[calc(100vh-4rem)]">
        <div className="flex-1 pr-8">
          <Skeleton className="h-12 w-2/3 mb-8" />
          <div className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-64 w-full mt-8" />
          </div>
        </div>
      </div>
    );
  }

  if (!trip) return <div className="p-12 text-center text-destructive">Trip not found.</div>;

  return (
    <div className="container mx-auto py-8 px-4 flex flex-col lg:flex-row gap-8 h-[calc(100vh-4rem)] overflow-hidden">
      
      {/* Itinerary Main Content */}
      <div className="flex-1 overflow-y-auto pr-4 pb-12 custom-scrollbar" ref={itineraryRef}>
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-primary mb-4">{trip.name}</h1>
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground uppercase tracking-wider font-medium">
            <span>{trip.days} Days</span> •
            <span>{trip.budget} Budget</span> •
            <span>{trip.pace} Pace</span>
          </div>
        </div>

        {isGenerating && !itinerary ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
            <p className="font-serif text-xl animate-pulse">Crafting your perfect Milwaukee experience...</p>
          </div>
        ) : (
          <div className="prose prose-lg dark:prose-invert prose-headings:font-serif prose-headings:text-primary max-w-none prose-a:text-accent hover:prose-a:text-accent/80 prose-hr:border-border prose-p:leading-relaxed">
            {/* Simple markdown rendering since we don't have a full markdown component handy, just dangerouslySetInnerHTML for now with basic formatting */}
            <div dangerouslySetInnerHTML={{ 
              __html: itinerary
                .replace(/^### (.*$)/gim, '<h3>$1</h3>')
                .replace(/^## (.*$)/gim, '<h2>$1</h2>')
                .replace(/^# (.*$)/gim, '<h1>$1</h1>')
                .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
                .replace(/\*(.*)\*/gim, '<em>$1</em>')
                .replace(/\n/gim, '<br />')
            }} />
            
            {isGenerating && (
              <div className="flex items-center gap-2 mt-4 text-muted-foreground">
                <span className="animate-bounce">●</span>
                <span className="animate-bounce" style={{ animationDelay: "0.2s" }}>●</span>
                <span className="animate-bounce" style={{ animationDelay: "0.4s" }}>●</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* AI Chat Sidebar */}
      <Card className="w-full lg:w-[400px] flex flex-col h-full max-h-[800px] shadow-xl border-sidebar-border bg-sidebar shrink-0">
        <div className="p-4 border-b border-sidebar-border bg-sidebar-primary text-sidebar-primary-foreground flex justify-between items-center rounded-t-lg">
          <h3 className="font-serif font-bold text-lg">Concierge Chat</h3>
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-sidebar-primary-foreground hover:bg-white/20"
            onClick={generateItinerary}
            disabled={isGenerating || isChatting}
            title="Regenerate entirely"
          >
            <RefreshCw className={`h-4 w-4 ${isGenerating ? 'animate-spin' : ''}`} />
          </Button>
        </div>
        
        <ScrollArea className="flex-1 p-4 bg-sidebar/50">
          {chatMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground p-6 space-y-4">
              <p className="font-serif text-lg text-foreground">Want to make a change?</p>
              <p className="text-sm">Ask me to swap a restaurant, change the pace, or add a specific landmark.</p>
              <div className="flex flex-col gap-2 w-full mt-4">
                <Button variant="outline" size="sm" className="justify-start h-auto py-2 text-xs" onClick={() => setChatInput("Add a brewery tour tonight")}>
                  "Add a brewery tour tonight"
                </Button>
                <Button variant="outline" size="sm" className="justify-start h-auto py-2 text-xs" onClick={() => setChatInput("Make day 2 more relaxed")}>
                  "Make day 2 more relaxed"
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-3 rounded-lg text-sm ${
                    msg.role === 'user' 
                      ? 'bg-primary text-primary-foreground rounded-tr-none' 
                      : 'bg-card border shadow-sm rounded-tl-none'
                  }`}>
                    {msg.content || (msg.role === 'assistant' && isChatting && i === chatMessages.length - 1 ? (
                      <div className="flex gap-1">
                        <span className="animate-bounce">●</span>
                        <span className="animate-bounce" style={{ animationDelay: "0.2s" }}>●</span>
                        <span className="animate-bounce" style={{ animationDelay: "0.4s" }}>●</span>
                      </div>
                    ) : null)}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
          )}
        </ScrollArea>

        <div className="p-4 border-t bg-card rounded-b-lg">
          <form onSubmit={handleChat} className="flex gap-2">
            <Input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask for changes..."
              disabled={isGenerating || isChatting}
              className="flex-1"
            />
            <Button type="submit" disabled={!chatInput.trim() || isGenerating || isChatting} size="icon" className="shrink-0 bg-primary">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>

    </div>
  );
}
