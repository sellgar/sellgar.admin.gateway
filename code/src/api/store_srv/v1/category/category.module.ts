import { ImageUploadModule } from '../../../product_srv/v2/shared/image-upload.module';
import { CategoryService } from './application/category.service';
import { Module } from '@nestjs/common';

import { CategoryController } from './controller/category.controller';
import { CategoryGateway } from './gateway/category.gateway';

@Module({
  imports: [ImageUploadModule],
  controllers: [CategoryController],
  providers: [CategoryGateway, CategoryService],
})
export class CategoryModule {}
