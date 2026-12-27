import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';

import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { UploadedFile } from '../../../../product_srv/v2/shared/application/uploaded-file';
import { MultipartJsonInterceptor } from '../../../../product_srv/v2/shared/presentation/multipart-json.interceptor';
import { CategoryService } from '../application/category.service';
import { CategoryGateway } from '../gateway/category.gateway';
import { GetCategoryTreeDto } from './dto/get-category-tree.dto';

@Controller('v2/store/categories')
export class CategoryController {
  constructor(
    private readonly gateway: CategoryGateway,
    private readonly service: CategoryService,
  ) {}

  @Post()
  @UseInterceptors(AnyFilesInterceptor(), MultipartJsonInterceptor)
  create(@Body() input: CreateCategoryDto, @UploadedFiles() files: UploadedFile[] = []) {
    return this.service.create(input, files);
  }

  @Patch(':uuid')
  @UseInterceptors(AnyFilesInterceptor(), MultipartJsonInterceptor)
  update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() input: UpdateCategoryDto,
    @UploadedFiles() files: UploadedFile[] = [],
  ) {
    return this.service.update(uuid, input, files);
  }

  @Get('tree')
  getTree(@Query() query: GetCategoryTreeDto) {
    return this.gateway.getTree(query.shopUuid);
  }
  @Get(':uuid')
  getByUuid(@Param('uuid', ParseUUIDPipe) uuid: string) {
    return this.gateway.getByUuid(uuid);
  }
}
