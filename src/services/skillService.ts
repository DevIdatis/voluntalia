import api from "@/api/axios";
import { ENDPOINTS } from "@/api/endpoints";
import { Skill, CreateSkillDTO } from "@/types/skill";

export const getSkills = async (): Promise<Skill[]> => {
  const response = await api.get<{ skills: Skill[] }>(ENDPOINTS.SKILLS);
  return response.data.skills;
};

export const createSkill = async (skill: CreateSkillDTO): Promise<Skill> => {
  const response = await api.post<{ skill: Skill }>(`${ENDPOINTS.SKILLS}/create`, skill);
  return response.data.skill;
};

export const updateSkill = async (id: string, skill: CreateSkillDTO): Promise<Skill> => {
  const response = await api.put<{ skill: Skill }>(`${ENDPOINTS.SKILLS}/update/${id}`, skill);
  return response.data.skill;
};

export const deleteSkill = async (id: string): Promise<void> => {
  await api.delete(`${ENDPOINTS.SKILLS}/delete/${id}`);
};
