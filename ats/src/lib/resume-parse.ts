/**
 * Shared resume parse + persist logic used by the HTTP API and job queue.
 */

import { prisma } from '@/lib/prisma';

export type ParsedResumeData = {
  skills: string[];
  experience: number;
  education: string[];
  name: string | null;
  email: string | null;
  phone: string | null;
};

export function extractSkills(text: string): string[] {
  const skillKeywords = [
    'JavaScript', 'TypeScript', 'React', 'Node.js', 'Python', 'Java', 'SQL', 'AWS',
    'Docker', 'Kubernetes', 'GraphQL', 'Next.js', 'Prisma', 'PostgreSQL', 'MongoDB',
    'Redis', 'HTML', 'CSS', 'Tailwind', 'Figma', 'Sketch', 'Adobe XD', 'Django',
    'Flask', 'Ruby', 'Rails', 'PHP', 'Laravel', 'Go', 'Rust', 'Swift', 'Kotlin',
    'Flutter', 'React Native', 'Angular', 'Vue.js',
  ];
  return skillKeywords.filter((skill) => text.toLowerCase().includes(skill.toLowerCase()));
}

export function extractExperience(text: string): number {
  const match = text.match(/(\d+)\+?\s*years?\s*(of\s*)?experience/i);
  return match ? parseInt(match[1], 10) : 0;
}

export function extractEducation(text: string): string[] {
  const degrees = ['Bachelor', 'Master', 'PhD', 'MBA', 'BS', 'MS', 'BA', 'MA'];
  return degrees.filter((deg) => text.toLowerCase().includes(deg.toLowerCase()));
}

export function extractName(text: string): string | null {
  const lines = text.split('\n').filter((l) => l.trim());
  return lines[0]?.trim() || null;
}

export function extractEmail(text: string): string | null {
  const match = text.match(/[\w.-]+@[\w.-]+\.\w+/);
  return match?.[0] || null;
}

export function extractPhone(text: string): string | null {
  const match = text.match(/[\+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4}/);
  return match?.[0] || null;
}

export function parseResumeText(rawText: string): ParsedResumeData {
  return {
    skills: extractSkills(rawText),
    experience: extractExperience(rawText),
    education: extractEducation(rawText),
    name: extractName(rawText),
    email: extractEmail(rawText),
    phone: extractPhone(rawText),
  };
}

export async function parseAndPersistResume(input: {
  candidateId: string;
  organizationId: string;
  rawText: string;
  fileName?: string;
  fileUrl?: string;
}) {
  const candidate = await prisma.candidate.findFirst({
    where: { id: input.candidateId, organizationId: input.organizationId },
  });
  if (!candidate) {
    throw new Error('Candidate not found in organization');
  }

  const parsedData = parseResumeText(input.rawText);
  const fileName = input.fileName || `resume-${input.candidateId}.txt`;
  const fileUrl = input.fileUrl || `/uploads/resumes/${fileName}`;

  const resume = await prisma.resume.create({
    data: {
      candidateId: input.candidateId,
      fileName,
      fileUrl,
      rawText: input.rawText,
      parsedData,
    },
  });

  await prisma.candidate.update({
    where: { id: input.candidateId },
    data: {
      skills: parsedData.skills.length > 0 ? parsedData.skills : undefined,
      resumeText: input.rawText,
      ...(parsedData.name && { name: parsedData.name }),
      ...(parsedData.email && { email: parsedData.email }),
      ...(parsedData.phone && { phone: parsedData.phone }),
    },
  });

  return { resume, parsedData };
}
