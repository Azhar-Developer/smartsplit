import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, User, Send, Paperclip, Sparkles, TrendingDown, PiggyBank, 
  MessageSquare, Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { askAssistant, ChatMessage } from '@/services/geminiService';

export default function AIAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: "Hello! I've analyzed your recent group trip to Lake Tahoe. Would you like me to generate a summary of who owes what?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = { role: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await askAssistant(input, messages);
      setMessages(prev => [...prev, { role: 'model', text: response }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'model', text: "I encountered an error. Please check your AI configuration." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-160px)] max-w-5xl mx-auto space-y-8">
      {/* Header Overlay */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-primary">
          <Sparkles className="w-5 h-5 fill-primary" />
          <span className="text-[10px] font-bold uppercase tracking-[0.2em]">AI Insights Layer</span>
        </div>
        <h1 className="text-4xl font-bold text-on-background">
          How can I help with your <span className="text-primary italic">expenses</span> today?
        </h1>
      </div>

      {/* Chat Container */}
      <div className="flex-1 glass-card rounded-3xl shadow-xl flex flex-col overflow-hidden border border-outline-variant/30 relative ai-glow">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 flex flex-col gap-8 pb-20">
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={cn(
                  "flex gap-4 max-w-[85%]",
                  msg.role === 'user' ? "self-end flex-row-reverse" : ""
                )}
              >
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm border border-white/50",
                  msg.role === 'user' ? "bg-secondary-container" : "bg-primary-container"
                )}>
                  {msg.role === 'user' ? <User className="w-6 h-6 text-primary" /> : <Bot className="w-6 h-6 text-white" />}
                </div>
                <div className={cn(
                  "px-6 py-4 rounded-3xl shadow-sm leading-relaxed text-sm",
                  msg.role === 'user' ? "bg-primary text-white rounded-tr-none" : "bg-surface-container text-on-surface rounded-tl-none"
                )}>
                  {msg.text}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {isLoading && (
            <div className="flex items-center gap-3 ml-14 group transition-all">
              <div className="flex gap-1.5">
                {[0, 1, 2].map(i => (
                  <motion.div 
                    key={i}
                    animate={{ scale: [1, 1.2, 1], opacity: [0.3, 1, 0.3] }}
                    transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.2 }}
                    className="w-1.5 h-1.5 bg-primary-container rounded-full"
                  />
                ))}
              </div>
              <span className="text-[10px] font-bold text-secondary uppercase tracking-[0.1em]">AI is analyzing your finances...</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-8 bg-white border-t border-outline-variant/30">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="flex items-center gap-4 bg-surface-container-low rounded-full px-6 py-2 border border-transparent focus-within:border-primary/30 focus-within:bg-white transition-all shadow-inner"
          >
            <button type="button" className="text-secondary hover:text-primary transition-colors">
              <Paperclip className="w-5 h-5" />
            </button>
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask SplitSmart anything about your debts..."
              className="flex-1 bg-transparent border-none focus:ring-0 text-sm font-medium h-10 outline-none"
            />
            <button 
              disabled={isLoading || !input.trim()}
              className="disabled:opacity-50 bg-primary text-white w-10 h-10 rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-transform"
            >
              <Send className="w-4 h-4 fill-white" />
            </button>
          </form>
          <div className="flex gap-4 mt-4 px-6 text-[11px] font-bold">
            <button onClick={() => setInput("Who owes me money?")} className="text-primary hover:underline group flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" />
              "Who hasn't paid yet?"
            </button>
            <span className="text-outline-variant">•</span>
            <button onClick={() => setInput("Give me a summary of my monthly subscriptions.")} className="text-primary hover:underline group flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              "Summarize monthly rent"
            </button>
          </div>
        </div>
      </div>

      {/* Footer Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-sm border border-outline-variant/20 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-primary">
            <TrendingDown className="w-5 h-5" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Spending Trend</span>
          </div>
          <div>
            <h4 className="text-2xl font-bold text-on-surface">12% Decrease</h4>
            <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
              Your group social spending is lower this month compared to July.
            </p>
          </div>
        </div>
        <div className="md:col-span-2 bg-surface-container-lowest p-6 rounded-3xl shadow-sm border border-outline-variant/20 flex flex-col justify-between overflow-hidden relative">
          <div className="flex items-center gap-2 text-tertiary-container">
            <PiggyBank className="w-5 h-5" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Auto-Settle Suggestion</span>
          </div>
          <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-6 mt-4">
            <div className="max-w-md">
              <h4 className="text-2xl font-bold text-on-surface">Save $5.40 in fees</h4>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                I found a way to minimize transactions between Marco, Sarah, and you by combining 3 separate bills.
              </p>
            </div>
            <button className="bg-tertiary-container text-white px-8 py-3 rounded-full font-bold text-sm shadow-md hover:bg-tertiary transition-colors whitespace-nowrap">
              Apply Optimization
            </button>
          </div>
          <div className="absolute -right-4 -bottom-6 text-tertiary opacity-5 rotate-12">
            <TrendingDown className="w-32 h-32" />
          </div>
        </div>
      </div>
    </div>
  );
}
