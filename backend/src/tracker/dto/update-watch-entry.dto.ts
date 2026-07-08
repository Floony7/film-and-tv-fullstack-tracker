import {
  ArrayNotEmpty,
  IsDateString,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { ENTRY_TYPES, EntryType } from '../tracker.types';

export class UpdateWatchEntryDto {
  @IsOptional()
  @IsIn(ENTRY_TYPES, {
    message: `Entry type must be one of: ${ENTRY_TYPES.join(', ')}`,
  })
  entryType?: EntryType;

  @IsOptional()
  @IsString({ message: 'Title must be a string' })
  @IsNotEmpty({ message: 'Title is required' })
  title?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Date watched must be a valid date (e.g. 2026-01-15)' })
  dateWatched?: string;

  @IsOptional()
  @IsArray({ message: 'Genres must be an array of strings' })
  @ArrayNotEmpty({ message: 'At least one genre is required' })
  @IsString({ each: true, message: 'Each genre must be a string' })
  @IsNotEmpty({ each: true, message: 'Genres cannot contain empty values' })
  genres?: string[];

  @IsOptional()
  @IsInt({ message: 'Rating must be an integer' })
  @Min(1, { message: 'Rating must be at least 1' })
  @Max(5, { message: 'Rating cannot be greater than 5' })
  rating?: number;

  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  @IsNotEmpty({ message: 'Description is required' })
  description?: string;

  @IsOptional()
  @IsString({ message: 'Image URL must be a string' })
  imageUrl?: string;

  @IsOptional()
  @IsInt({ message: 'Series ID must be an integer' })
  @Min(1, { message: 'Series ID must be at least 1' })
  seriesId?: number;
}
