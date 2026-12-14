import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UserEntity } from './user.entity';
import { DeleteResult, Repository } from 'typeorm';
import { UserCredentials } from './user.types';
import { normalizeEmail } from './user.utils';

@Injectable()
export class UserService {
  constructor(@InjectRepository(UserEntity) protected readonly repo: Repository<UserEntity>) {}

  async getList(page: number, itemsPerPage: number): Promise<UserEntity[]> {
    const skip = (page - 1) * itemsPerPage;

    return this.repo.find({ skip, take: itemsPerPage });
  }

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
      where: this.normalizeDetails({ email }),
      select: { id: true, email: true, passwordHash: true },
    })) as UserCredentials | null;

    return entity ?? undefined;
  }

  async create(details: Omit<UserEntity, 'id' | 'toJSON'>): Promise<UserEntity> {
    const item: UserEntity = this.repo.create(this.normalizeDetails(details));

    return this.repo.save(item);
  }

  async patch(id: string, details: Partial<Omit<UserEntity, 'id' | 'toJSON'>>): Promise<void> {
    await this.repo.update({ id }, this.normalizeDetails(details));
  }

  async getByEmail(email: string): Promise<UserEntity> {
    const item: UserEntity | undefined = await this.findByEmail(email);

    if (!item) {
      throw new NotFoundException(`Could not find user with email: ${email}`);
    }

    return item;
  }

  async findByEmail(email: string): Promise<UserEntity | undefined> {
    const item: UserEntity | null = await this.repo.findOneBy(this.normalizeDetails({ email }));

    return item ?? undefined;
  }

  count(): Promise<number> {
    return this.repo.count();
  }

  async delete(id: string): Promise<DeleteResult> {
    return this.repo.delete({ id });
  }

  protected normalizeDetails<T extends Partial<UserEntity>>(details: T): T {
    const changes: T = {
      ...details,
    };

    if (changes.email) {
      changes.email = normalizeEmail(changes.email);
    }

    return changes;
  }
}
