// prisma/seed.js — JavaScript-Variante (kein ts-node nötig)
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const categories = await Promise.all([
    prisma.voucherCategory.upsert({
      where: { name: 'Mode & Shopping' },
      update: {},
      create: { name: 'Mode & Shopping', icon: 'ti-shopping-bag', color: '#534AB7' },
    }),
    prisma.voucherCategory.upsert({
      where: { name: 'Essen & Trinken' },
      update: {},
      create: { name: 'Essen & Trinken', icon: 'ti-pizza', color: '#D85A30' },
    }),
    prisma.voucherCategory.upsert({
      where: { name: 'Elektronik' },
      update: {},
      create: { name: 'Elektronik', icon: 'ti-device-desktop', color: '#185FA5' },
    }),
    prisma.voucherCategory.upsert({
      where: { name: 'Reisen' },
      update: {},
      create: { name: 'Reisen', icon: 'ti-plane', color: '#0F6E56' },
    }),
    prisma.voucherCategory.upsert({
      where: { name: 'Universal' },
      update: {},
      create: { name: 'Universal', icon: 'ti-gift', color: '#854F0B' },
    }),
  ]);

  const [mode, essen, elektronik, reisen, universal] = categories;

  await Promise.all([
    prisma.provider.upsert({
      where: { id: 'provider-wunschgutschein' },
      update: {},
      create: {
        id: 'provider-wunschgutschein',
        name: 'Wunschgutschein',
        type: 'UNIVERSAL',
        categoryId: universal.id,
        website: 'https://www.wunschgutschein.de',
      },
    }),
    prisma.provider.upsert({
      where: { id: 'provider-zalando' },
      update: {},
      create: {
        id: 'provider-zalando',
        name: 'Zalando',
        type: 'SHOP',
        categoryId: mode.id,
        website: 'https://www.zalando.de',
      },
    }),
    prisma.provider.upsert({
      where: { id: 'provider-lieferando' },
      update: {},
      create: {
        id: 'provider-lieferando',
        name: 'Lieferando',
        type: 'RESTAURANT',
        categoryId: essen.id,
        website: 'https://www.lieferando.de',
      },
    }),
    prisma.provider.upsert({
      where: { id: 'provider-mediamarkt' },
      update: {},
      create: {
        id: 'provider-mediamarkt',
        name: 'MediaMarkt',
        type: 'SHOP',
        categoryId: elektronik.id,
        website: 'https://www.mediamarkt.de',
      },
    }),
    prisma.provider.upsert({
      where: { id: 'provider-amazon' },
      update: {},
      create: {
        id: 'provider-amazon',
        name: 'Amazon',
        type: 'SHOP',
        categoryId: mode.id,
        website: 'https://www.amazon.de',
      },
    }),
  ]);

  console.log('Seeding complete.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());