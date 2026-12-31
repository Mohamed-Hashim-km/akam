import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';

export class UpdateSubscriptionSettingsDto {
  @ApiPropertyOptional({ example: true, description: 'Enable or disable paid subscription paywalls globally' })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ example: 199, description: '6-month digital pass price in INR (integer between 1 and 100000)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100000)
  priceInr?: number;
}
