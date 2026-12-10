import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UserEntity } from './user.entity';
import { DeleteResult, Repository } from 'typeorm';
import { UserCredentials } from './user.types';

@Injectable()
export class UserService {
  constructor(@InjectRepository(UserEntity) protected readonly repo: Repository<UserEntity>) {}

  async getItem(id: string): Promise<UserEntity> {
    const item: UserEntity | undefined = await this.findItem(id);

    if (!item) {
      throw new NotFoundException(`Could not find user with id: ${id}`);
    }

    return item;
  }

  async findItem(id: string): Promise<UserEntity | undefined> {
    const item: UserEntity | null = await this.repo.findOneBy({ id });

    return item ?? undefined;
  }

  async findCredentials(email: string): Promise<UserCredentials | undefined> {
    const entity = (await this.repo.findOne({
      where: { email },
      select: { id: true, email: true, passwordHash: true },
    })) as UserCredentials | null;

    return entity ?? undefined;
  }

  async create(details: Omit<UserEntity, 'id' | 'toJSON'>): Promise<UserEntity> {
    const item: UserEntity = this.repo.create(details);

    return this.repo.save(item);
  }

  async updatePassword(id: string, passwordHash: string): Promise<UserEntity> {
    return this.update(id, { passwordHash });
  }

  updateEmail(id: string, email: string): Promise<UserEntity> {
    return this.update(id, { email: this.normalize(email), emailVerified: false });
  }

  async markAsVerified(id: string, email: string): Promise<boolean> {
    const user = await this.getItem(id);

    if (user.email !== this.normalize(email)) {
      return false;
    }

    await this.update(id, { emailVerified: true });

    return true;
  }

  async getByEmail(email: string): Promise<UserEntity> {
    const item: UserEntity | undefined = await this.findByEmail(email);

    if (!item) {
      throw new NotFoundException(`Could not find user with email: ${email}`);
    }

    return item;
  }

  async findByEmail(email: string): Promise<UserEntity | undefined> {
    const item: UserEntity | null = await this.repo.findOneBy({ email: this.normalize(email) });

    return item ?? undefined;
  }

  count(): Promise<number> {
    return this.repo.count();
  }

  protected async update(id: string, details: Partial<Omit<UserEntity, 'id'>>) {
    const item: UserEntity = await this.getItem(id);

    Object.assign(item, details);

    return this.repo.save(item);
  }

  async delete(id: string): Promise<DeleteResult> {
    return this.repo.delete({ id });
  }

  protected normalize(value: string): string {
    return value.trim().normalize('NFC').toLowerCase();
  }
}
