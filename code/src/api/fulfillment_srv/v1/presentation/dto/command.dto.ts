import { IsUUID } from 'class-validator';

export class CommandDto {
  @IsUUID()
  commandId: string;
}
