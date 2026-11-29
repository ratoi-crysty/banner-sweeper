import { v4 as uuid } from 'uuid';

export class MetaDataContext {
  protected metadata: Record<string, unknown> = {};

  store<T>(data: T): string {
    const id = uuid();

    this.metadata[id] = data;

    return id;
  }

  get<T>(key: string): T | undefined {
    return this.metadata[key] as T | undefined;
  }

  reset() {
    this.metadata = {};
  }
}
