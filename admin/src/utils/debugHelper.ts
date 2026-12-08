/**
 * Debug helper untuk React Booking Form
 * Diletakkan di src/utils/debugHelper.ts
 * Sends errors to backend for logging
 */

const sendErrorToBackend = (message: string, stack?: string, errorType: string = 'javascript') => {
    try {
        const errorPayload = {
            message,
            stack,
            url: window.location.href,
            user_agent: navigator.userAgent,
            timestamp: new Date().toISOString(),
            error_type: errorType,
        };

        fetch('/api/errors/log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(errorPayload),
        }).catch(() => {
            // Silent fail - don't break logging
        });
    } catch (e) {
        // Silent fail
    }
};

export const setupErrorLogging = () => {
    // Override console.error untuk menangkap React errors
    const originalError = console.error;
    console.error = (...args: any[]) => {
        // Log dengan format yang lebih jelas
        if (args[0]?.includes?.('minified React error')) {
            console.group('%c❌ React Error Terdeteksi', 'color: red; font-weight: bold;');
            console.log('%cFull Error:', 'color: red; font-weight: bold;', args);
            console.log('%cError Message:', 'color: red;', args[0]);
            if (args[1]) {
                console.log('%cError Args:', 'color: red;', args[1]);
            }
            console.groupEnd();

            // Send to backend
            sendErrorToBackend(args[0], args[1]?.toString(), 'react');

            // Coba decode error #130
            if (args[0]?.includes?.('#130')) {
                console.warn('%c⚠️ ERROR #130: Objects are not valid as React children', 'color: orange; font-weight: bold; font-size: 14px;');
                console.warn('This means somewhere you\'re trying to render an object, array, or promise directly in JSX.');
                console.warn('Common causes:');
                console.warn('- Rendering an object: {someObject}');
                console.warn('- Rendering an array: {arrayValue}');
                console.warn('- Rendering a Promise: {fetchPromise}');
            }
        } else {
            originalError(...args);
        }
    };

    // Setup global error handler
    window.addEventListener('error', (event) => {
        console.group('%c❌ Uncaught Error', 'color: red; font-weight: bold;');
        console.error('Error:', event.error);
        console.error('Message:', event.message);
        console.error('Filename:', event.filename);
        console.error('Line:', event.lineno);
        console.error('Column:', event.colno);
        console.groupEnd();

        // Send to backend
        const errorMessage = `${event.message} (${event.filename}:${event.lineno}:${event.colno})`;
        sendErrorToBackend(errorMessage, event.error?.stack, 'javascript');
    });
};

// Export utility untuk log object apa yang coba dirender
export const logRenderAttempt = (location: string, value: any) => {
    if (typeof value === 'object' && value !== null) {
        console.warn(`%c⚠️ Attempting to render object at ${location}:`, 'color: orange;', value);
    }
};
