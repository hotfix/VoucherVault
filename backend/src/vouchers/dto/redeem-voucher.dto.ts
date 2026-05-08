import { IsNumber, IsOptional, IsPositive } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class RedeemVoucherDto {
  @ApiPropertyOptional({ description: 'Amount to redeem. Omit to redeem full remaining value.' })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  amount?: number;
}
