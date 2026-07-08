import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WriteAuthGuard } from '../common/guards/write-auth.guard';
import { SeriesEntity } from './entities/series.entity';
import { WatchEntryEntity } from './entities/watch-entry.entity';
import { TrackerController } from './tracker.controller';
import { TrackerService } from './tracker.service';

@Module({
  imports: [TypeOrmModule.forFeature([WatchEntryEntity, SeriesEntity])],
  controllers: [TrackerController],
  providers: [TrackerService, WriteAuthGuard],
})
export class TrackerModule {}
