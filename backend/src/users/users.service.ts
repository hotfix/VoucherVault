import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async create(data: { email: string; name: string; passwordHash: string }) {
    return this.prisma.user.create({ data });
  }

  async updateNotificationSettings(userId: string, settings: object) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { notificationSettings: settings },
    });
  }
}
