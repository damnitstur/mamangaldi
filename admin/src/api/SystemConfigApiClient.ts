import axios, { AxiosInstance } from 'axios';

export interface InvoiceTextItem {
    key: string;
    field: string;
    value: string;
    label: string;
}

class SystemConfigApiClient {
    private api: AxiosInstance;

    constructor() {
        this.api = axios.create({
            baseURL: '',
            timeout: 30000,
        });

        this.api.interceptors.request.use((config) => {
            const token = localStorage.getItem('auth_token');
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
            return config;
        });

        this.api.interceptors.response.use(
            (response) => response,
            (error) => {
                if (error.response?.status === 401) {
                    localStorage.removeItem('auth_token');
                    window.location.href = '/login';
                }
                throw error;
            }
        );
    }

    /**
     * Invoice Texts
     */
    async getInvoiceTexts(): Promise<Record<string, Record<string, InvoiceTextItem>>> {
        const response = await this.api.get('/api/v1/admin/invoice-texts');
        // The API might return it differently, let's normalize it if needed
        // InvoiceTextController::getTexts uses getAllGrouped()
        return response.data.data;
    }

    async updateInvoiceTexts(texts: Record<string, string>) {
        const response = await this.api.post('/api/v1/admin/invoice-texts/update', {
            texts
        });
        return response.data;
    }

    async resetInvoiceTexts() {
        const response = await this.api.post('/api/v1/admin/invoice-texts/reset');
        return response.data;
    }
}

export const systemConfigApiClient = new SystemConfigApiClient();
export default systemConfigApiClient;
