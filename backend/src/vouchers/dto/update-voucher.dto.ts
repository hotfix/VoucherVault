import { PartialType } from '@nestjs/swagger';
import { CreateVoucherDto } from './create-voucher.dto';
import { IsNumber, IsOptional, IsPositive } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateVoucherDto extends PartialType(CreateVoucherDto) {}

export class RedeemVoucherDto {
  @ApiPropertyOptional({ description: 'Amount to redeem. Omit to redeem full remaining value.' })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  amount?: number;
}
