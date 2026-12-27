import { BadRequestException, HttpException, Injectable } from '@nestjs/common';
import { ImageUploadService, UploadedImage } from '../../../../product_srv/v2/shared/application/image-upload.service';
import { UploadedFile } from '../../../../product_srv/v2/shared/application/uploaded-file';
import { CreateCategoryDto } from '../controller/dto/create-category.dto';
import { UpdateCategoryDto } from '../controller/dto/update-category.dto';
import { CategoryGateway } from '../gateway/category.gateway';

@Injectable()
export class CategoryService {
  constructor(
    private readonly categories: CategoryGateway,
    private readonly imageUpload: ImageUploadService,
  ) {}
  async create(input: CreateCategoryDto, files: UploadedFile[]) {
    const uploaded: UploadedImage[] = [];
    let submitted = false;
    try {
      const images = await this.imageUpload.resolve(input.images, files, uploaded);
      if (input.images && images.length !== input.images.length)
        throw new BadRequestException('Не найден файл изображения.');
      submitted = true;
      return await this.categories.create({ ...input, images });
    } catch (error) {
      if (!submitted || this.wasRejected(error)) await this.imageUpload.rollback(uploaded);
      throw error;
    }
  }
  async update(uuid: string, input: UpdateCategoryDto, files: UploadedFile[]) {
    const uploaded: UploadedImage[] = [];
    let submitted = false;
    try {
      const images =
        input.images === undefined ? undefined : await this.imageUpload.resolve(input.images, files, uploaded);
      if (input.images && images?.length !== input.images.length)
        throw new BadRequestException('Не найден файл изображения.');
      submitted = true;
      return await this.categories.update(uuid, { ...input, images });
    } catch (error) {
      if (!submitted || this.wasRejected(error)) await this.imageUpload.rollback(uploaded);
      throw error;
    }
  }
  private wasRejected(error: unknown): boolean {
    const status =
      error instanceof HttpException ? error.getStatus() : (error as { statusCode?: unknown } | null)?.statusCode;
    return typeof status === 'number' && status >= 400 && status < 500 && status !== 408 && status !== 499;
  }
}
