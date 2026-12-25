import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { StaggerDirective } from '../../core/animation/stagger.directive';
import { I18nService } from '../../core/i18n/i18n.service';
import { RubricStore } from '../../core/storage/rubric-store';
import { Rubric, RubricCriterion, createCriterion, createRubric } from '../../models/rubric';

@Component({
  selector: 'app-rubrics',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StaggerDirective],
  templateUrl: './rubrics.html',
  styleUrl: './rubrics.css',
})
export class Rubrics implements OnInit {
  private readonly store = inject(RubricStore);
  protected readonly i18n = inject(I18nService);

  protected readonly rubrics = this.store.rubrics;
  protected readonly editing = signal<Rubric | null>(null);

  async ngOnInit(): Promise<void> {
    await this.store.ensureDefault(this.i18n.currentLocale());
  }

  protected startNew(): void {
    this.editing.set(createRubric({ criteria: [createCriterion()] }));
  }

  protected edit(rubric: Rubric): void {
    this.editing.set(structuredClone(rubric));
  }

  protected cancel(): void {
    this.editing.set(null);
  }

  protected async remove(id: string): Promise<void> {
    await this.store.remove(id);
    if (this.editing()?.id === id) {
      this.editing.set(null);
    }
  }

  protected async saveEditing(): Promise<void> {
    const rubric = this.editing();
    if (!rubric) {
      return;
    }
    // Editing the built-in rubric turns it into a user rubric, so it keeps the
    // user's wording and is no longer re-localized on language change.
    await this.store.save({ ...rubric, builtin: false });
    this.editing.set(null);
  }

  protected setName(value: string): void {
    this.editing.update((rubric) => (rubric ? { ...rubric, name: value } : rubric));
  }

  protected setDescription(value: string): void {
    this.editing.update((rubric) => (rubric ? { ...rubric, description: value } : rubric));
  }

  protected addCriterion(): void {
    this.editing.update((rubric) =>
      rubric ? { ...rubric, criteria: [...rubric.criteria, createCriterion()] } : rubric,
    );
  }

  protected removeCriterion(id: string): void {
    this.editing.update((rubric) =>
      rubric ? { ...rubric, criteria: rubric.criteria.filter((c) => c.id !== id) } : rubric,
    );
  }

  protected updateCriterion(id: string, patch: Partial<RubricCriterion>): void {
    this.editing.update((rubric) =>
      rubric
        ? {
            ...rubric,
            criteria: rubric.criteria.map((c) => (c.id === id ? { ...c, ...patch } : c)),
          }
        : rubric,
    );
  }

  protected setCriterionNumber(id: string, field: 'weight' | 'min' | 'max', value: string): void {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      this.updateCriterion(id, { [field]: parsed });
    }
  }
}
