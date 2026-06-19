export interface Resource {
  id: string;
  title: string;
  subject: string;
  unit: string;
  tags: string[];
  description: string | null;
  drive_url: string;
  uploaded_by: string;
  created_at: string;
}

export interface ResourceCreateInput {
  title: string;
  subject: string;
  unit: string;
  tags: string[];
  description?: string;
  drive_url: string;
}

export interface ResourceFilters {
  q?: string;
  subject?: string;
  unit?: string;
  skip?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  skip: number;
  limit: number;
}
