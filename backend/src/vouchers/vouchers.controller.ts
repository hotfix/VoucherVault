import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards, Request,
  HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { VouchersService } from './vouchers.service';
import { CreateVoucherDto } from './dto/create-voucher.dto';
import { UpdateVoucherDto } from './dto/update-voucher.dto';
import { RedeemVoucherDto } from './dto/redeem-voucher.dto';
import { VoucherStatus } from '@prisma/client';

@ApiTags('vouchers')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('vouchers')
export class VouchersController {
  constructor(private vouchers: VouchersService) {}

  @Get()
  @ApiOperation({ summary: 'Get all vouchers for current user' })
  findAll(@Request() req: any, @Query('status') status?: VoucherStatus) {
    return this.vouchers.findAll(req.user.id, status);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single voucher with decrypted PIN' })
  findOne(@Request() req: any, @Param('id') id: string) {
    return this.vouchers.findOne(req.user.id, id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new voucher' })
  create(@Request() req: any, @Body() dto: CreateVoucherDto) {
    return this.vouchers.create(req.user.id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a voucher' })
  update(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateVoucherDto,
  ) {
    return this.vouchers.update(req.user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a voucher' })
  remove(@Request() req: any, @Param('id') id: string) {
    return this.vouchers.remove(req.user.id, id);
  }

  @Post(':id/redeem')
  @ApiOperation({ summary: 'Mark voucher as (partially) redeemed' })
  redeem(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: RedeemVoucherDto,
  ) {
    return this.vouchers.markRedeemed(req.user.id, id, dto.amount);
  }
}
