import { drizzle } from "drizzle-orm/mysql2";
import { esimPackages } from "../drizzle/schema";

const ESIM_ACCESS_BASE_URL = "https://api.esimaccess.com";
const ACCESS_CODE = process.env.ESIM_ACCESS_CODE;

async function syncPackages() {
  if (!ACCESS_CODE) {
    console.error("Error: ESIM_ACCESS_CODE not set");
    process.exit(1);
  }

  console.log("Fetching packages from eSIM Access API...");

  const response = await fetch(`${ESIM_ACCESS_BASE_URL}/api/v1/open/package/list`, {
    method: "POST",
    headers: {
      "RT-AccessCode": ACCESS_CODE,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  });

  if (!response.ok) {
    console.error("API request failed:", response.statusText);
    process.exit(1);
  }

  const result = await response.json();

  if (!result.success || !result.obj || !result.obj.packageList) {
    console.error("Failed to fetch packages:", result.errorMsg || "Unknown error");
    process.exit(1);
  }

  const packages = result.obj.packageList;
  console.log(`Found ${packages.length} packages`);

  const db = drizzle(process.env.DATABASE_URL!);
  let added = 0;
  let skipped = 0;

  for (const pkg of packages) {
    try {
      const dataMB = Math.round((pkg.volume || 0) / 1024 / 1024);
      const priceCents = Math.round((pkg.price || 0) / 100); // API returns price in cents already
      
      await db.insert(esimPackages).values({
        packageCode: pkg.packageCode || pkg.slug,
        slug: pkg.slug || pkg.packageCode,
        name: pkg.name || pkg.packageCode,
        description: pkg.description || `${dataMB}MB data for ${pkg.duration} ${(pkg.durationUnit || 'DAY').toLowerCase()}s`,
        country: pkg.location || "Unknown",
        countryCode: pkg.locationCode || "XX",
        region: pkg.locationCode,
        dataAmount: dataMB,
        validityDays: pkg.duration || 0,
        price: priceCents,
        currency: "USD",
        speed: pkg.speed || "4G/5G",
        network: pkg.locationNetworkList?.map((l: any) => l.locationName).join(", ").substring(0, 255),
        supportTopUp: pkg.supportTopUpType === 1,
        imageUrl: pkg.locationNetworkList?.[0]?.locationLogo ? `https://static.redteago.com${pkg.locationNetworkList[0].locationLogo}` : undefined,
        active: true,
        featured: pkg.favorite || false,
      });
      added++;
      console.log(`✓ Added: ${pkg.name || pkg.packageCode} - $${(priceCents / 100).toFixed(2)}`);
    } catch (error: any) {
      if (error.code === 'ER_DUP_ENTRY') {
        skipped++;
      } else {
        console.error(`✗ Failed to add ${pkg.name}:`, error.message);
      }
    }
  }

  console.log(`\nSync complete! Added: ${added}, Skipped: ${skipped}`);
  process.exit(0);
}

syncPackages().catch((error) => {
  console.error("Sync failed:", error);
  process.exit(1);
});

