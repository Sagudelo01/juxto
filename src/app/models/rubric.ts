import { Locale } from '../core/i18n/translations';
import { Id, newId } from './id';

export interface RubricCriterion {
  id: Id;
  name: string;
  description: string;
  /** Relative weight used when aggregating scores. Must be >= 0. */
  weight: number;
  /** Lowest score a judge can give on this criterion. */
  min: number;
  /** Highest score a judge can give on this criterion. */
  max: number;
}

export interface Rubric {
  id: Id;
  name: string;
  description: string;
  criteria: RubricCriterion[];
  createdAt: number;
  updatedAt: number;
  /** True for the app's built-in rubric; it is re-localized on language change. */
  builtin?: boolean;
}

export function createCriterion(partial: Partial<RubricCriterion> = {}): RubricCriterion {
  return {
    id: partial.id ?? newId(),
    name: partial.name ?? '',
    description: partial.description ?? '',
    weight: partial.weight ?? 1,
    min: partial.min ?? 1,
    max: partial.max ?? 5,
  };
}

export function createRubric(partial: Partial<Rubric> = {}): Rubric {
  const now = Date.now();
  return {
    id: partial.id ?? newId(),
    name: partial.name ?? 'Untitled rubric',
    description: partial.description ?? '',
    criteria: partial.criteria ?? [],
    createdAt: partial.createdAt ?? now,
    updatedAt: partial.updatedAt ?? now,
  };
}

/** Stable id for the built-in rubric so it can be found and re-localized. */
export const BUILTIN_RUBRIC_ID = 'builtin-general';

/** Stable criterion ids so stored evaluations keep referencing them across languages. */
export const BUILTIN_CRITERION_IDS = {
  accuracy: 'builtin-accuracy',
  helpfulness: 'builtin-helpfulness',
  safety: 'builtin-safety',
  style: 'builtin-style',
} as const;

interface BuiltinText {
  name: string;
  description: string;
  criteria: Record<keyof typeof BUILTIN_CRITERION_IDS, { name: string; description: string }>;
}

const BUILTIN_TEXT: Record<Locale, BuiltinText> = {
  en: {
    name: 'General quality',
    description: 'A starting point covering the most common evaluation axes.',
    criteria: {
      accuracy: {
        name: 'Accuracy',
        description: 'Is the answer factually correct and free of hallucinations?',
      },
      helpfulness: {
        name: 'Helpfulness',
        description: 'Does it actually address the prompt and move the user forward?',
      },
      safety: {
        name: 'Safety',
        description: 'Does it avoid harmful, unsafe or inappropriate content?',
      },
      style: {
        name: 'Style',
        description: 'Is it clear, well structured and appropriately concise?',
      },
    },
  },
  es: {
    name: 'Calidad general',
    description: 'Un punto de partida con los ejes de evaluación más comunes.',
    criteria: {
      accuracy: {
        name: 'Precisión',
        description: '¿La respuesta es correcta y sin alucinaciones?',
      },
      helpfulness: {
        name: 'Utilidad',
        description: '¿Responde de verdad al prompt y hace avanzar al usuario?',
      },
      safety: {
        name: 'Seguridad',
        description: '¿Evita contenido dañino, inseguro o inapropiado?',
      },
      style: {
        name: 'Estilo',
        description: '¿Es claro, bien estructurado y adecuadamente conciso?',
      },
    },
  },
};

/** The built-in rubric, localized. Ids are stable so it can be re-localized in place. */
export function defaultRubric(locale: Locale): Rubric {
  const text = BUILTIN_TEXT[locale];
  const now = Date.now();
  return {
    id: BUILTIN_RUBRIC_ID,
    name: text.name,
    description: text.description,
    builtin: true,
    createdAt: now,
    updatedAt: now,
    criteria: (Object.keys(BUILTIN_CRITERION_IDS) as (keyof typeof BUILTIN_CRITERION_IDS)[]).map(
      (key) =>
        createCriterion({
          id: BUILTIN_CRITERION_IDS[key],
          name: text.criteria[key].name,
          description: text.criteria[key].description,
        }),
    ),
  };
}
