import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { HelpCircle, MessageCircle, Phone } from 'lucide-react';
import { useGetCustomerCareNumber } from '../../hooks/useQueries';
import HelpChatbotDialog from '../HelpChatbotDialog';

export default function HelpSection() {
  const { data: customerCareNumber } = useGetCustomerCareNumber();
  const [chatOpen, setChatOpen] = useState(false);

  const faqs = [
    {
      question: 'How do I book a ride?',
      answer: 'Select your pickup and drop-off locations on the map, then tap "Book Ride" to confirm.',
    },
    {
      question: 'What payment methods are accepted?',
      answer: 'We accept UPI, Crypto, and V Coins for all transactions.',
    },
    {
      question: 'How do I contact my driver?',
      answer: 'Once a driver is assigned, you can view their vehicle number in the active ride panel.',
    },
    {
      question: 'What if I need to cancel my ride?',
      answer: 'You can cancel your ride from the active ride panel. Cancellation charges may apply.',
    },
  ];

  const handleCall = () => {
    window.location.href = `tel:${customerCareNumber}`;
  };

  return (
    <div className="container mx-auto max-w-4xl p-6 space-y-6">
      <h1 className="text-3xl font-bold">Help & Support</h1>
      
      {/* Customer Care Card */}
      <Card className="border-primary/50 bg-primary/5">
        <CardContent className="flex items-center gap-4 p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/20">
            <Phone className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-lg">Customer Care</h3>
            <p className="text-2xl font-bold text-primary">{customerCareNumber}</p>
            <p className="text-sm text-muted-foreground">24/7 Support Available</p>
          </div>
          <Button onClick={handleCall} size="lg">
            <Phone className="mr-2 h-4 w-4" />
            Call Now
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <MessageCircle className="h-8 w-8 text-primary" />
            <div className="flex-1">
              <h3 className="font-semibold">Chat Support</h3>
              <p className="text-sm text-muted-foreground">Get instant help</p>
            </div>
            <Button onClick={() => setChatOpen(true)}>Chat</Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <Phone className="h-8 w-8 text-primary" />
            <div className="flex-1">
              <h3 className="font-semibold">Emergency Support</h3>
              <p className="text-sm text-muted-foreground">Urgent assistance</p>
            </div>
            <Button variant="destructive" onClick={handleCall}>
              Call
            </Button>
          </CardContent>
        </Card>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5" />
            Frequently Asked Questions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`}>
                <AccordionTrigger>{faq.question}</AccordionTrigger>
                <AccordionContent>{faq.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>

      <HelpChatbotDialog 
        isOpen={chatOpen} 
        onClose={() => setChatOpen(false)} 
        customerCareNumber={customerCareNumber || '9550647496'}
      />
    </div>
  );
}
