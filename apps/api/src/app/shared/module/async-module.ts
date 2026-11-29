import { DynamicModule, ModuleMetadata } from '@nestjs/common';
import { FactoryProvider } from '@nestjs/common/interfaces/modules/provider.interface';

export interface AsyncModuleOptions<T> extends Omit<FactoryProvider<T>, 'provide'> {
  imports: DynamicModule['imports'];
}

export function assignAsyncProvider<T>(metadata: ModuleMetadata, key: string | symbol, options: AsyncModuleOptions<T>) {
  if (!metadata.providers) {
    metadata.providers = [];
  }

  if (!metadata.imports) {
    metadata.imports = [];
  }

  const existingImports = new Set([...metadata.imports, ...(options.imports ?? [])]);

  metadata.imports = Array.from(existingImports.values());
  metadata.providers.push({ provide: key, ...options });
}
