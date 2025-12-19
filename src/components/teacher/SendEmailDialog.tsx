import { useState, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Mail, FileText } from 'lucide-react';

interface SendEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentEmail: string;
  studentName: string;
  courseName: string;
  progressPercent?: number;
}

// Predefined email templates
const defaultTemplates = [
  {
    id: 'welcome',
    name: 'Welcome Message',
    subject: 'Welcome to {{course_name}}!',
    body: `Dear {{student_name}},

Welcome to {{course_name}}! We're excited to have you join us.

This course will help you develop new skills and knowledge. Don't hesitate to reach out if you have any questions.

Best regards,
Your Instructor`,
  },
  {
    id: 'progress-check',
    name: 'Progress Check-in',
    subject: 'How are you doing in {{course_name}}?',
    body: `Dear {{student_name}},

I noticed you're at {{progress}}% progress in {{course_name}}. I wanted to check in and see how everything is going.

Is there anything I can help you with? Feel free to ask any questions you might have.

Keep up the great work!

Best regards,
Your Instructor`,
  },
  {
    id: 'encouragement',
    name: 'Encouragement',
    subject: 'Keep Going! You\'re doing great in {{course_name}}',
    body: `Dear {{student_name}},

I wanted to take a moment to encourage you to keep going with {{course_name}}.

You're currently at {{progress}}% completion. You're making great progress!

Remember, learning is a journey, not a race. Take your time and absorb the material.

Best regards,
Your Instructor`,
  },
  {
    id: 'completion-reminder',
    name: 'Completion Reminder',
    subject: 'You\'re almost there! Complete {{course_name}}',
    body: `Dear {{student_name}},

Great news! You're at {{progress}}% in {{course_name}} - so close to completion!

Take some time this week to finish the remaining lessons and earn your certificate.

You've got this!

Best regards,
Your Instructor`,
  },
  {
    id: 'custom',
    name: 'Custom Message',
    subject: 'Regarding: {{course_name}}',
    body: '',
  },
];

export function SendEmailDialog({
  open,
  onOpenChange,
  studentEmail,
  studentName,
  courseName,
  progressPercent = 0,
}: SendEmailDialogProps) {
  const { toast } = useToast();
  const [selectedTemplate, setSelectedTemplate] = useState<string>('custom');
  const [subject, setSubject] = useState(`Regarding: ${courseName}`);
  const [message, setMessage] = useState('');

  // Replace placeholders in text
  const replacePlaceholders = (text: string) => {
    return text
      .replace(/\{\{student_name\}\}/g, studentName)
      .replace(/\{\{course_name\}\}/g, courseName)
      .replace(/\{\{progress\}\}/g, String(Math.round(progressPercent)));
  };

  // Handle template selection
  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplate(templateId);
    const template = defaultTemplates.find(t => t.id === templateId);
    if (template) {
      setSubject(replacePlaceholders(template.subject));
      setMessage(replacePlaceholders(template.body));
    }
  };

  // Update placeholders when student/course info changes
  useEffect(() => {
    if (selectedTemplate !== 'custom') {
      const template = defaultTemplates.find(t => t.id === selectedTemplate);
      if (template) {
        setSubject(replacePlaceholders(template.subject));
        setMessage(replacePlaceholders(template.body));
      }
    }
  }, [studentName, courseName, progressPercent]);

  const sendEmailMutation = useMutation({
    mutationFn: async () => {
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #2563eb;">Message from Your Instructor</h1>
          <p>Dear ${studentName},</p>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0;"><strong>Course:</strong> ${courseName}</p>
            <p style="margin: 8px 0 0;"><strong>Your Progress:</strong> ${Math.round(progressPercent)}%</p>
          </div>
          <div style="margin: 20px 0; line-height: 1.6;">
            ${message.split('\n').map(line => `<p style="margin: 8px 0;">${line}</p>`).join('')}
          </div>
          <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
            Best regards,<br>
            Your Instructor
          </p>
        </div>
      `;

      const { error } = await supabase.functions.invoke('send-custom-email', {
        body: {
          to: studentEmail,
          subject,
          html,
        },
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: 'Email sent successfully!' });
      onOpenChange(false);
      setMessage('');
      setSelectedTemplate('custom');
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to send email',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Send Email to Student
          </DialogTitle>
          <DialogDescription>
            Send a custom email to {studentName} ({studentEmail})
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="template">Email Template</Label>
            <Select value={selectedTemplate} onValueChange={handleTemplateChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select a template" />
              </SelectTrigger>
              <SelectContent>
                {defaultTemplates.map((template) => (
                  <SelectItem key={template.id} value={template.id}>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      {template.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Templates use placeholders: {'{{student_name}}'}, {'{{course_name}}'}, {'{{progress}}'}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="subject">Subject</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message here..."
              rows={8}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => sendEmailMutation.mutate()}
            disabled={sendEmailMutation.isPending || !message.trim()}
          >
            {sendEmailMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Mail className="h-4 w-4 mr-2" />
                Send Email
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
