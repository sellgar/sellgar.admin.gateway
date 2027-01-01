export class ImageReference {
  localId?: string;
  imageUuid?: string;
  source?: 's3' | 'external';
  path?: string;
  fileName?: string;
  sortOrder?: number;
}

export class ResolvedImageReference {
  imageUuid: string;
  source: 's3' | 'external';
  path: string;
  fileName: string;
  sortOrder: number;
}
