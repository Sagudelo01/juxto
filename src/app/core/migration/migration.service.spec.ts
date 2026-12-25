import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { createEvaluation } from '../../models/evaluation';
import { BUILTIN_RUBRIC_ID, createCriterion, createRubric } from '../../models/rubric';
import { EvaluationStore } from '../storage/evaluation-store';
import { RubricStore } from '../storage/rubric-store';
import { MigrationService } from './migration.service';

function legacyDefaultRubric() {
  return createRubric({
    name: 'General quality',
    criteria: [
      createCriterion({ name: 'Accuracy' }),
      createCriterion({ name: 'Helpfulness' }),
      createCriterion({ name: 'Safety' }),
      createCriterion({ name: 'Style' }),
    ],
  });
}

describe('MigrationService', () => {
  let migration: MigrationService;
  let rubrics: RubricStore;
  let evaluations: EvaluationStore;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    migration = TestBed.inject(MigrationService);
    rubrics = TestBed.inject(RubricStore);
    evaluations = TestBed.inject(EvaluationStore);
    await Promise.all([rubrics.clear(), evaluations.clear()]);
  });

  it('migrates an unedited legacy default and re-points its evaluations', async () => {
    const legacy = await rubrics.save(legacyDefaultRubric());
    await evaluations.save(
      createEvaluation({
        rubricId: legacy.id,
        scores: [
          { criterionId: legacy.criteria[0].id, scoreA: 4, scoreB: 2 },
          { criterionId: legacy.criteria[3].id, scoreA: 3, scoreB: 5 },
        ],
      }),
    );

    await migration.run();

    expect(rubrics.rubrics().some((rubric) => rubric.id === legacy.id)).toBe(false);
    const migrated = evaluations.evaluations()[0];
    expect(migrated.rubricId).toBe(BUILTIN_RUBRIC_ID);
    expect(migrated.scores[0].criterionId).toBe('builtin-accuracy');
    expect(migrated.scores[1].criterionId).toBe('builtin-style');
    // Scores themselves are preserved.
    expect(migrated.scores[0].scoreA).toBe(4);
  });

  it('leaves an edited legacy rubric and its evaluations untouched', async () => {
    const edited = await rubrics.save({ ...legacyDefaultRubric(), name: 'My rubric' });
    await evaluations.save(
      createEvaluation({
        rubricId: edited.id,
        scores: [{ criterionId: edited.criteria[0].id, scoreA: 1, scoreB: 1 }],
      }),
    );

    await migration.run();

    expect(rubrics.rubrics().some((rubric) => rubric.id === edited.id)).toBe(true);
    expect(evaluations.evaluations()[0].rubricId).toBe(edited.id);
  });
});
