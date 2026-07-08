import { IsNotEmpty, IsString } from 'class-validator';

export class CreateSeriesDto {
  @IsString({ message: 'Series title must be a string' })
  @IsNotEmpty({ message: 'Series title is required' })
  title!: string;
}
