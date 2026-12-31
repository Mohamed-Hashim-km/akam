import { IsNotEmpty, IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SeedEditionItemDto {
  @ApiProperty({ description: 'Edition slug from prepared-editions/manifest.json' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-z0-9-]+$/, { message: 'Invalid edition slug format.' })
  slug: string;
}
