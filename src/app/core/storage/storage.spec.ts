import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { createEvaluation } from '../../models/evaluation';
import { createPrompt } from '../../models/prompt';
import { createRubric } from '../../models/rubric';
import { EvaluationStore } from './evaluation-store';
import { PromptStore } from './prompt-store';
import { RubricStore } from './rubric-store';

describe('storage', () => {
  let rubrics: RubricStore;
  let prompts: PromptStore;
  let evaluations: EvaluationStore;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    rubrics = TestBed.inject(RubricStore);
    prompts = TestBed.inject(PromptStore);
    evaluations = TestBed.inject(EvaluationStore);
    await Promise.all([rubrics.clear(), prompts.clear(), evaluations.clear()]);
  });

  describe('RubricStore', () => {
    it('creates the built-in rubric once and re-localizes it in place', async () => {
      await rubrics.ensureDefault('en');
      expect(rubrics.rubrics().length).toBe(1);
      expect(rubrics.rubrics()[0].criteria.length).toBe(4);
      expect(rubrics.rubrics()[0].name).toBe('General quality');

      await rubrics.ensureDefault('es');
      expect(rubrics.rubrics().length).toBe(1);
      expect(rubrics.rubrics()[0].name).toBe('Calidad general');
      expect(rubrics.rubrics()[0].criteria[0].name).toBe('Precisión');
    });

    it('does not re-localize a rubric the user has edited', async () => {
      await rubrics.ensureDefault('en');
      const builtin = rubrics.rubrics()[0];
      await rubrics.save({ ...builtin, name: 'My rubric', builtin: false });

      await rubrics.ensureDefault('es');
      expect(rubrics.rubrics()[0].name).toBe('My rubric');
    });

    it('saves, reads back and removes a rubric', async () => {
      const saved = await rubrics.save(createRubric({ name: 'Custom' }));
      expect(await rubrics.get(saved.id)).toEqual(saved);
      expect(rubrics.rubrics().map((r) => r.name)).toContain('Custom');

      await rubrics.remove(saved.id);
      expect(await rubrics.get(saved.id)).toBeUndefined();
      expect(rubrics.rubrics().length).toBe(0);
    });

    it('refreshes updatedAt on save', async () => {
      const rubric = createRubric({ updatedAt: 0 });
      const saved = await rubrics.save(rubric);
      expect(saved.updatedAt).toBeGreaterThan(0);
    });
  });

  describe('PromptStore', () => {
    it('stores many prompts in one call', async () => {
      await prompts.saveMany([
        createPrompt({ title: 'One', text: 'a' }),
        createPrompt({ title: 'Two', text: 'b' }),
      ]);
      expect(prompts.prompts().length).toBe(2);
    });

    it('sorts prompts by most recently updated first', async () => {
      const older = createPrompt({ title: 'Older', updatedAt: 1 });
      const newer = createPrompt({ title: 'Newer', updatedAt: 2 });
      await prompts.saveMany([older, newer]);
      const order = prompts.prompts().map((p) => p.id);
      expect(order.indexOf(newer.id)).toBeLessThan(order.indexOf(older.id));
    });
  });

  describe('EvaluationStore', () => {
    it('saves and clears evaluations', async () => {
      await evaluations.save(createEvaluation({ promptText: 'Compare these' }));
      expect(evaluations.evaluations().length).toBe(1);

      await evaluations.clear();
      expect(evaluations.evaluations().length).toBe(0);
    });
  });
});
