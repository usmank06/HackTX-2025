import { useState } from 'react';
import { Send } from 'lucide-react';
import { Button } from './ui/button';

interface InitialInputProps {
  onSubmit: (message: string) => void;
  isLoading?: boolean;
}

export function InitialInput({ onSubmit, isLoading }: InitialInputProps) {
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !isLoading) {
      onSubmit(message.trim());
      setMessage('');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen">
      <form onSubmit={handleSubmit} className="w-full max-w-2xl px-6">
        <div className="relative">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="What would you like to explore?"
            disabled={isLoading}
            className="w-full px-6 py-4 pr-14 glass rounded-full border border-border/50 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent/50 placeholder:text-muted-foreground disabled:opacity-50"
            autoFocus
          />
          <Button
            type="submit"
            size="icon"
            disabled={!message.trim() || isLoading}
            className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-accent hover:bg-accent/90 text-white disabled:opacity-30"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}
