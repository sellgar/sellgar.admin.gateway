import { Module } from '@nestjs/common';

import { FileModule } from '../../../file_srv/v1/file/file.module';
import { ImageUploadService } from './application/image-upload.service';

@Module({
  imports: [FileModule],
  providers: [ImageUploadService],
  exports: [ImageUploadService],
})
export class ImageUploadModule {}
