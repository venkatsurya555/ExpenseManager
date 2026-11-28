import { DEFAULT_EXPENSE_CATEGORIES } from '@expensemanager/shared';
import { pathToFileURL } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { CategoryModel } from '../models/Category.js';

export async function seedDefaultCategories(): Promise<number> {
  let createdOrExisting = 0;

  for (const cat of DEFAULT_EXPENSE_CATEGORIES) {
    await CategoryModel.findOneAndUpdate(
      { slug: cat.slug, userId: null },
      {
        $setOnInsert: {
          name: cat.name,
          slug: cat.slug,
          icon: cat.icon,
          color: cat.color,
          isDefault: true,
          isActive: true,
          userId: null,
        },
      },
      { upsert: true, new: true }
    );
    createdOrExisting += 1;
  }

  return createdOrExisting;
}

const isDirectRun =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  (async () => {
    try {
      await connectDatabase(env.mongodbUri);
      const count = await seedDefaultCategories();
      console.log(`Seeded ${count} default categories successfully.`);
    } catch (err) {
      console.error('Failed to seed categories:', err);
      process.exitCode = 1;
    } finally {
      await disconnectDatabase();
    }
  })();
}
