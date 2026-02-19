import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, Bot, User } from 'lucide-react';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

interface HelpChatbotDialogProps {
  isOpen: boolean;
  onClose: () => void;
  customerCareNumber: string;
}

export default function HelpChatbotDialog({ isOpen, onClose, customerCareNumber }: HelpChatbotDialogProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Hello! I\'m your V Ride Eazy support assistant. How can I help you today?',
      sender: 'bot',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');

  const getBotResponse = (userMessage: string): string => {
    const lowerMessage = userMessage.toLowerCase();

    // Ride booking intent
    if (lowerMessage.includes('book') || lowerMessage.includes('ride') || lowerMessage.includes('trip')) {
      return 'To book a ride:\n1. Select your pickup location on the map\n2. Choose your drop-off destination\n3. Review the fare estimate\n4. Tap "Book Ride" to confirm\n\nYour ride will be automatically assigned to a nearby driver!';
    }

    // Payment methods intent
    if (lowerMessage.includes('payment') || lowerMessage.includes('pay') || lowerMessage.includes('upi') || lowerMessage.includes('crypto') || lowerMessage.includes('coin')) {
      return 'We accept three payment methods:\n• UPI - Pay using any UPI app\n• Crypto - Pay with cryptocurrency\n• V Coins - Use your V Coins balance\n\nYou can select your preferred method when completing payment after your trip.';
    }

    // Cancellation intent
    if (lowerMessage.includes('cancel') || lowerMessage.includes('refund')) {
      return 'To cancel a ride:\n1. Open your active ride panel\n2. Tap the cancel button\n3. Confirm cancellation\n\nNote: Cancellation charges may apply depending on when you cancel. Please check our cancellation policy for details.';
    }

    // Contact support intent
    if (lowerMessage.includes('contact') || lowerMessage.includes('support') || lowerMessage.includes('help') || lowerMessage.includes('call')) {
      return `For immediate assistance, please contact our 24/7 customer care:\n\n📞 ${customerCareNumber}\n\nOur support team is always ready to help you!`;
    }

    // Driver/vehicle info intent
    if (lowerMessage.includes('driver') || lowerMessage.includes('vehicle') || lowerMessage.includes('car')) {
      return 'Once a driver accepts your ride:\n• You\'ll see their vehicle number\n• Track their location in real-time on the map\n• View trip details in the active ride panel\n\nYour driver will arrive at your pickup location shortly!';
    }

    // Document verification intent
    if (lowerMessage.includes('document') || lowerMessage.includes('verify') || lowerMessage.includes('verification')) {
      return 'Document verification is required to use our services:\n\nFor Riders:\n• ID Proof\n• Profile Photo\n\nFor Drivers:\n• Driver License\n• Vehicle Registration (RC)\n• Profile Photo\n\nUpload your documents and our admin team will verify them within 24 hours.';
    }

    // Fallback response
    return `I'm here to help! You can ask me about:\n• Booking rides\n• Payment methods\n• Cancellation policy\n• Contacting support\n• Driver information\n• Document verification\n\nOr call our support team at ${customerCareNumber} for immediate assistance.`;
  };

  const handleSendMessage = () => {
    if (!inputValue.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputValue,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');

    // Simulate bot response delay
    setTimeout(() => {
      const botResponse: Message = {
        id: (Date.now() + 1).toString(),
        text: getBotResponse(inputValue),
        sender: 'bot',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botResponse]);
    }, 500);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg h-[600px] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-primary" />
            Help & Support Chat
          </DialogTitle>
          <DialogDescription>
            Ask me anything about V Ride Eazy services
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {message.sender === 'bot' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    message.sender === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  }`}
                >
                  <p className="whitespace-pre-wrap text-sm">{message.text}</p>
                  <p className="mt-1 text-xs opacity-70">
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                {message.sender === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary">
                    <User className="h-4 w-4 text-primary-foreground" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </ScrollArea>

        <div className="flex gap-2 pt-4 border-t">
          <Input
            placeholder="Type your message..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
          />
          <Button onClick={handleSendMessage} size="icon">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
