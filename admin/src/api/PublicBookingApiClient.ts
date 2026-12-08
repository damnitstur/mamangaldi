import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    'X-Public-Api-Key': import.meta.env.VITE_PUBLIC_API_KEY || 'pqoewqhequqhuejkas',
  },
});

export const publicBookingApi = {
  // Cancel Booking
  lookupCancelBooking: async (bookingCode: string) => {
    const response = await api.post('/cancel-booking/lookup', { booking_code: bookingCode });
    return response.data;
  },
  submitCancelBooking: async (bookingCode: string, note: string) => {
    const response = await api.post('/cancel-booking/submit', {
      booking_code: bookingCode,
      note
    });
    return response.data;
  },

  // Booking Trace
  traceBooking: async (code: string) => {
    const response = await api.get(`/public/booking/trace/${code}`);
    return response.data;
  },
  sendOtp: async (bookingCode: string, email: string) => {
    const response = await api.post('/public/booking/trace/send-otp', {
      booking_code: bookingCode,
      email
    });
    return response.data;
  },
  verifyOtp: async (bookingCode: string, email: string, otp: string) => {
    const response = await api.post('/public/booking/trace/verify-otp', {
      booking_code: bookingCode,
      email,
      otp
    });
    return response.data;
  }
};
