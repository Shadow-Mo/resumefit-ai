export interface CategoryScore {
  score: number; // 0-100
  comment: string;
}

export interface SkillsScore extends CategoryScore {
  matched: string[];
  missing: string[];
}

export interface QualificationsScore extends CategoryScore {
  met: string[];
  unmet: string[];
}

export interface CertificationsScore extends CategoryScore {
  requiredInJd: boolean;
  matched: string[];
  missing: string[];
}

export interface ExperienceScore extends CategoryScore {
  requiredYears: string;
  candidateYears: string;
}

export interface EvaluationResult {
  overallScore: number;
  verdict: "Strong match" | "Good match" | "Partial match" | "Weak match";
  summary: string;
  skills: SkillsScore;
  qualifications: QualificationsScore;
  certifications: CertificationsScore;
  experience: ExperienceScore;
  roleFit: CategoryScore;
  insights: string[];
  redFlags: string[];
}

/** Resume provided either as pasted text or an uploaded file (extracted on evaluate). */
export type ResumeInput =
  | { kind: "text"; text: string }
  | { kind: "file"; file: File };

export interface ExtractResponse {
  text: string;
  fileName: string;
  fileType: "pdf" | "docx";
  pageCount?: number;
}

export interface ApiError {
  error: string;
}
