import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
export interface Subject { id: number; slug: string; name: string; block: string; color: string; icon: string; exam_questions: number; weight: number; question_count: number; material_count: number;
  topics: Array<{ id: number; name: string; slug: string; incidence: number; status: string; attempts: number; correct: number; lesson?: Lesson | null }> }
export interface Lesson { intro: string; points: string[]; examples: Array<{ en: string; pt: string; rom?: string }>; tip?: string }
export function useSubjects() { return useQuery({ queryKey: ['subjects'], queryFn: () => api<Subject[]>('/subjects'), staleTime: 120_000 }); }
