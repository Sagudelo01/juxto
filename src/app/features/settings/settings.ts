import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { ProviderKind, SettingsService } from '../../core/settings/settings.service';

@Component({
  selector: 'app-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings {
  private readonly settingsService = inject(SettingsService);
  protected readonly i18n = inject(I18nService);

  private readonly current = this.settingsService.settings;

  protected readonly provider = signal<ProviderKind>(this.current().provider);
  protected readonly baseUrl = signal(this.current().baseUrl);
  protected readonly apiKey = signal(this.current().apiKey);
  protected readonly model = signal(this.current().model);
  protected readonly temperature = signal(this.current().temperature);
  protected readonly requestsPerMinute = signal(this.current().requestsPerMinute);
  protected readonly maxConcurrentRequests = signal(this.current().maxConcurrentRequests);
  protected readonly saved = signal(false);

  protected setProvider(value: string): void {
    this.provider.set(value === 'openai' ? 'openai' : 'mock');
    this.saved.set(false);
  }

  protected setBaseUrl(value: string): void {
    this.baseUrl.set(value);
    this.saved.set(false);
  }

  protected setApiKey(value: string): void {
    this.apiKey.set(value);
    this.saved.set(false);
  }

  protected setModel(value: string): void {
    this.model.set(value);
    this.saved.set(false);
  }

  protected setNumber(
    field: 'temperature' | 'requestsPerMinute' | 'maxConcurrentRequests',
    value: string,
  ): void {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      return;
    }
    this[field].set(parsed);
    this.saved.set(false);
  }

  protected save(): void {
    this.settingsService.update({
      provider: this.provider(),
      baseUrl: this.baseUrl().trim(),
      apiKey: this.apiKey().trim(),
      model: this.model().trim(),
      temperature: this.temperature(),
      requestsPerMinute: this.requestsPerMinute(),
      maxConcurrentRequests: this.maxConcurrentRequests(),
    });
    this.saved.set(true);
  }

  protected reset(): void {
    this.settingsService.reset();
    const defaults = this.current();
    this.provider.set(defaults.provider);
    this.baseUrl.set(defaults.baseUrl);
    this.apiKey.set(defaults.apiKey);
    this.model.set(defaults.model);
    this.temperature.set(defaults.temperature);
    this.requestsPerMinute.set(defaults.requestsPerMinute);
    this.maxConcurrentRequests.set(defaults.maxConcurrentRequests);
    this.saved.set(false);
  }
}
