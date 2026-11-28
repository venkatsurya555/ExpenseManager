import type { Request, Response } from 'express';
import { getDataStore } from '../services/dataStore.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export const getUserCategories = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const list = await store.listCategoriesForUser(req.user!.id);
    return sendSuccess(res, list);
  }
);

export const createUserCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const created = await store.createCategory({
      name: req.body.name,
      slug: slugify(req.body.name),
      icon: req.body.icon ?? 'tag',
      color: req.body.color ?? '#2563EB',
      isDefault: false,
      userId: req.user!.id,
    });
    return sendSuccess(res, created, 201);
  }
);

export const updateUserCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const existing = await store.findCategoryById(String(req.params.id));
    if (!existing || existing.userId !== req.user!.id) {
      throw new AppError(
        404,
        'CATEGORY_NOT_FOUND',
        'Custom category not found'
      );
    }
    const updated = await store.updateCategory(existing.id, {
      ...(req.body.name
        ? { name: req.body.name, slug: slugify(req.body.name) }
        : {}),
      ...(req.body.icon ? { icon: req.body.icon } : {}),
      ...(req.body.color ? { color: req.body.color } : {}),
      ...(req.body.isActive !== undefined
        ? { isActive: req.body.isActive }
        : {}),
    });
    return sendSuccess(res, updated);
  }
);

export const deleteUserCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const existing = await store.findCategoryById(String(req.params.id));
    if (!existing || existing.userId !== req.user!.id) {
      throw new AppError(
        404,
        'CATEGORY_NOT_FOUND',
        'Custom category not found'
      );
    }
    const updated = await store.updateCategory(existing.id, { isActive: false });
    return sendSuccess(res, updated);
  }
);
