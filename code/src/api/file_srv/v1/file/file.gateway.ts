import { randomUUID } from 'crypto';
import { Inject, Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { AxiosResponse } from 'axios';
import { firstValueFrom } from 'rxjs';

import { GetAllFilesDto } from './dto/get-all-files.dto';
import { GetFileQueryDto } from './dto/get-file-query.dto';
import { FileUploadDto } from './dto/file-upload.dto';

export interface UploadedFileRecord {
  uuid: string;
  name: string;
  path: string;
  storageKey: string;
  mime: string;
  size: number;
}

@Injectable()
export class FileGateway {
  constructor(
    private readonly config: ConfigService,
    private readonly httpService: HttpService,
    @Inject('FILE_SERVICE') private readonly fileService: ClientProxy,
  ) {}

  getAll(query: GetAllFilesDto) {
    return firstValueFrom(this.fileService.send({ cmd: 'file.getAll' }, query));
  }

  async upload(files: FileUploadDto[], folderUuid?: string) {
    const result: UploadedFileRecord[] = [];
    for (const file of files) result.push(await this.uploadOne(file, 'raw', folderUuid));
    return result;
  }

  async uploadOne(
    file: Pick<FileUploadDto, 'originalname' | 'mimetype' | 'buffer'>,
    profile: 'raw' | 'image',
    folderUuid?: string,
  ): Promise<UploadedFileRecord> {
    const response = await this.httpService.axiosRef.post<UploadedFileRecord>(
      this.config.getOrThrow<string>('API_FILE_SRV') + '/internal/files',
      file.buffer,
      {
        params: { uuid: randomUUID(), name: file.originalname, mime: file.mimetype, profile, folderUuid },
        headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': file.buffer.length },
      },
    );
    return response.data;
  }

  getByUuid(uuid: string, query: GetFileQueryDto): Promise<AxiosResponse> {
    return this.httpService.axiosRef.get(this.config.getOrThrow<string>('API_FILE_SRV') + '/images/' + uuid, {
      responseType: 'stream',
      params: query,
    });
  }

  deleteByUuid(uuid: string) {
    return firstValueFrom(this.fileService.send({ cmd: 'file.delete' }, { uuid }));
  }
}
