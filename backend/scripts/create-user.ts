// Creates (or resets the password of) a Decaspire Studio login:
//   npm run seed:user -- --email team@example.com --name "Decaspire" [--password "..."]
// With no --password a strong one is generated and printed once.
import crypto from 'crypto'
import { prisma } from '../src/db/client'
import { hashPassword } from '../src/utils/password'

function parseArgs(): Record<string, string> {
  const out: Record<string, string> = {}
  const argv = process.argv.slice(2)
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      const value = argv[i + 1]
      if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for ${argv[i]}`)
      out[argv[i].slice(2)] = value
      i += 1
    }
  }
  return out
}

async function main() {
  const args = parseArgs()
  const { email, name = 'Decaspire' } = args
  if (!email) {
    console.error('Usage: seed:user -- --email <email> [--name <name>] [--password <password>]')
    process.exit(1)
  }
  const generated = !args.password
  const password = args.password ?? `${crypto.randomBytes(12).toString('base64url')}9a`
  const passwordHash = await hashPassword(password)
  const user = await prisma.studioUser.upsert({
    where: { email },
    update: { passwordHash, isActive: true, name, failedLoginAttempts: 0, lockedUntil: null },
    create: { name, email, passwordHash },
  })
  console.log(`Studio login ready: ${user.email}`)
  if (generated) console.log(`Password (shown once): ${password}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
