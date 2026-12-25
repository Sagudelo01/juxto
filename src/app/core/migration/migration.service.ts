import { Injectable, inject } from '@angular/core';
import { BUILTIN_CRITERION_IDS, BUILTIN_RUBRIC_ID, Rubric } from '../../models/rubric';
import { DatabaseService } from '../storage/database';
import { EvaluationStore } from '../storage/evaluation-store';
import { RubricStore } from '../storage/rubric-store';

// The pre-1.0 default rubric was English-only, had a random id and no builtin
// flag. These are its original criterion names, used to detect it when unedited.
const LEGACY_NAME = 'General quality';
const LEGACY_CRITERIA: Record<string, keyof typeof BUILTIN_CRITERION_IDS> = {
  Accuracy: 'accuracy',
  Helpfulness: 'helpfulness',
  Safety: 'safety',
  Style: 'style',
};

function isUneditedLegacyDefault(rubric: Rubric): boolean {
  if (rubric.builtin || rubric.id === BUILTIN_RUBRIC_ID || rubric.name !== LEGACY_NAME) {
    return false;
  }
  if (rubric.criteria.length !== 4) {
    return false;
  }
  return rubric.criteria.every(
    (criterion) =>
      criterion.name in LEGACY_CRITERIA &&
      criterion.weight === 1 &&
      criterion.min === 1 &&
      criterion.max === 5,
  );
}

@Injectable({ providedIn: 'root' })
export class MigrationService {
  private readonly database = inject(DatabaseService);
  private readonly rubricStore = inject(RubricStore);
  private readonly evaluationStore = inject(EvaluationStore);

  /**
   * Replaces an unedited pre-1.0 default rubric with the new built-in one,
   * re-pointing its evaluations to the stable built-in criterion ids. An edited
   * legacy rubric is left as a user rubric and untouched.
   */
  async run(): Promise<void> {
    const db = await this.database.db();
    const rubrics = await db.getAll('rubrics');
    const legacy = rubrics.find(isUneditedLegacyDefault);
    if (!legacy) {
      return;
    }

    const idMap = new Map<string, string>();
    for (const criterion of legacy.criteria) {
      const key = LEGACY_CRITERIA[criterion.name];
      idMap.set(criterion.id, BUILTIN_CRITERION_IDS[key]);
    }

    const tx = db.transaction(['rubrics', 'evaluations'], 'readwrite');
    const evaluations = await tx.objectStore('evaluations').getAll();
    for (const evaluation of evaluations) {
      let changed = evaluation.rubricId === legacy.id;
      const scores = evaluation.scores.map((score) => {
        const mapped = idMap.get(score.criterionId);
        if (mapped) {
          changed = true;
          return { ...score, criterionId: mapped };
        }
        return score;
      });
      if (changed) {
        await tx.objectStore('evaluations').put({
          ...evaluation,
          rubricId: evaluation.rubricId === legacy.id ? BUILTIN_RUBRIC_ID : evaluation.rubricId,
          scores,
        });
      }
    }
    await tx.objectStore('rubrics').delete(legacy.id);
    await tx.done;

    await Promise.all([this.rubricStore.load(), this.evaluationStore.load()]);
  }
}
