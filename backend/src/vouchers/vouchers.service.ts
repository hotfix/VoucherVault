import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CryptoService } from '../common/crypto/crypto.service';
import { CreateVoucherDto } from './dto/create-voucher.dto';
import { UpdateVoucherDto } from './dto/update-voucher.dto';
import { VoucherStatus } from '@prisma/client';

@Injectable()
export class VouchersService {
  constructor(
    private prisma: PrismaService,
    private crypto: CryptoService,
  ) {}

  async findAll(userId: string, status?: VoucherStatus) {
    return this.prisma.voucher.findMany({
      where: {
        userId,
        deletedAt: null,
        ...(status ? { status } : {}),
      },
      include: { provider: { include: { category: true } }, reminders: true },
      orderBy: [{ expiryDate: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findOne(userId: string, id: string) {
    const voucher = await this.prisma.voucher.findFirst({
      where: { id, userId, deletedAt: null },
      include: {
        provider: { include: { category: true } },
        reminders: { orderBy: { remindAt: 'asc' } },
        redemptionHistory: { orderBy: { redeemedAt: 'desc' } },
      },
    });

    if (!voucher) throw new NotFoundException('Voucher not found');

    // Decrypt PIN before returning
    return {
      ...voucher,
      pin: voucher.pinEncrypted
        ? this.crypto.decrypt(voucher.pinEncrypted)
        : null,
      pinEncrypted: undefined,
    };
  }

  async create(userId: string, dto: CreateVoucherDto) {
    const { pin, ...rest } = dto;

    const voucher = await this.prisma.voucher.create({
      data: {
        ...rest,
        userId,
        remainingValue: dto.originalValue,
        pinEncrypted: pin ? this.crypto.encrypt(pin) : null,
        // Auto-create default reminders if expiry date is set
        ...(dto.expiryDate
          ? {
              reminders: {
                create: this.buildDefaultReminders(new Date(dto.expiryDate)),
              },
            }
          : {}),
      },
      include: { provider: true, reminders: true },
    });

    return voucher;
  }

  async update(userId: string, id: string, dto: UpdateVoucherDto) {
    await this.assertOwnership(userId, id);
    const { pin, ...rest } = dto;

    return this.prisma.voucher.update({
      where: { id },
      data: {
        ...rest,
        ...(pin !== undefined
          ? { pinEncrypted: pin ? this.crypto.encrypt(pin) : null }
          : {}),
      },
      include: { provider: true },
    });
  }

  async remove(userId: string, id: string) {
    await this.assertOwnership(userId, id);
    // Soft delete
    return this.prisma.voucher.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'ARCHIVED' },
    });
  }

  async markRedeemed(userId: string, id: string, amount?: number) {
    const voucher = await this.assertOwnership(userId, id);
    const redeemAmount = amount ?? Number(voucher.remainingValue);
    const newRemaining = Number(voucher.remainingValue) - redeemAmount;

    return this.prisma.$transaction([
      this.prisma.voucher.update({
        where: { id },
        data: {
          remainingValue: Math.max(0, newRemaining),
          status: newRemaining <= 0 ? 'REDEEMED' : 'ACTIVE',
        },
      }),
      this.prisma.redemptionHistory.create({
        data: { voucherId: id, amount: redeemAmount },
      }),
    ]);
  }

  private async assertOwnership(userId: string, id: string) {
    const voucher = await this.prisma.voucher.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!voucher) throw new NotFoundException('Voucher not found');
    return voucher;
  }

  private buildDefaultReminders(expiryDate: Date) {
    const days = [30, 7, 1];
    return days
      .map((d) => {
        const remindAt = new Date(expiryDate);
        remindAt.setDate(remindAt.getDate() - d);
        return remindAt > new Date() ? { remindAt, channel: 'EMAIL' as const } : null;
      })
      .filter(Boolean);
  }
}
