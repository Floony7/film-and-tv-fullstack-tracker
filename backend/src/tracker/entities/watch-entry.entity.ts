import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { EntryType } from '../tracker.types';
import { SeriesEntity } from './series.entity';

@Entity({ name: 'watch_entries' })
export class WatchEntryEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'text' })
  entryType!: EntryType;

  @Column({ type: 'text' })
  title!: string;

  @Column({ type: 'date' })
  dateWatched!: string;

  @Column({ type: 'text', array: true, default: '{}' })
  genres!: string[];

  @Column({ type: 'smallint' })
  rating!: number;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'text', nullable: true })
  imageUrl!: string | null;

  @Column({ type: 'integer', nullable: true })
  seriesId!: number | null;

  @ManyToOne(() => SeriesEntity, (series) => series.entries, {
    nullable: true,
    eager: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'seriesId' })
  series!: SeriesEntity | null;
}
