import axios, { AxiosInstance } from 'axios';

export interface TaskVillaData {
  id: number;
  name: string;
  slug: string;
  specs: {
    totalArea: number | null;
    buildingCount: number;
    floorCount: number;
    bedroomCount: number;
    bathroomCount: number;
    poolType: string;
    poolLength: number | null;
    poolWidth: number | null;
    poolDepthShallow: number | null;
    poolDepthDeep: number | null;
    poolRules: string;
    floatiesIncluded: boolean;
    floatiesIsFree: boolean;
    floatiesFee: number;
  };
  capacity: {
    maxGuests: number;
    recommendedGuests: number;
    defaultCapacity: number;
    extraBedCapacity: number;
    extraBedFee: number;
  };
  location: {
    viewType: string;
    parkingCars: number;
    parkingMotorcycles: number;
    parking: string;
  };
  marketing: {
    pros: string[];
    cons: string[];
  };
  details: {
    additionalNotes: string;
  };
  rooms?: Array<{
    id: number;
    name: string;
    floor: number;
    capacity: number;
    bathroomType?: string | null;
    notes?: string | null;
    beds: Array<{
      id: number;
      bedType: string;
      quantity: number;
      size: string | null;
      label: string;
    }>;
  }>;
}

export interface UserTask {
  id: number;
  userId: number;
  taskType: string;
  title: string;
  description?: string;
  propertyIds: number[];
  currentPropertyIndex: number;
  currentStep: number;
  draftAnswers: Record<string, any>;
  isCompleted: boolean;
  completedAt?: string | null;
}

export interface SaveDraftPayload {
  taskId: number;
  currentPropertyIndex: number;
  currentStep: number;
  draftAnswers: Record<string, any>;
}

export interface SubmitVillaPayload {
  propertyId: number;
  [key: string]: any;
}

export interface MyTaskResponse {
  success: boolean;
  hasTask: boolean;
  task: UserTask | null;
  villas: TaskVillaData[];
  message?: string;
}

export interface TaskVillaProgress {
  id: number;
  name: string;
  slug: string;
  status: string;
  exists: boolean;
  isSaved: boolean;
  hasDraft: boolean;
  isCurrent: boolean;
}

export interface EditorTaskOverview {
  id: number;
  name: string;
  email: string;
  activeTask: {
    id: number;
    title: string;
    currentPropertyIndex: number;
    currentStep: number;
    isCompleted: boolean;
    updatedAt: string;
    total: number;
    saved: number;
    percent: number;
    villas: TaskVillaProgress[];
  } | null;
  completedTasks: number;
}

export interface AdminTaskOverview {
  editors: EditorTaskOverview[];
  allVillas: { id: number; name: string; slug: string; status: string }[];
}

class TaskApiClient {
  private api: AxiosInstance;
  private apiPath = '/api/v1/admin/tasks';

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
  }

  async getMyTask(): Promise<MyTaskResponse> {
    const res = await this.api.get<MyTaskResponse>(`${this.apiPath}/my-task`);
    return res.data;
  }

  async saveDraft(data: {
    taskId: number;
    currentPropertyIndex: number;
    currentStep: number;
    draftAnswers: Record<string, any>;
  }): Promise<{ success: boolean; message: string }> {
    const res = await this.api.post(`${this.apiPath}/save-draft`, data);
    return res.data;
  }

  async submitVilla(payload: any): Promise<{ success: boolean; message: string }> {
    const res = await this.api.post(`${this.apiPath}/submit-villa`, payload);
    return res.data;
  }

  async completeTask(taskId: number): Promise<{ success: boolean; message: string }> {
    const res = await this.api.post(`${this.apiPath}/${taskId}/complete`);
    return res.data;
  }

  async resetTask(): Promise<{ success: boolean; message: string }> {
    const res = await this.api.post(`${this.apiPath}/reset`);
    return res.data;
  }

  async getAdminOverview(): Promise<{ success: boolean; data: AdminTaskOverview }> {
    const res = await this.api.get<{ success: boolean; data: AdminTaskOverview }>(
      `${this.apiPath}/admin-overview`
    );
    return res.data;
  }

  async addVillaToTask(taskId: number, propertyId: number): Promise<{ success: boolean; message: string }> {
    const res = await this.api.post(`${this.apiPath}/${taskId}/add-villa`, { propertyId });
    return res.data;
  }

  async removeVillaFromTask(taskId: number, propertyId: number): Promise<{ success: boolean; message: string }> {
    const res = await this.api.post(`${this.apiPath}/${taskId}/remove-villa`, { propertyId });
    return res.data;
  }
}

export const taskApiClient = new TaskApiClient();
