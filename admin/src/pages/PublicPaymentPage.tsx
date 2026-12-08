import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

declare global {
    interface Window {
        snap: any;
    }
}

interface PaymentDetails {
    invoice_id: number;
    snap_token: string;
    total_amount: number;
    invoice_no: string;
    invoice_data?: any;
}

import { useMidtrans } from '@/hooks/useMidtrans';

const PublicPaymentPage: React.FC = () => {
    const { isLoaded: midtransLoaded } = useMidtrans();
    const [searchParams] = useSearchParams();
    const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const invoiceId = searchParams.get('invoice_id');
    const token = searchParams.get('token');

    useEffect(() => {
        const initializePayment = async () => {
            try {
                if (!invoiceId || !token) {
                    setError('Invalid payment link - missing invoice ID or token');
                    setLoading(false);
                    return;
                }

                // Fetch invoice details using public API
                const response = await fetch(`/api/public/invoices/${invoiceId}`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                    },
                });

                if (!response.ok) {
                    throw new Error(`Failed to fetch invoice details: ${response.status}`);
                }

                const data = await response.json();
                console.log('Invoice API response:', data);

                // Handle different response formats
                const invoice = data.data?.invoice || data.invoice || data.data;

                if (!invoice || !invoice.id) {
                    throw new Error(`Invoice data not found in response: ${JSON.stringify(data)}`);
                }

                setPaymentDetails({
                    invoice_id: invoice.id,
                    snap_token: token,
                    total_amount: invoice.due_amount || invoice.total_price,
                    invoice_no: invoice.invoice_no,
                    invoice_data: invoice, // Store full invoice for modal
                });

                setLoading(false);
            } catch (err) {
                console.error('Error initializing payment:', err);
                setError(err instanceof Error ? err.message : 'Error initializing payment');
                setLoading(false);
            }
        };

        initializePayment();
    }, [invoiceId, token]);

    useEffect(() => {
        if (midtransLoaded && paymentDetails && !error) {
            openSnapModal(paymentDetails.snap_token, (paymentDetails as any).invoice_data);
        }
    }, [midtransLoaded, paymentDetails, error]);

    const openSnapModal = (snapToken: string, invoice: any) => {
        if (window.snap) {
            window.snap.pay(snapToken, {
                onSuccess: (result: any) => {
                    console.log('Payment successful:', result);
                    // Redirect to success page
                    window.location.href = `/payment-success?invoice_id=${invoice.id}&transaction_id=${result.transaction_id}`;
                },
                onPending: (result: any) => {
                    console.log('Payment pending:', result);
                },
                onError: (result: any) => {
                    console.error('Payment error:', result);
                    setError('Payment failed. Please try again.');
                },
                onClose: () => {
                    console.log('Payment modal closed');
                    setError('Payment cancelled');
                },
            });
        } else {
            console.error('Snap is not loaded');
            setError('Payment system not ready. Please try again.');
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading payment...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="bg-white rounded-lg shadow-md p-8 max-w-md">
                    <div className="text-red-600 text-center mb-4">
                        <svg className="w-12 h-12 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                        </svg>
                        <h1 className="text-xl font-bold">Payment Error</h1>
                    </div>
                    <p className="text-gray-600 text-center mb-6">{error}</p>
                    <a
                        href="/"
                        className="block w-full text-center bg-primary hover:bg-primary/90 text-white font-medium py-2 px-4 rounded"
                    >
                        Back to Home
                    </a>
                </div>
            </div>
        );
    }

    if (!paymentDetails) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <p className="text-gray-600">Payment details not available</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="bg-white rounded-lg shadow-md p-8 max-w-md">
                <h1 className="text-2xl font-bold mb-4">Payment Processing</h1>
                <div className="text-gray-600 mb-6">
                    <p className="mb-2">
                        <strong>Invoice:</strong> {paymentDetails.invoice_no}
                    </p>
                    <p className="mb-4">
                        <strong>Amount:</strong> Rp {paymentDetails.total_amount.toLocaleString('id-ID')}
                    </p>
                    <p className="text-sm text-gray-500">Opening Midtrans Snap payment modal...</p>
                </div>
                <button
                    onClick={() => {
                        window.location.reload();
                    }}
                    className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-4 rounded"
                >
                    Reload if Modal Not Opened
                </button>
            </div>
        </div>
    );
};

export default PublicPaymentPage;
