import { environment } from '../../../environments/environment';

/**
 * Configurações centrais da aplicação, alimentadas pelos arquivos
 * de environment (environment.ts / environment.development.ts).
 */
export const AppConfig = {
  apiBaseUrl: environment.apiBaseUrl,
  production: environment.production,
  defaultPageSize: 100
} as const;
