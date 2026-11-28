import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import { BudgetModel } from '../models/Budget.js';
import { CategoryModel } from '../models/Category.js';
import { ExpenseModel } from '../models/Expense.js';
import { UserModel } from '../models/User.js';
import { MongooseDataStore } from '../services/mongooseDataStore.js';

describe('Phase 6 Mongoose Schemas & DataStore Validation', () => {
  it('validates User schema defaults and rejects invalid role', async () => {
    const validUser = new UserModel({
      firebaseUid: 'fb-uid-123',
      name: 'Test Student',
      email: 'Student@Example.com',
    });
    await validUser.validate();
    assert.equal(validUser.role, 'USER');
    assert.equal(validUser.status, 'ACTIVE');
    assert.equal(validUser.email, 'student@example.com');

    const badUser = new UserModel({
      firebaseUid: 'fb-uid-124',
      name: 'Bad Role',
      email: 'bad@example.com',
      role: 'SUPERADMIN' as any,
    });
    await assert.rejects(badUser.validate(), /role/);
  });

  it('validates Expense financial values (positive and max 2 decimals)', async () => {
    const uid = new mongoose.Types.ObjectId();
    const cid = new mongoose.Types.ObjectId();

    const validExpense = new ExpenseModel({
      userId: uid,
      categoryId: cid,
      amount: 149.99,
      currency: 'INR',
      description: 'Stationery',
      transactionDate: new Date(),
      paymentMethod: 'UPI',
    });
    await validExpense.validate();

    const negativeExpense = new ExpenseModel({
      userId: uid,
      categoryId: cid,
      amount: -10,
      currency: 'INR',
      description: 'Invalid',
      transactionDate: new Date(),
      paymentMethod: 'CASH',
    });
    await assert.rejects(negativeExpense.validate(), /amount/);

    const threeDecimalExpense = new ExpenseModel({
      userId: uid,
      categoryId: cid,
      amount: 12.345,
      currency: 'INR',
      description: 'Precision invalid',
      transactionDate: new Date(),
      paymentMethod: 'CARD',
    });
    await assert.rejects(threeDecimalExpense.validate(), /amount/);
  });

  it('validates Budget month/year ranges and totalLimit', async () => {
    const uid = new mongoose.Types.ObjectId();
    const validBudget = new BudgetModel({
      userId: uid,
      month: 11,
      year: 2026,
      currency: 'INR',
      totalLimit: 25000,
    });
    await validBudget.validate();

    const badMonthBudget = new BudgetModel({
      userId: uid,
      month: 13,
      year: 2026,
      currency: 'INR',
      totalLimit: 25000,
    });
    await assert.rejects(badMonthBudget.validate(), /month/);
  });

  it('validates Category hex color format', async () => {
    const badCat = new CategoryModel({
      name: 'Food',
      slug: 'food',
      color: 'blue',
    });
    await assert.rejects(badCat.validate(), /color/);
  });

  it('MongooseDataStore safely returns null/false for invalid ObjectIds without throwing CastError', async () => {
    const store = new MongooseDataStore();
    assert.equal(await store.findUserById('not-an-object-id'), null);
    assert.equal(await store.findUserExpenseById('bad-id', 'bad-id'), null);
    assert.equal(await store.deleteUserExpense('bad-id', 'bad-id'), false);
    assert.equal(await store.findCategoryById('bad-id'), null);
  });
});
