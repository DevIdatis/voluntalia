export interface ActivityTask {
  id: string;
  title: string;
  description?: string;
  date: string | null; // YYYY-MM-DD
  totalVolunteers?: number;
  volunteers?: VolunteersByActivity[];
}

export interface VolunteersByActivity {
  id: string;
  name: string;
  email: string;
}

export interface SaveActivityDTO {
  title: string;
  description: string;
  date: string;
}
