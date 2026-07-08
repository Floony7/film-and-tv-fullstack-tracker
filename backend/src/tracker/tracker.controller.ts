import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { WriteAuthGuard } from '../common/guards/write-auth.guard';
import { CreateSeriesDto } from './dto/create-series.dto';
import { CreateWatchEntryDto } from './dto/create-watch-entry.dto';
import { UpdateWatchEntryDto } from './dto/update-watch-entry.dto';
import { SeriesEntity } from './entities/series.entity';
import { WatchEntryEntity } from './entities/watch-entry.entity';
import { TrackerService } from './tracker.service';

@Controller('tracker')
export class TrackerController {
  constructor(private readonly trackerService: TrackerService) { }

  // GET /tracker/entries
  @Get('entries')
  findAllEntries(): Promise<WatchEntryEntity[]> {
    return this.trackerService.findAllEntries();
  }

  // GET /tracker/entries/:id
  @Get('entries/:id')
  findEntryById(@Param('id', ParseIntPipe) id: number): Promise<WatchEntryEntity> {
    return this.trackerService.findEntryById(id);
  }

  // POST /tracker/entries
  @Post('entries')
  @UseGuards(WriteAuthGuard)
  createEntry(@Body() payload: CreateWatchEntryDto): Promise<WatchEntryEntity> {
    return this.trackerService.createEntry(payload);
  }

  // PATCH /tracker/entries/:id
  @Patch('entries/:id')
  @UseGuards(WriteAuthGuard)
  updateEntry(
    @Param('id', ParseIntPipe) id: number,
    @Body() payload: UpdateWatchEntryDto,
  ): Promise<WatchEntryEntity> {
    return this.trackerService.updateEntry(id, payload);
  }

  // DELETE /tracker/entries/:id
  @Delete('entries/:id')
  async removeEntry(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<{ deleted: boolean }> {
    await this.trackerService.removeEntry(id);
    return { deleted: true };
  }

  // GET /tracker/series
  @Get('series')
  findAllSeries(): Promise<SeriesEntity[]> {
    return this.trackerService.findAllSeries();
  }

  // POST /tracker/series
  @Post('series')
  @UseGuards(WriteAuthGuard)
  createSeries(@Body() payload: CreateSeriesDto): Promise<SeriesEntity> {
    return this.trackerService.createSeries(payload);
  }
}
