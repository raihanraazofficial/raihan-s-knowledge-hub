import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
import { Loader2, DollarSign, RefreshCw, CreditCard } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface PaymentManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  enrollment: {
    enrollment_id: string;
    user_id: string;
    course_id: string;
    student_name: string;
    student_email: string;
    course_title: string;
    course_price: number;
    amount_paid: number;
    total_amount: number;
    payment_status: string;
    payment_type: string;
  };
}

export function PaymentManagementDialog({
  open,
  onOpenChange,
  enrollment,
}: PaymentManagementDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [action, setAction] = useState<'add_payment' | 'refund'>('add_payment');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');

  const remainingAmount = (enrollment.total_amount || enrollment.course_price) - (enrollment.amount_paid || 0);

  const updatePaymentMutation = useMutation({
    mutationFn: async () => {
      const parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        throw new Error('Please enter a valid amount');
      }

      let newAmountPaid: number;
      let newPaymentStatus: string;

      if (action === 'add_payment') {
        newAmountPaid = (enrollment.amount_paid || 0) + parsedAmount;
        if (newAmountPaid >= (enrollment.total_amount || enrollment.course_price)) {
          newPaymentStatus = 'full';
          newAmountPaid = enrollment.total_amount || enrollment.course_price;
        } else {
          newPaymentStatus = 'partial';
        }
      } else {
        // Refund
        newAmountPaid = Math.max(0, (enrollment.amount_paid || 0) - parsedAmount);
        newPaymentStatus = newAmountPaid === 0 ? 'refunded' : 'partial';
      }

      const { error } = await supabase
        .from('enrollments')
        .update({
          amount_paid: newAmountPaid,
          payment_status: newPaymentStatus,
        })
        .eq('id', enrollment.enrollment_id);

      if (error) throw error;

      // Send notification to student
      await supabase.functions.invoke('send-notification', {
        body: {
          type: 'payment_updated',
          to: enrollment.student_email,
          customerName: enrollment.student_name,
          productName: enrollment.course_title,
          courseName: enrollment.course_title,
          paymentStatus: newPaymentStatus,
          amountPaid: newAmountPaid,
          totalAmount: enrollment.total_amount || enrollment.course_price,
        },
      });

      return { newAmountPaid, newPaymentStatus };
    },
    onSuccess: ({ newAmountPaid, newPaymentStatus }) => {
      queryClient.invalidateQueries({ queryKey: ['teacher-enrollment-stats'] });
      toast({
        title: action === 'add_payment' ? 'Payment recorded' : 'Refund processed',
        description: `New balance: ৳${newAmountPaid.toLocaleString()} (${newPaymentStatus})`,
      });
      onOpenChange(false);
      setAmount('');
      setNotes('');
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to update payment',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case 'full':
        return <Badge className="bg-green-500">Full</Badge>;
      case 'partial':
        return <Badge className="bg-amber-500">Partial</Badge>;
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'refunded':
        return <Badge variant="destructive">Refunded</Badge>;
      case 'free':
        return <Badge className="bg-blue-500">Free</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Manage Payment
          </DialogTitle>
          <DialogDescription>
            Update payment for {enrollment.student_name}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current Status */}
          <div className="p-4 rounded-lg bg-muted/50 space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Course</span>
              <span className="font-medium">{enrollment.course_title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              {getPaymentStatusBadge(enrollment.payment_status)}
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Amount Paid</span>
              <span className="font-medium">৳{(enrollment.amount_paid || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Amount</span>
              <span className="font-medium">৳{(enrollment.total_amount || enrollment.course_price).toLocaleString()}</span>
            </div>
            {remainingAmount > 0 && (
              <div className="flex justify-between text-amber-600">
                <span>Remaining</span>
                <span className="font-medium">৳{remainingAmount.toLocaleString()}</span>
              </div>
            )}
          </div>

          {/* Action Selection */}
          <div className="space-y-2">
            <Label>Action</Label>
            <Select value={action} onValueChange={(v: 'add_payment' | 'refund') => setAction(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="add_payment">
                  <span className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    Add Payment
                  </span>
                </SelectItem>
                <SelectItem value="refund">
                  <span className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4" />
                    Process Refund
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Amount */}
          <div className="space-y-2">
            <Label htmlFor="amount">Amount (৳)</Label>
            <Input
              id="amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={action === 'add_payment' ? `Max: ${remainingAmount}` : `Max: ${enrollment.amount_paid}`}
              min={0}
              max={action === 'add_payment' ? remainingAmount : enrollment.amount_paid}
            />
            {action === 'add_payment' && remainingAmount > 0 && (
              <Button
                type="button"
                variant="link"
                size="sm"
                className="px-0 h-auto"
                onClick={() => setAmount(remainingAmount.toString())}
              >
                Fill remaining amount (৳{remainingAmount.toLocaleString()})
              </Button>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any notes about this transaction..."
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => updatePaymentMutation.mutate()}
            disabled={updatePaymentMutation.isPending || !amount}
            variant={action === 'refund' ? 'destructive' : 'default'}
          >
            {updatePaymentMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : action === 'add_payment' ? (
              <>
                <DollarSign className="h-4 w-4 mr-2" />
                Add Payment
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Process Refund
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
