/**
 * Seed script — populates the database with initial data.
 * Run with:  npm run db:seed   (or `npx prisma db seed`)
 *
 * Idempotent: uses upsert, so running it multiple times is safe.
 */
import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { products } from "../src/data/products";

const db = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database…");

  // ── Admin user ──────────────────────────────────────────────
  // Credentials come from the environment, never a hardcoded default: a seeded
  // admin with a known password is a live way into the admin panel the moment
  // the database is reachable. Skipped entirely unless SEED_ADMIN_EMAIL and
  // SEED_ADMIN_PASSWORD are both set, so seeding a production database can't
  // quietly mint an account nobody meant to create.
  const seedAdminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const seedAdminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (seedAdminEmail && seedAdminPassword) {
    if (seedAdminPassword.length < 12) {
      throw new Error("SEED_ADMIN_PASSWORD must be at least 12 characters.");
    }
    const admin = await db.user.upsert({
      where: { email: seedAdminEmail },
      update: { role: "ADMIN" },
      create: {
        email: seedAdminEmail,
        name: "THH Admin",
        passwordHash: await bcrypt.hash(seedAdminPassword, 10),
        role: "ADMIN",
      },
    });
    console.log(`👤 Admin ready: ${admin.email}`);
  } else {
    console.log("👤 Admin skipped (set SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD to create one)");
  }

  // ── Demo customer ───────────────────────────────────────────
  // Local-development convenience only. Never created against a production
  // database, where a known-password account is just an unlocked door.
  if (process.env.SEED_DEMO_CUSTOMER === "1") {
    await db.user.upsert({
      where: { email: "customer@example.com" },
      update: {},
      create: {
        email: "customer@example.com",
        name: "Eleanor Vance",
        passwordHash: await bcrypt.hash("customer1234", 10),
        role: "USER",
      },
    });
    console.log("👤 Demo customer ready: customer@example.com (password: customer1234)");
  }

  // ── Products ────────────────────────────────────────────────
  for (const p of products) {
    await db.product.upsert({
      where: { slug: p.id },
      update: {},
      create: {
        slug: p.id,
        name: p.name,
        description: p.description ?? null,
        material: p.material,
        price: new Prisma.Decimal(p.price),
        comparePrice:
          p.comparePrice != null ? new Prisma.Decimal(p.comparePrice) : null,
        image: p.image,
        gallery: p.gallery ?? [],
        category: p.category,
        subcategory: p.subcategory,
        subcategoryLabel: p.subcategoryLabel,
        spaces: p.spaces,
        smart: p.smart ?? false,
        series: p.series ?? null,
        model: p.model ?? null,
        isNew: p.isNew ?? false,
        bestSeller: p.bestSeller ?? false,
        featured: p.featured ?? [],
        finishes: (p.finishes ?? undefined) as Prisma.InputJsonValue | undefined,
        specs: (p.specs ?? undefined) as Prisma.InputJsonValue | undefined,
        story: (p.story ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
  }
  console.log(`🛋️  Seeded ${products.length} products`);

  console.log("✅ Seed complete.");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
