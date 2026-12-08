import React, { FC, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Mail, Loader2 } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { invoiceApiClient } from '../../../api/InvoiceApiClient';
import { InvoiceData } from '../../../types/invoice';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../../components/ui/dialog';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';

interface InvoiceActionsProps {
  invoiceData: InvoiceData | null;
  invoiceNo?: string;
  invoiceTexts?: any;
}

export const InvoiceActions: FC<InvoiceActionsProps> = ({ invoiceData, invoiceNo = 'invoice', invoiceTexts }) => {
  const navigate = useNavigate();
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailRecipient, setEmailRecipient] = useState(invoiceData?.customer_email || '');
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  if (!invoiceData?.id) {
    return null;
  }

  const handlePreviewInvoice = () => {
    if (!invoiceData?.id) return;
    navigate(`/admin/invoice/${invoiceData.id}/preview`);
  };

  const handleSendEmail = async () => {
    try {
      setIsSendingEmail(true);
      setErrorMessage('');

      if (!emailRecipient || !emailRecipient.includes('@')) {
        setErrorMessage('Please enter a valid email address');
        return;
      }

      const payload = {
        email: emailRecipient,
        customer_name: invoiceData.customer_name || invoiceData.guest_name || '',
        subject: `Invoice #${invoiceNo}`,
        cc: null,
        body: `Please find attached the invoice for your booking.`,
        attach_pdf: true,
        manual_pdf_base64: null,
      };
      await invoiceApiClient.sendInvoiceEmail(Number(invoiceData.id), payload);

      setSuccessMessage(`Invoice sent successfully to ${emailRecipient}`);
      setEmailDialogOpen(false);
      setEmailRecipient(invoiceData.customer_email || '');
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to send email';
      setErrorMessage(errorMsg);
      console.error('Send email error:', err);
      setTimeout(() => setErrorMessage(''), 5000);
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Messages */}
      {successMessage && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded text-sm">
          ✓ {successMessage}
        </div>
      )}
      {errorMessage && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
          ✕ {errorMessage}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2 flex-wrap">
        {/* Preview Invoice Button */}
        <Button
          onClick={handlePreviewInvoice}
          variant="outline"
          className="gap-2"
        >
          <Eye className="h-4 w-4" />
          Preview Invoice
        </Button>

        {/* Send Email Button */}
        <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="gap-2">
              <Mail className="h-4 w-4" />
              Send Email
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Send Invoice via Email</DialogTitle>
              <DialogDescription>
                Send invoice {invoiceNo} to the customer via email
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="email-recipient">Email Address</Label>
                <Input
                  id="email-recipient"
                  type="email"
                  placeholder="customer@example.com"
                  value={emailRecipient}
                  onChange={(e) => setEmailRecipient(e.target.value)}
                  disabled={isSendingEmail}
                />
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setEmailDialogOpen(false)}
                  disabled={isSendingEmail}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSendEmail}
                  disabled={isSendingEmail || !emailRecipient}
                  className="flex-1 gap-2"
                >
                  {isSendingEmail ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Mail className="h-4 w-4" />
                      Send
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default InvoiceActions;
