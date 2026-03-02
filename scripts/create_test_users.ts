// file: create-test-users.ts
import { Role, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import argon2 from 'argon2';

async function createUser(email: string, password: string, role: Role, name: string) {
  try {
    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 64 * 1024, // 64 MiB
      timeCost: 3,
      parallelism: 1,
    });

    const user = await prisma.user.create({
      data: { email, passwordHash, role, name },
    });

    console.log(`Created ${role} user: ${email} (ID: ${user.id})`);
    return user;
  } catch (err: unknown) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      console.log(`User ${email} already exists`);
    } else {
      console.error(`Error creating ${email}:`, err);
    }
    return null;
  }
}

async function main() {
  try {
    // Create test admin user
    await createUser('admin@test.com', 'password123', Role.ADMIN, 'Test Admin');

    // Create test buyer user
    await createUser('buyer@test.com', 'password123', Role.BUYER, 'Test Buyer');

    console.log('Test users created successfully!');
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();