import { TaskVillaData } from '@/api/TaskApiClient';

export interface VillaFormData {
  totalArea?: string | number;
  buildingCount?: number;
  floorCount?: number;
  viewType?: string;
  maxGuests?: number;
  recommendedGuests?: number;
  defaultCapacity?: number;
  bedroomCount?: number;
  hasFloor1Rooms?: boolean;
  floor1RoomCount?: number;
  bedSizes?: string[];
  extraBedIsFree?: boolean;
  extraBedFee?: number;
  maxExtraBed?: number;
  hasPool?: boolean;
  poolType?: 'private' | 'shared';
  poolDepthShallow?: number;
  poolDepthDeep?: number;
  poolLength?: number;
  poolWidth?: number;
  hasFloaties?: boolean;
  floatiesIsFree?: boolean;
  floatiesFee?: number;
  poolRules?: string;
  parkingCars?: number;
  parkingMotorcycles?: number;
  parkingNotes?: string;
  pros?: string[];
  cons?: string[];
  additionalNotes?: string;
  isSaved?: boolean;
  roomFloors?: Record<number, number>;
  roomBeds?: Record<number, string[]>;
  [key: string]: any;
}

export type FormErrors = Record<string, string>;

export interface StepProps {
  currentVilla?: TaskVillaData;
  form: VillaFormData;
  updateField: (field: string, value: any) => void;
  updateFields?: (fields: Record<string, any>) => void;
  errors: FormErrors;
}

