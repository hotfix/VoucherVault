import {
  IsString, IsOptional, IsNumber, IsDateString,
  IsEnum, IsPositive, MinLength, MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BarcodeType } from '@prisma/client';

export class CreateVoucherDto {
  @ApiProperty({ example: 'WSCH-4721-XKBQ' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  code: string;

  @ApiPropertyOptional({ example: '1234' })
  @IsOptional()
  @IsString()
  pin?: string;

  @ApiProperty({ example: 50.0 })
  @IsNumber()
  @IsPositive()
  originalValue: number;

  @ApiPropertyOptional({ example: 'EUR' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  providerId?: string;

  @ApiPropertyOptional({ enum: BarcodeType })
  @IsOptional()
  @IsEnum(BarcodeType)
  barcodeType?: BarcodeType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
