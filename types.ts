
export enum FollowerType {
  PARTNER = '협력자형 (Partner)',
  ALIENTATED = '파괴자형 (Alienated)',
  YES_MAN = '종속자형 (Yes-Person)',
  SHEEP = '도피자형 (Sheep)'
}

export interface Question {
  id: number;
  text: string;
  category: 'contribution' | 'criticism';
}

export interface Situation {
  id: number;
  title: string;
  description: string;
  options: {
    id: string;
    text: string;
    impact: string;
  }[];
}

export interface DiagnosticResult {
  name: string;
  contributionScore: number;
  criticismScore: number;
  type: FollowerType;
}

export interface SimulationResult {
  situationTitle: string;
  selectedOption: string;
  aiFeedback: string;
}
