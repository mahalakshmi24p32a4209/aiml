export type SearchType = "all" | "resources" | "announcements" | "events" | "timetables";

export interface ResourceData {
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

export interface AnnouncementData {
  id: string;
  title: string;
  body: string;
  author: string;
  priority: string;
  created_at: string;
}

export interface EventData {
  id: string;
  title: string;
  description: string | null;
  venue: string;
  event_date: string;
  created_at: string;
}

export interface TimetableData {
  id: string;
  subject: string;
  faculty_name: string;
  day_of_week: string;
  time_slot: string;
  class_name: string | null;
  created_at: string;
}

export type SearchItemData = ResourceData | AnnouncementData | EventData | TimetableData;

export interface SearchResultItem {
  id: string;
  type: "resource" | "announcement" | "event" | "timetable";
  score: number;
  title: string;
  data: SearchItemData;
}

export interface SearchResponse {
  items: SearchResultItem[];
  total: number;
  page: number;
  limit: number;
  has_more: boolean;
}
