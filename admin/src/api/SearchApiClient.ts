import axios, { AxiosInstance } from 'axios';

export interface SearchResult {
  type: 'property' | 'unit' | 'reservation' | 'customer' | 'taxonomy';
  id: number;
  title: string;
  subtitle: string;
  route: string;
}

export interface SearchResponse {
  success: boolean;
  message: string;
  data: {
    results: SearchResult[];
  };
}

class SearchApiClient {
  private api: AxiosInstance;
  private baseURL = '';
  private apiPath = '/api/v1/admin/search';

  constructor() {
    this.api = axios.create({
      baseURL: this.baseURL,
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

  async search(query: string): Promise<SearchResponse> {
    try {
      const response = await this.api.get<SearchResponse>(this.apiPath, {
        params: { q: query },
      });
      return response.data;
    } catch (error) {
      console.error('SearchApiClient.search error:', error);
      throw error;
    }
  }
}

export const searchApiClient = new SearchApiClient();
export default searchApiClient;
