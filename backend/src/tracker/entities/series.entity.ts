import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { WatchEntryEntity } from './watch-entry.entity';

@Entity({ name: 'series' })
export class SeriesEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'text', unique: true })
  title!: string;

  @OneToMany(() => WatchEntryEntity, (entry) => entry.series)
  entries!: WatchEntryEntity[];
}
