import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class RemindersService {
  private readonly logger = new Logger(RemindersService.name);

  constructor(private prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async processReminders() {
    this.logger.log('Processing due reminders...');

    const dueReminders = await this.prisma.reminder.findMany({
      where: {
        sent: false,
        remindAt: { lte: new Date() },
        voucher: {
          deletedAt: null,
          status: 'ACTIVE',
        },
      },
      include: {
        voucher: {
          include: { provider: true, user: true },
        },
      },
    });

    this.logger.log(`Found ${dueReminders.length} due reminder(s)`);

    for (const reminder of dueReminders) {
      try {
        await this.sendReminder(reminder);
        await this.prisma.reminder.update({
          where: { id: reminder.id },
          data: { sent: true, sentAt: new Date() },
        });
      } catch (err) {
        this.logger.error(`Failed to send reminder ${reminder.id}:`, err);
      }
    }

    // Auto-expire overdue vouchers
    await this.prisma.voucher.updateMany({
      where: {
        status: 'ACTIVE',
        expiryDate: { lt: new Date() },
        deletedAt: null,
      },
      data: { status: 'EXPIRED' },
    });
  }

  private async sendReminder(reminder: any) {
    const { voucher } = reminder;
    const daysLeft = Math.ceil(
      (new Date(voucher.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );
    const providerName = voucher.provider?.name ?? 'Unknown provider';

    this.logger.log(
      `[REMINDER] User ${voucher.user.email} — Voucher "${providerName}" expires in ${daysLeft} day(s). Value: ${voucher.remainingValue} ${voucher.currency}`,
    );

    // TODO: Plug in nodemailer / push notification here
    // await this.mailer.send({ to: voucher.user.email, ... })
  }
}
