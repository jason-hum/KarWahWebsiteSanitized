// file: create-admin.ts
import { Role, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import argon2 from 'argon2';

const args = process.argv.slice(2); // usage: tsx create-admin.ts <email> <password> <confirm>
const [emailArg, password, confirm] = args;

if (!emailArg || !password || !confirm) {
  console.log('usage: create-admin <email> <password> <confirm>');
  process.exit(1);
}

const errors: Record<string, string> = {};
if (!emailArg) errors.email = 'required';
if (!password) errors.password = 'required';
if (password !== confirm) errors.confirmPassword = 'passwords do not match';

if (Object.keys(errors).length) {
  console.log(JSON.stringify({ fieldErrors: errors, values: { email: emailArg } }));
  process.exit(1); // <- bail out or you’ll hash undefined
}

(async () => {
  try {
    const email = emailArg.trim().toLowerCase();

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 64 * 1024, // 64 MiB
      timeCost: 3,
      parallelism: 1,
    });

    const user = await prisma.user.create({
      data: { email, passwordHash, role: Role.ADMIN },
    });

    console.log(JSON.stringify({ ok: true, id: user.id, email: user.email }));
    process.exit(0);
  } catch (err: unknown) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      console.log(JSON.stringify({ formError: 'email already in use' }));
      process.exit(1);
    }
    if (err instanceof Error) {
      console.error(err.message);
    } else {
      console.error('non-error thrown', err);
    }
    console.log(JSON.stringify({ formError: 'internal server error' }));
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
})();