export interface Class {
  id: string;
  class_name: string;
  description: string | null;
  created_by: string;
  created_at: string;
  member_count?: number;
}

export interface ClassMember {
  id: string;
  class_id: string;
  user_id: string;
  role_in_class: string;
  name?: string;
  email?: string;
}
