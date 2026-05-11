import { useState, useRef, useEffect } from "react";
import { Bot, Send, X, Minimize2, Loader2 } from "lucide-react";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Card } from "../../ui/card";
import { ScrollArea } from "../../ui/scroll-area";
import { Avatar } from "../../ui/avatar";
import { sendChatMessage } from "../../../lib/api";

interface Message {
  id: string;
  text: string;
  sender: "user" | "bot";
  timestamp: Date;
}

export function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: "1", text: "Hello! I'm your AI shopping assistant. How can I help you today?", sender: "bot", timestamp: new Date() },
  ]);
  const [inputValue, setInputValue] = useState("");
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) scrollContainer.scrollTop = scrollContainer.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: Message = { id: Date.now().toString(), text: inputValue, sender: "user", timestamp: new Date() };
    setMessages((prev) => [...prev, userMessage]);
    const messageText = inputValue;
    setInputValue("");
    setIsLoading(true);

    try {
      const response = await sendChatMessage(messageText);
      const botMessage: Message = { id: (Date.now() + 1).toString(), text: response, sender: "bot", timestamp: new Date() };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage: Message = { id: (Date.now() + 1).toString(), text: "Sorry, I'm having trouble connecting right now. Please try again later.", sender: "bot", timestamp: new Date() };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <Button onClick={() => setIsOpen(true)} className="fixed bottom-6 right-6 size-14 rounded-full shadow-lg z-50" size="icon">
        <Bot className="size-6" />
      </Button>
    );
  }

  return (
    <Card className={`fixed right-4 sm:right-6 w-[calc(100vw-2rem)] sm:w-96 shadow-2xl z-50 flex flex-col transition-all overflow-hidden ${isMinimized ? "bottom-4 sm:bottom-6 h-14" : "bottom-4 sm:bottom-6 h-[min(500px,calc(100vh-8rem))]"}`}>
      <div className="flex-shrink-0 flex items-center justify-between p-4 border-b bg-primary text-primary-foreground rounded-t-lg">
        <div className="flex items-center gap-2">
          <Bot className="size-5" />
          <span>AI Assistant</span>
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" className="size-8 text-primary-foreground hover:bg-primary-foreground/20" onClick={() => setIsMinimized(!isMinimized)}>
            <Minimize2 className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" className="size-8 text-primary-foreground hover:bg-primary-foreground/20" onClick={() => setIsOpen(false)}>
            <X className="size-4" />
          </Button>
        </div>
      </div>

      {!isMinimized && (
        <>
          <div className="flex-1 min-h-0 overflow-hidden">
            <ScrollArea className="h-full" ref={scrollAreaRef}>
              <div className="p-4 space-y-4">
                {messages.map((message) => (
                  <div key={message.id} className={`flex gap-2 ${message.sender === "user" ? "justify-end" : "justify-start"}`}>
                    {message.sender === "bot" && (
                      <Avatar className="size-8 bg-primary flex-shrink-0">
                        <Bot className="size-5 text-primary-foreground" />
                      </Avatar>
                    )}
                    <div className={`max-w-[80%] rounded-lg p-3 ${message.sender === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                      <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex gap-2 justify-start">
                    <Avatar className="size-8 bg-primary flex-shrink-0">
                      <Bot className="size-5 text-primary-foreground" />
                    </Avatar>
                    <div className="bg-muted rounded-lg p-3">
                      <Loader2 className="size-4 animate-spin" />
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>

          <div className="flex-shrink-0 p-4 border-t bg-background">
            <div className="flex gap-2">
              <Input placeholder="Type your message..." value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyPress={(e) => e.key === "Enter" && handleSend()} disabled={isLoading} />
              <Button onClick={handleSend} size="icon" disabled={isLoading}>
                {isLoading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              </Button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
