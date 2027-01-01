import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';

import { FileGateway } from '../../../../file_srv/v1/file/file.gateway';
import { ImageReference, ResolvedImageReference } from './image-reference';
import { UploadedFile } from './uploaded-file';

export class UploadedImage {
  uuid: string;
  name: string;
  storageKey: string;
  mime: string;
  size: number;
}

@Injectable()
export class ImageUploadService {
  constructor(private readonly files: FileGateway) {}

  async resolve(
    references: ImageReference[] | undefined,
    files: UploadedFile[],
    uploaded: UploadedImage[],
  ): Promise<ResolvedImageReference[]> {
    const filesByLocalId = new Map(files.map((file) => [this.localId(file), file]));
    const result: ResolvedImageReference[] = [];

    for (const [index, reference] of (references ?? []).entries()) {
      if (!reference.localId && reference.path) {
        const source = this.source(reference.path);
        if (reference.source && reference.source !== source)
          throw new BadRequestException('Image source does not match path');
        result.push({
          imageUuid: reference.imageUuid ?? randomUUID(),
          source,
          path: reference.path,
          fileName: reference.fileName ?? (reference.path.split('/').pop()!.slice(0, 256) || 'Изображение'),
          sortOrder: reference.sortOrder ?? index,
        });
        continue;
      }

      const file = reference.localId ? filesByLocalId.get(reference.localId) : undefined;

      if (!file) {
        continue;
      }

      const image = await this.upload(file);
      uploaded.push(image);
      result.push({
        imageUuid: randomUUID(),
        source: 's3',
        path: image.storageKey,
        fileName: image.name,
        sortOrder: reference.sortOrder ?? index,
      });
    }

    return result;
  }

  async rollback(images: UploadedImage[]): Promise<void> {
    await Promise.all(images.map((image) => this.delete(image).catch(() => undefined)));
  }

  private upload(file: UploadedFile): Promise<UploadedImage> {
    return this.files.uploadOne(file, 'image');
  }

  private delete(image: UploadedImage): Promise<unknown> {
    return this.files.deleteByUuid(image.uuid);
  }

  private source(path: string): 's3' | 'external' {
    if (/^(?!.*(?:^|\/)\.{1,2}(?:\/|$))(?:images|files)\/[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)*$/.test(path))
      return 's3';
    try {
      const url = new URL(path);
      if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return 'external';
    } catch {}
    throw new BadRequestException('Invalid image location');
  }

  private localId(file: UploadedFile): string {
    const separator = file.fieldname.indexOf(':');
    return separator === -1 ? file.fieldname : file.fieldname.slice(separator + 1);
  }
}
