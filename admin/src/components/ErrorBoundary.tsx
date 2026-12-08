import React from 'react';

/**
 * ErrorBoundary untuk menangkap React rendering errors
 * Memberikan error message yang lebih jelas daripada default minified error
 * Mengirim error details ke backend untuk logging
 */
class ErrorBoundary extends React.Component<
    { children: React.ReactNode },
    { hasError: boolean; error: Error | null; errorInfo: React.ErrorInfo | null }
> {
    constructor(props: { children: React.ReactNode }) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error: Error) {
        return { hasError: true };
    }

    private logErrorToBackend(error: Error, errorInfo: React.ErrorInfo) {
        try {
            const errorPayload = {
                message: error.toString(),
                stack: error.stack,
                component_stack: errorInfo.componentStack,
                url: window.location.href,
                user_agent: navigator.userAgent,
                timestamp: new Date().toISOString(),
                error_type: error.toString().includes('minified React error #130') ? 'react' : 'javascript',
                context: {
                    type: error.constructor.name,
                },
            };

            // Send to backend without blocking UI
            fetch('/api/errors/log', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(errorPayload),
            }).catch(err => console.error('Failed to log error to backend:', err));
        } catch (e) {
            console.error('Failed to prepare error log:', e);
        }
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        console.group('%c❌ ERROR BOUNDARY CAUGHT ERROR', 'color: red; font-weight: bold; font-size: 16px;');
        console.error('Error:', error);
        console.error('Component Stack:', errorInfo.componentStack);

        // Try to decode the error
        const errorMessage = error.toString();
        if (errorMessage.includes('minified React error #130')) {
            console.error('%c🔴 React Error #130: Objects are not valid as React children', 'color: red; font-weight: bold;');
            console.error('This happens when you try to render an object, array, or promise directly in JSX');
            console.error('Check the component stack above to find the problematic component');
        }

        console.groupEnd();
        this.setState({ error, errorInfo });

        // Send error to backend for logging
        this.logErrorToBackend(error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="border-l-4 border-destructive bg-destructive/5 dark:bg-destructive/10 rounded-r-lg p-5 m-4">
                    <h2 className="text-destructive font-semibold text-lg mt-0 flex items-center gap-2">
                        ❌ Something went wrong
                    </h2>
                    <details className="whitespace-pre-wrap overflow-auto bg-card border border-border rounded-lg p-4 mt-3">
                        <summary className="cursor-pointer font-semibold text-destructive text-sm">
                            Klik untuk melihat error details
                        </summary>
                        <div className="mt-3 text-xs font-mono space-y-3">
                            <div>
                                <span className="font-bold text-foreground">Error Message:</span>
                                <p className="text-destructive mt-1">{this.state.error?.toString()}</p>
                            </div>
                            <div>
                                <span className="font-bold text-foreground">Component Stack:</span>
                                <p className="text-muted-foreground whitespace-pre-wrap mt-1">
                                    {this.state.errorInfo?.componentStack}
                                </p>
                            </div>
                        </div>
                    </details>
                    <p className="text-sm text-muted-foreground mt-3">
                        ℹ️ Buka DevTools (F12) Console untuk melihat error details selengkapnya
                    </p>
                    <p className="text-sm text-muted-foreground">
                        📋 Error ini juga telah dikirim ke server untuk analysis lebih lanjut
                    </p>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
