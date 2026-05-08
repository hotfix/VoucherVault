import { Module } from '@nestjs/common';
import { VouchersController } from './vouchers.controller';
import { VouchersService } from './vouchers.service';
import { CryptoService } from '../common/crypto/crypto.service';

@Module({
  controllers: [VouchersController],
  providers: [VouchersService, CryptoService],
  exports: [VouchersService],
})
export class VouchersModule {}
