import { drizzle } from "drizzle-orm/mysql2";
import { esimPackages } from "../drizzle/schema";

const db = drizzle(process.env.DATABASE_URL!);

const samplePackages = [
  {
    packageCode: "USA-1GB-7D",
    slug: "usa-1gb-7days",
    name: "USA 1GB - 7 Days",
    description: "Perfect for short trips to the United States",
    country: "United States",
    countryCode: "US",
    region: "North America",
    dataAmount: 1024, // 1GB in MB
    validityDays: 7,
    price: 499, // $4.99 in cents
    currency: "USD",
    speed: "4G/LTE",
    network: "AT&T, T-Mobile",
    supportTopUp: true,
    featured: true,
    active: true,
  },
  {
    packageCode: "EUR-3GB-30D",
    slug: "europe-3gb-30days",
    name: "Europe 3GB - 30 Days",
    description: "Travel across 33 European countries with one eSIM",
    country: "Europe",
    countryCode: "EU",
    region: "Europe",
    dataAmount: 3072, // 3GB
    validityDays: 30,
    price: 1499, // $14.99
    currency: "USD",
    speed: "4G/LTE",
    network: "Multiple carriers",
    supportTopUp: true,
    featured: true,
    active: true,
  },
  {
    packageCode: "UAE-5GB-30D",
    slug: "uae-5gb-30days",
    name: "UAE 5GB - 30 Days",
    description: "Stay connected in the United Arab Emirates",
    country: "United Arab Emirates",
    countryCode: "AE",
    region: "Middle East",
    dataAmount: 5120, // 5GB
    validityDays: 30,
    price: 1999, // $19.99
    currency: "USD",
    speed: "4G/LTE",
    network: "Etisalat, du",
    supportTopUp: true,
    featured: false,
    active: true,
  },
  {
    packageCode: "ASIA-10GB-30D",
    slug: "asia-10gb-30days",
    name: "Asia 10GB - 30 Days",
    description: "Coverage across 15+ Asian countries",
    country: "Asia",
    countryCode: "AS",
    region: "Asia",
    dataAmount: 10240, // 10GB
    validityDays: 30,
    price: 2999, // $29.99
    currency: "USD",
    speed: "4G/LTE",
    network: "Multiple carriers",
    supportTopUp: true,
    featured: true,
    active: true,
  },
  {
    packageCode: "UK-2GB-14D",
    slug: "uk-2gb-14days",
    name: "UK 2GB - 14 Days",
    description: "Perfect for business trips to the United Kingdom",
    country: "United Kingdom",
    countryCode: "GB",
    region: "Europe",
    dataAmount: 2048, // 2GB
    validityDays: 14,
    price: 999, // $9.99
    currency: "USD",
    speed: "4G/LTE",
    network: "EE, Vodafone, O2",
    supportTopUp: true,
    featured: false,
    active: true,
  },
  {
    packageCode: "GLOBAL-20GB-30D",
    slug: "global-20gb-30days",
    name: "Global 20GB - 30 Days",
    description: "Unlimited coverage in 100+ countries worldwide",
    country: "Global",
    countryCode: "GL",
    region: "Worldwide",
    dataAmount: 20480, // 20GB
    validityDays: 30,
    price: 4999, // $49.99
    currency: "USD",
    speed: "4G/LTE",
    network: "Global network partners",
    supportTopUp: true,
    featured: true,
    active: true,
  },
];

async function seed() {
  console.log("Seeding sample eSIM packages...");
  
  for (const pkg of samplePackages) {
    try {
      await db.insert(esimPackages).values(pkg);
      console.log(`✓ Added: ${pkg.name}`);
    } catch (error: any) {
      if (error.code === 'ER_DUP_ENTRY') {
        console.log(`- Skipped (already exists): ${pkg.name}`);
      } else {
        console.error(`✗ Failed to add ${pkg.name}:`, error.message);
      }
    }
  }
  
  console.log("\nSeeding complete!");
  process.exit(0);
}

seed().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});

