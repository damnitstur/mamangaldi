import axios, { AxiosInstance } from 'axios';

export interface BlogPost {
  id: number;
  title: string;
  slug: string;
  content: string;
  summary: string | null;
  featured_image: string | null;
  status: 'draft' | 'published';
  author_id: number | null;
  author?: {
    id: number;
    name: string;
  };
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BlogPostPaginatedResponse {
  success: boolean;
  data: {
    items: BlogPost[];
    pagination: {
      total: number;
      per_page: number;
      current_page: number;
      last_page: number;
      has_more: boolean;
    };
  };
}

export interface BlogPostSingleResponse {
  success: boolean;
  data: BlogPost;
}

class BlogPostApiClient {
  private api: AxiosInstance;
  private apiPath = '/v1/admin/blog-posts';

  constructor() {
    this.api = axios.create({
      baseURL: import.meta.env.VITE_API_URL || '/api',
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

  async getBlogPosts(page = 1, perPage = 10, search?: string, status?: string) {
    const params: any = { page, per_page: perPage };
    if (search) params.search = search;
    if (status) params.status = status;

    const response = await this.api.get<BlogPostPaginatedResponse>(this.apiPath, { params });
    return response.data;
  }

  async getBlogPost(id: number) {
    const response = await this.api.get<BlogPostSingleResponse>(`${this.apiPath}/${id}`);
    return response.data.data;
  }

  async createBlogPost(payload: Partial<BlogPost>) {
    const response = await this.api.post<BlogPostSingleResponse>(this.apiPath, payload);
    return response.data.data;
  }

  async updateBlogPost(id: number, payload: Partial<BlogPost>) {
    const response = await this.api.put<BlogPostSingleResponse>(`${this.apiPath}/${id}`, payload);
    return response.data.data;
  }

  async deleteBlogPost(id: number) {
    const response = await this.api.delete(`${this.apiPath}/${id}`);
    return response.data;
  }
}

export const blogPostApiClient = new BlogPostApiClient();
export default blogPostApiClient;
