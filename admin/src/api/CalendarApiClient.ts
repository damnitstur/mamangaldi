import axios, { AxiosInstance } from 'axios'

/**
 * Calendar API Client
 * Handles all calendar events and bookings
 */

export interface CalendarEvent {
  id: string
  booking_code: string
  title: string
  villa_name: string
  property_id: number
  unit_id: number
  start: string
  end: string
  nights: number
  is_calendar_block: boolean
  status: string
  total_price?: number
  phone?: string
  color?: { bg: string; border: string; text: string }
  isStart?: boolean
  isEnd?: boolean
}

export interface CalendarBlockPayload {
  property_id: number | string
  unit_id: number
  start_date: string
  end_date: string
  type?: 'booked' | 'maintenance'
  reason?: string
}

export interface UpdateDiscountPayload {
  property_id: number | string
  harga_minggu_kamis?: number
  harga_jumat?: number
  harga_sabtu?: number
  diskon?: any[]
}

export interface GetEventsResponse {
  success: boolean
  events: CalendarEvent[]
}

export interface CreateBlockResponse {
  success: boolean
  message: string
  data?: any
}

export interface UpdateDiscountResponse {
  success: boolean
  message: string
  data?: any
}

class CalendarApiClient {
  private api: AxiosInstance
  private baseURL = ''
  private apiPath = '/api/v1/admin/calendar'

  constructor() {
    this.api = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
    })

    // Add token to all requests
    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      return config
    })

    // Handle errors
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('auth_token')
          window.location.href = '/login'
        }
        throw error
      }
    )
  }

  /**
   * Get all villas with calendar data
   */
  async getVillas(search?: string): Promise<any> {
    try {
      const response = await this.api.get<any>(`${this.apiPath}/villas`, {
        params: { search: search || '' },
      })
      return response.data
    } catch (error: any) {
      console.error('CalendarApiClient.getVillas() error:', error?.response?.status, error?.message)
      throw error
    }
  }

  /**
   * Get calendar events for a specific month/year
   */
  async getEvents(month: number, year: number): Promise<GetEventsResponse> {
    try {
      const response = await this.api.get<any>(`${this.apiPath}/events`, {
        params: {
          month: month + 1, // Convert from 0-11 to 1-12 (API expects 1-12)
          year,
        },
      })
      const raw = response.data
      let events: CalendarEvent[] = []
      if (Array.isArray(raw?.events)) {
        events = raw.events
      } else if (Array.isArray(raw?.data?.events)) {
        events = raw.data.events
      } else if (Array.isArray(raw?.data)) {
        events = raw.data
      } else if (Array.isArray(raw)) {
        events = raw
      }
      return { success: true, events }
    } catch (error: any) {
      console.error('Error fetching calendar events:', error.response?.data || error.message)
      throw error
    }
  }

  /**
   * Create a calendar block (booked or maintenance)
   */
  async createBlock(payload: CalendarBlockPayload): Promise<CreateBlockResponse> {
    try {
      const response = await this.api.post<CreateBlockResponse>(
        `${this.apiPath}/block`,
        {
          property_id: payload.property_id,
          unit_id: payload.unit_id,
          checkin_date: payload.start_date,
          checkout_date: payload.end_date,
          type: payload.type || 'maintenance',
          reason: payload.reason || (payload.type === 'maintenance' ? 'Maintenance' : 'Booked'),
          guest_name: payload.reason,
        }
      )
      return response.data
    } catch (error: any) {
      console.error('Error creating calendar block:', error.response?.data || error.message)
      throw error
    }
  }

  /**
   * Unblock dates on a property
   */
  async unblock(
    property_id: number | string,
    payload: string[] | { start_date: string; end_date: string }
  ): Promise<any> {
    try {
      const body = Array.isArray(payload)
        ? { property_id, dates: payload }
        : { property_id, ...payload }
      const response = await this.api.post(
        `${this.apiPath}/unblock`,
        body
      )
      return response.data
    } catch (error: any) {
      console.error('Error unblocking calendar dates:', error.response?.data || error.message)
      throw error
    }
  }

  /**
   * Update villa prices and discounts
   */
  async updatePrice(payload: UpdateDiscountPayload): Promise<UpdateDiscountResponse> {
    try {
      const response = await this.api.post<UpdateDiscountResponse>(
        `${this.apiPath}/update-price`,
        payload
      )
      return response.data
    } catch (error: any) {
      console.error('Error updating price:', error.response?.data || error.message)
      throw error
    }
  }
}

export const calendarApiClient = new CalendarApiClient()
