import { GenerationModel, GenerationRuleStatus, GenerationStatus } from '@banner-sweeper/schemas';
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { type AutoConsentCMPRule } from '@duckduckgo/autoconsent';

@Entity()
export class GenerationEntity implements GenerationModel {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'text', nullable: true })
  prompt?: string;

  @Column({ type: 'text', unique: true })
  url!: string;

  @Column({ type: 'text', enum: GenerationRuleStatus })
  ruleStatus!: GenerationRuleStatus;

  @Column({ type: 'text', enum: GenerationStatus })
  status!: GenerationStatus;

  @Column('json')
  messages!: unknown[];

  // TODO: Create a separate entity/module for rules
  @Column({ type: 'json', nullable: true })
  rule?: AutoConsentCMPRule;

  @Column({ type: 'text', nullable: true })
  error?: string;

  @Column({ type: 'text', nullable: true })
  reason?: string;
}
