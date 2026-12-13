import { IsUUID, IsString, IsDateString, IsOptional } from 'class-validator';

export class ProfileEntity {
  @IsUUID()
  uuid: string;

  @IsString()
  name: string;

  @IsString()
  surname: string;

  @IsString()
  patronymic: string;

  @IsDateString()
  birthday: Date;

  @IsOptional()
  @IsString()
  sex: 'MALE' | 'FEMALE' | null;

  @IsDateString()
  createdAt: Date;

  @IsDateString()
  updatedAt: Date;
}
