import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateSeriesDto } from './dto/create-series.dto';
import { CreateWatchEntryDto } from './dto/create-watch-entry.dto';
import { UpdateWatchEntryDto } from './dto/update-watch-entry.dto';
import { SeriesEntity } from './entities/series.entity';
import { WatchEntryEntity } from './entities/watch-entry.entity';

@Injectable()
export class TrackerService {
  constructor(
    @InjectRepository(WatchEntryEntity)
    private readonly watchEntriesRepository: Repository<WatchEntryEntity>,
    @InjectRepository(SeriesEntity)
    private readonly seriesRepository: Repository<SeriesEntity>,
  ) {}

  findAllEntries(): Promise<WatchEntryEntity[]> {
    return this.watchEntriesRepository.find({
      order: { dateWatched: 'DESC', id: 'DESC' },
    });
  }

  async findEntryById(id: number): Promise<WatchEntryEntity> {
    const entry = await this.watchEntriesRepository.findOneBy({ id });
    if (!entry) {
      throw new NotFoundException(`Watch entry with id ${id} not found`);
    }

    return entry;
  }

  async createEntry(payload: CreateWatchEntryDto): Promise<WatchEntryEntity> {
    const seriesId = await this.resolveSeriesId(payload.entryType, payload.seriesId);

    const entry = this.watchEntriesRepository.create({
      entryType: payload.entryType,
      title: payload.title.trim(),
      dateWatched: payload.dateWatched,
      genres: this.normalizeGenres(payload.genres),
      rating: payload.rating,
      description: payload.description.trim(),
      imageUrl: payload.imageUrl?.trim() || null,
      seriesId,
    });

    return this.watchEntriesRepository.save(entry);
  }

  async updateEntry(
    id: number,
    payload: UpdateWatchEntryDto,
  ): Promise<WatchEntryEntity> {
    const entry = await this.findEntryById(id);

    const nextEntryType = payload.entryType ?? entry.entryType;
    const nextSeriesId =
      payload.seriesId !== undefined ? payload.seriesId : entry.seriesId ?? undefined;

    if (payload.entryType !== undefined) {
      entry.entryType = payload.entryType;
    }
    if (payload.title !== undefined) {
      entry.title = payload.title.trim();
    }
    if (payload.dateWatched !== undefined) {
      entry.dateWatched = payload.dateWatched;
    }
    if (payload.genres !== undefined) {
      entry.genres = this.normalizeGenres(payload.genres);
    }
    if (payload.rating !== undefined) {
      entry.rating = payload.rating;
    }
    if (payload.description !== undefined) {
      entry.description = payload.description.trim();
    }
    if (payload.imageUrl !== undefined) {
      entry.imageUrl = payload.imageUrl.trim() || null;
    }

    if (payload.seriesId !== undefined || payload.entryType !== undefined) {
      entry.seriesId = await this.resolveSeriesId(nextEntryType, nextSeriesId);
    }

    return this.watchEntriesRepository.save(entry);
  }

  async removeEntry(id: number): Promise<void> {
    const result = await this.watchEntriesRepository.delete(id);
    if (!result.affected) {
      throw new NotFoundException(`Watch entry with id ${id} not found`);
    }
  }

  findAllSeries(): Promise<SeriesEntity[]> {
    return this.seriesRepository.find({ order: { title: 'ASC', id: 'ASC' } });
  }

  async createSeries(payload: CreateSeriesDto): Promise<SeriesEntity> {
    const normalizedTitle = payload.title.trim();

    const existing = await this.seriesRepository.findOneBy({
      title: normalizedTitle,
    });
    if (existing) {
      return existing;
    }

    const series = this.seriesRepository.create({ title: normalizedTitle });
    return this.seriesRepository.save(series);
  }

  private async resolveSeriesId(
    entryType: 'film' | 'episode',
    seriesId?: number,
  ): Promise<number | null> {
    if (entryType === 'film') {
      return null;
    }

    if (seriesId === undefined) {
      return null;
    }

    const series = await this.seriesRepository.findOneBy({ id: seriesId });
    if (!series) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors: {
          seriesId: [`Series with id ${seriesId} does not exist`],
        },
      });
    }

    return seriesId;
  }

  private normalizeGenres(genres: string[]): string[] {
    const normalized = Array.from(
      new Set(genres.map((genre) => genre.trim()).filter((genre) => genre.length > 0)),
    );

    if (normalized.length === 0) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors: {
          genres: ['At least one genre is required'],
        },
      });
    }

    return normalized;
  }
}
