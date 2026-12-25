import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { EvaluationStore } from '../storage/evaluation-store';
import { PromptStore } from '../storage/prompt-store';
import { RubricStore } from '../storage/rubric-store';
import { SampleDataService } from './sample-data.service';

describe('SampleDataService', () => {
  let service: SampleDataService;
  let prompts: PromptStore;
  let evaluations: EvaluationStore;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SampleDataService);
    prompts = TestBed.inject(PromptStore);
    evaluations = TestBed.inject(EvaluationStore);
    await Promise.all([
      prompts.clear(),
      evaluations.clear(),
      TestBed.inject(RubricStore).clear(),
    ]);
  });

  it('loads example prompts and evaluations marked as examples', async () => {
    await service.load('en');
    expect(prompts.prompts().length).toBe(6);
    expect(evaluations.evaluations().length).toBe(10);
    expect(prompts.prompts().every((prompt) => prompt.example)).toBe(true);
    expect(evaluations.evaluations().every((evaluation) => evaluation.example)).toBe(true);
    expect(service.hasExamples()).toBe(true);
  });

  it('references the built-in rubric criteria so stats can label them', async () => {
    await service.load('en');
    const criterionIds = evaluations.evaluations()[0].scores.map((score) => score.criterionId);
    expect(criterionIds.length).toBe(4);
    expect(criterionIds.every((id) => id.startsWith('builtin-'))).toBe(true);
  });

  it('is idempotent: loading twice does not duplicate', async () => {
    await service.load('en');
    await service.load('en');
    expect(prompts.prompts().length).toBe(6);
    expect(evaluations.evaluations().length).toBe(10);
  });

  it('clears only example data', async () => {
    await service.load('en');
    await service.clear();
    expect(service.hasExamples()).toBe(false);
    expect(prompts.prompts().length).toBe(0);
    expect(evaluations.evaluations().length).toBe(0);
  });
});
