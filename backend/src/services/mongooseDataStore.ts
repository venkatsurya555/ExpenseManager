import {
  USER_ROLES,
  USER_STATUSES,
  type BudgetDTO,
  type CategoryDTO,
  type CurrencyCode,
  type ExpenseDTO,
  type FeedbackDTO,
  type FeedbackStatus,
  type FeedbackType,
  type MetalPurity,
  type MetalRateSource,
  type MetalRateType,
  type MetalRateUnit,
  type MetalType,
  type PaymentMethod,
  type PreciousMetalRateDTO,
  type SavingsAllocationAmounts,
  type SavingsAllocationMode,
  type SavingsAllocationPlanDTO,
  type SavingsCategory,
  type SavingsProvider,
  type SavingsTransactionDTO,
  type SavingsTransactionStatus,
  type SavingsTransactionType,
  type SmartSavingsStrategy,
  type UserProfile,
  type UserStatus,
} from '@expensemanager/shared';
import mongoose, { Types } from 'mongoose';
import { ActivityLogModel, type IActivityLogDocument } from '../models/ActivityLog.js';
import { AdminSettingsModel } from '../models/AdminSettings.js';
import { BudgetModel, type IBudgetDocument } from '../models/Budget.js';
import { CategoryModel, type ICategoryDocument } from '../models/Category.js';
import { ExpenseModel, type IExpenseDocument } from '../models/Expense.js';
import { FeedbackModel, type IFeedbackDocument } from '../models/Feedback.js';
import {
  NotificationModel,
  type INotificationDocument,
} from '../models/Notification.js';
import {
  ProviderConnectionModel,
  type IProviderConnectionDocument,
} from '../models/ProviderConnection.js';
import {
  PreciousMetalRateModel,
  type IPreciousMetalRateDocument,
} from '../models/PreciousMetalRate.js';
import {
  PreciousMetalRateHistoryModel,
  type IPreciousMetalRateHistoryDocument,
} from '../models/PreciousMetalRateHistory.js';
import {
  SavingsAllocationModel,
  type ISavingsAllocationDocument,
} from '../models/SavingsAllocation.js';
import {
  SavingsTransactionModel,
  type ISavingsTransactionDocument,
} from '../models/SavingsTransaction.js';
import { UserModel, type IUserDocument } from '../models/User.js';
import type {
  ActivityLogRecord,
  AdminSettingsRecord,
  ExpenseQueryOptions,
  IDataStore,
  NotificationRecord,
  ProviderConnectionRecord,
} from './dataStore.js';

function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toUserDTO(doc: IUserDocument): UserProfile {
  return {
    id: doc._id.toString(),
    firebaseUid: doc.firebaseUid,
    name: doc.name,
    email: doc.email,
    role: doc.role,
    status: doc.status,
    preferredCurrency: doc.preferredCurrency,
    monthlyReminderEnabled: doc.monthlyReminderEnabled,
    onboardingCompleted: doc.onboardingCompleted ?? false,
    monthlySpendingLimit:
      typeof doc.monthlySpendingLimit === 'number'
        ? doc.monthlySpendingLimit
        : undefined,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toCategoryDTO(doc: ICategoryDocument): CategoryDTO {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    icon: doc.icon,
    color: doc.color,
    isDefault: doc.isDefault,
    isActive: doc.isActive,
    userId: doc.userId ? doc.userId.toString() : null,
  };
}

function toExpenseDTO(doc: IExpenseDocument): ExpenseDTO {
  const populated = doc.categoryId as unknown as
    | { _id: Types.ObjectId; name?: string; color?: string }
    | Types.ObjectId;
  const isPopulated =
    populated && typeof populated === 'object' && 'name' in populated;

  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    categoryId: isPopulated
      ? populated._id.toString()
      : (populated as Types.ObjectId).toString(),
    categoryName: isPopulated ? populated.name : undefined,
    categoryColor: isPopulated ? populated.color : undefined,
    amount: doc.amount,
    currency: doc.currency,
    description: doc.description,
    transactionDate: doc.transactionDate.toISOString(),
    paymentMethod: doc.paymentMethod,
    notes: doc.notes,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toBudgetDTO(doc: IBudgetDocument): BudgetDTO {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    month: doc.month,
    year: doc.year,
    currency: doc.currency,
    totalLimit: doc.totalLimit,
    categoryLimits: doc.categoryLimits.map((cl) => ({
      categoryId: cl.categoryId.toString(),
      limit: cl.limit,
    })),
    totalAllocated: doc.totalAllocated ?? 0,
    unallocatedAmount: doc.unallocatedAmount ?? doc.totalLimit,
    alertsSent: doc.alertsSent,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toNotificationRecord(doc: INotificationDocument): NotificationRecord {
  return {
    id: doc._id.toString(),
    recipientId: doc.recipientId ? doc.recipientId.toString() : null,
    type: doc.type,
    title: doc.title,
    message: doc.message,
    dedupeKey: doc.dedupeKey,
    readByUserIds: doc.readByUserIds.map((id) => id.toString()),
    createdBy: doc.createdBy ? doc.createdBy.toString() : undefined,
    createdAt: doc.createdAt.toISOString(),
  };
}

function toFeedbackDTO(doc: IFeedbackDocument): FeedbackDTO {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    type: doc.type,
    subject: doc.subject,
    message: doc.message,
    status: doc.status,
    adminNote: doc.adminNote,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toActivityLogRecord(doc: IActivityLogDocument): ActivityLogRecord {
  return {
    id: doc._id.toString(),
    adminId: doc.adminId.toString(),
    adminName: doc.adminName,
    action: doc.action,
    targetType: doc.targetType,
    targetId: doc.targetId,
    details: doc.details,
    createdAt: doc.createdAt.toISOString(),
  };
}

export class MongooseDataStore implements IDataStore {
  async findUserByFirebaseUid(uid: string) {
    const doc = await UserModel.findOne({ firebaseUid: uid });
    return doc ? toUserDTO(doc) : null;
  }

  async findUserById(id: string) {
    if (!isValidObjectId(id)) return null;
    const doc = await UserModel.findById(id);
    return doc ? toUserDTO(doc) : null;
  }

  async findUserByEmail(email: string) {
    const doc = await UserModel.findOne({ email: email.toLowerCase() });
    return doc ? toUserDTO(doc) : null;
  }

  async createUser(input: {
    firebaseUid: string;
    name: string;
    email: string;
    preferredCurrency: CurrencyCode;
    role?: UserProfile['role'];
  }) {
    const doc = await UserModel.create({
      firebaseUid: input.firebaseUid,
      name: input.name,
      email: input.email.toLowerCase(),
      preferredCurrency: input.preferredCurrency,
      role: input.role ?? USER_ROLES.USER,
      status: USER_STATUSES.ACTIVE,
    });
    return toUserDTO(doc);
  }

  async updateUserProfile(
    userId: string,
    patch: Partial<
      Pick<
        UserProfile,
        | 'name'
        | 'preferredCurrency'
        | 'monthlyReminderEnabled'
        | 'role'
        | 'status'
        | 'onboardingCompleted'
        | 'monthlySpendingLimit'
      >
    > & { lastLoginAt?: string }
  ) {
    if (!isValidObjectId(userId)) return null;
    const updateData: Record<string, unknown> = {};
    if (patch.name !== undefined) updateData.name = patch.name;
    if (patch.preferredCurrency !== undefined)
      updateData.preferredCurrency = patch.preferredCurrency;
    if (patch.monthlyReminderEnabled !== undefined)
      updateData.monthlyReminderEnabled = patch.monthlyReminderEnabled;
    if (patch.onboardingCompleted !== undefined)
      updateData.onboardingCompleted = patch.onboardingCompleted;
    if (patch.monthlySpendingLimit !== undefined)
      updateData.monthlySpendingLimit = patch.monthlySpendingLimit;
    if (patch.role !== undefined) updateData.role = patch.role;
    if (patch.status !== undefined) updateData.status = patch.status;
    if (patch.lastLoginAt !== undefined)
      updateData.lastLoginAt = new Date(patch.lastLoginAt);

    const doc = await UserModel.findByIdAndUpdate(userId, updateData, {
      new: true,
      runValidators: true,
    });
    return doc ? toUserDTO(doc) : null;
  }

  async listUsers(options: {
    search?: string;
    status?: UserStatus;
    skip: number;
    limit: number;
  }) {
    const filter: Record<string, unknown> = {};
    if (options.status) filter.status = options.status;
    if (options.search?.trim()) {
      const rx = new RegExp(escapeRegex(options.search.trim()), 'i');
      filter.$or = [{ name: rx }, { email: rx }];
    }

    const [docs, total] = await Promise.all([
      UserModel.find(filter)
        .sort({ createdAt: -1 })
        .skip(options.skip)
        .limit(options.limit),
      UserModel.countDocuments(filter),
    ]);

    return { items: docs.map(toUserDTO), total };
  }

  async countUsers() {
    const now = new Date();
    const startOfMonth = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    );

    const [total, active, suspended, newThisMonth, completedOnboarding] =
      await Promise.all([
        UserModel.countDocuments(),
        UserModel.countDocuments({ status: USER_STATUSES.ACTIVE }),
        UserModel.countDocuments({ status: USER_STATUSES.SUSPENDED }),
        UserModel.countDocuments({ createdAt: { $gte: startOfMonth } }),
        UserModel.countDocuments({ onboardingCompleted: true }),
      ]);

    return {
      total,
      active,
      suspended,
      newThisMonth,
      completedOnboarding,
      pendingOnboarding: Math.max(0, total - completedOnboarding),
    };
  }

  async listAllBudgets() {
    const docs = await BudgetModel.find();
    return docs.map(toBudgetDTO);
  }

  async countSavingsTransactions(provider?: SavingsProvider) {
    const filter = provider ? { provider } : {};
    return SavingsTransactionModel.countDocuments(filter);
  }

  async listCategoriesForUser(userId: string) {
    const orConditions: Array<Record<string, unknown>> = [
      { userId: null, isActive: true },
    ];
    if (isValidObjectId(userId)) {
      orConditions.push({ userId: new Types.ObjectId(userId), isActive: true });
    }
    const docs = await CategoryModel.find({ $or: orConditions }).sort({
      isDefault: -1,
      name: 1,
    });
    return docs.map(toCategoryDTO);
  }

  async listAllDefaultCategories() {
    const docs = await CategoryModel.find({ userId: null }).sort({ name: 1 });
    return docs.map(toCategoryDTO);
  }

  async findCategoryById(id: string) {
    if (!isValidObjectId(id)) return null;
    const doc = await CategoryModel.findById(id);
    return doc ? toCategoryDTO(doc) : null;
  }

  async createCategory(input: {
    name: string;
    slug: string;
    icon: string;
    color: string;
    isDefault: boolean;
    userId: string | null;
  }) {
    const doc = await CategoryModel.create({
      name: input.name,
      slug: input.slug,
      icon: input.icon,
      color: input.color,
      isDefault: input.isDefault,
      userId: input.userId ? new Types.ObjectId(input.userId) : null,
    });
    return toCategoryDTO(doc);
  }

  async updateCategory(
    id: string,
    patch: Partial<
      Pick<CategoryDTO, 'name' | 'slug' | 'icon' | 'color' | 'isActive'>
    >
  ) {
    if (!isValidObjectId(id)) return null;
    const doc = await CategoryModel.findByIdAndUpdate(id, patch, {
      new: true,
      runValidators: true,
    });
    return doc ? toCategoryDTO(doc) : null;
  }

  async createExpense(input: {
    userId: string;
    categoryId: string;
    amount: number;
    currency: CurrencyCode;
    description: string;
    transactionDate: string;
    paymentMethod: PaymentMethod;
    notes?: string;
  }) {
    const doc = await ExpenseModel.create({
      userId: new Types.ObjectId(input.userId),
      categoryId: new Types.ObjectId(input.categoryId),
      amount: input.amount,
      currency: input.currency,
      description: input.description,
      transactionDate: new Date(input.transactionDate),
      paymentMethod: input.paymentMethod,
      notes: input.notes,
    });
    await doc.populate('categoryId', 'name color');
    return toExpenseDTO(doc);
  }

  async listUserExpenses(
    userId: string,
    filters: ExpenseQueryOptions,
    pagination: { skip: number; limit: number }
  ) {
    if (!isValidObjectId(userId)) return { items: [], total: 0 };
    const query: Record<string, unknown> = {
      userId: new Types.ObjectId(userId),
    };

    if (filters.categoryId && isValidObjectId(filters.categoryId)) {
      query.categoryId = new Types.ObjectId(filters.categoryId);
    }
    if (filters.paymentMethod) {
      query.paymentMethod = filters.paymentMethod;
    }
    if (filters.search?.trim()) {
      const rx = new RegExp(escapeRegex(filters.search.trim()), 'i');
      query.$or = [{ description: rx }, { notes: rx }];
    }
    if (filters.startDate || filters.endDate) {
      const dateRange: Record<string, Date> = {};
      if (filters.startDate) dateRange.$gte = new Date(filters.startDate);
      if (filters.endDate) {
        const end = new Date(filters.endDate);
        end.setUTCHours(23, 59, 59, 999);
        dateRange.$lte = end;
      }
      query.transactionDate = dateRange;
    }

    const [docs, total] = await Promise.all([
      ExpenseModel.find(query)
        .populate('categoryId', 'name color')
        .sort({ transactionDate: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      ExpenseModel.countDocuments(query),
    ]);

    return { items: docs.map(toExpenseDTO), total };
  }

  async listAllUserExpensesInRange(
    userId: string,
    startIso?: string,
    endIso?: string
  ) {
    if (!isValidObjectId(userId)) return [];
    const query: Record<string, unknown> = {
      userId: new Types.ObjectId(userId),
    };
    if (startIso || endIso) {
      const dateRange: Record<string, Date> = {};
      if (startIso) dateRange.$gte = new Date(startIso);
      if (endIso) dateRange.$lte = new Date(endIso);
      query.transactionDate = dateRange;
    }

    const docs = await ExpenseModel.find(query)
      .populate('categoryId', 'name color')
      .sort({ transactionDate: -1 });
    return docs.map(toExpenseDTO);
  }

  async findUserExpenseById(userId: string, expenseId: string) {
    if (!isValidObjectId(userId) || !isValidObjectId(expenseId)) return null;
    const doc = await ExpenseModel.findOne({
      _id: new Types.ObjectId(expenseId),
      userId: new Types.ObjectId(userId),
    }).populate('categoryId', 'name color');
    return doc ? toExpenseDTO(doc) : null;
  }

  async updateUserExpense(
    userId: string,
    expenseId: string,
    patch: Partial<
      Pick<
        ExpenseDTO,
        | 'categoryId'
        | 'amount'
        | 'description'
        | 'transactionDate'
        | 'paymentMethod'
        | 'notes'
      >
    >
  ) {
    if (!isValidObjectId(userId) || !isValidObjectId(expenseId)) return null;
    const update: Record<string, unknown> = {};
    if (patch.categoryId && isValidObjectId(patch.categoryId)) {
      update.categoryId = new Types.ObjectId(patch.categoryId);
    }
    if (patch.amount !== undefined) update.amount = patch.amount;
    if (patch.description !== undefined) update.description = patch.description;
    if (patch.transactionDate !== undefined) {
      update.transactionDate = new Date(patch.transactionDate);
    }
    if (patch.paymentMethod !== undefined)
      update.paymentMethod = patch.paymentMethod;
    if (patch.notes !== undefined) update.notes = patch.notes;

    const doc = await ExpenseModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(expenseId),
        userId: new Types.ObjectId(userId),
      },
      update,
      { new: true, runValidators: true }
    ).populate('categoryId', 'name color');

    return doc ? toExpenseDTO(doc) : null;
  }

  async deleteUserExpense(userId: string, expenseId: string) {
    if (!isValidObjectId(userId) || !isValidObjectId(expenseId)) return false;
    const res = await ExpenseModel.deleteOne({
      _id: new Types.ObjectId(expenseId),
      userId: new Types.ObjectId(userId),
    });
    return res.deletedCount === 1;
  }

  async countUserExpenses(userId: string) {
    if (!isValidObjectId(userId)) return 0;
    return ExpenseModel.countDocuments({ userId: new Types.ObjectId(userId) });
  }

  async getAllExpensesForAggregation() {
    const docs = await ExpenseModel.find().populate('categoryId', 'name color');
    return docs.map(toExpenseDTO);
  }

  async upsertMonthlyBudget(input: {
    userId: string;
    month: number;
    year: number;
    currency: CurrencyCode;
    totalLimit: number;
    categoryLimits: Array<{ categoryId: string; limit: number }>;
  }) {
    const validLimits = input.categoryLimits
      .filter((cl) => isValidObjectId(cl.categoryId))
      .map((cl) => ({
        categoryId: new Types.ObjectId(cl.categoryId),
        limit: cl.limit,
      }));
    const totalAllocated =
      Math.round(
        validLimits.reduce((s, c) => s + c.limit, 0) * 100
      ) / 100;
    const unallocatedAmount =
      Math.round(Math.max(0, input.totalLimit - totalAllocated) * 100) / 100;

    const doc = await BudgetModel.findOneAndUpdate(
      {
        userId: new Types.ObjectId(input.userId),
        month: input.month,
        year: input.year,
      },
      {
        $set: {
          currency: input.currency,
          totalLimit: input.totalLimit,
          categoryLimits: validLimits,
          totalAllocated,
          unallocatedAmount,
        },
        $setOnInsert: {
          alertsSent: [],
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
    return toBudgetDTO(doc);
  }

  async findUserBudgetForMonth(userId: string, month: number, year: number) {
    if (!isValidObjectId(userId)) return null;
    const doc = await BudgetModel.findOne({
      userId: new Types.ObjectId(userId),
      month,
      year,
    });
    return doc ? toBudgetDTO(doc) : null;
  }

  async findUserBudgetById(userId: string, budgetId: string) {
    if (!isValidObjectId(userId) || !isValidObjectId(budgetId)) return null;
    const doc = await BudgetModel.findOne({
      _id: new Types.ObjectId(budgetId),
      userId: new Types.ObjectId(userId),
    });
    return doc ? toBudgetDTO(doc) : null;
  }

  async updateUserBudget(
    userId: string,
    budgetId: string,
    patch: Partial<Pick<BudgetDTO, 'totalLimit' | 'categoryLimits' | 'alertsSent'>>
  ) {
    if (!isValidObjectId(userId) || !isValidObjectId(budgetId)) return null;
    const update: Record<string, unknown> = {};
    if (patch.totalLimit !== undefined) update.totalLimit = patch.totalLimit;
    if (patch.alertsSent !== undefined) update.alertsSent = patch.alertsSent;
    if (patch.categoryLimits !== undefined) {
      update.categoryLimits = patch.categoryLimits
        .filter((cl) => isValidObjectId(cl.categoryId))
        .map((cl) => ({
          categoryId: new Types.ObjectId(cl.categoryId),
          limit: cl.limit,
        }));
    }

    const doc = await BudgetModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(budgetId),
        userId: new Types.ObjectId(userId),
      },
      update,
      { new: true, runValidators: true }
    );
    return doc ? toBudgetDTO(doc) : null;
  }

  async listUserBudgets(
    userId: string,
    pagination: { skip: number; limit: number }
  ) {
    if (!isValidObjectId(userId)) return { items: [], total: 0 };
    const filter = { userId: new Types.ObjectId(userId) };
    const [docs, total] = await Promise.all([
      BudgetModel.find(filter)
        .sort({ year: -1, month: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      BudgetModel.countDocuments(filter),
    ]);
    return { items: docs.map(toBudgetDTO), total };
  }

  async createNotification(
    input: Omit<NotificationRecord, 'id' | 'createdAt' | 'readByUserIds'>
  ) {
    const doc = await NotificationModel.create({
      recipientId: input.recipientId
        ? new Types.ObjectId(input.recipientId)
        : null,
      type: input.type,
      title: input.title,
      message: input.message,
      dedupeKey: input.dedupeKey,
      createdBy: input.createdBy ? new Types.ObjectId(input.createdBy) : undefined,
      readByUserIds: [],
    });
    return toNotificationRecord(doc);
  }

  async findNotificationByDedupe(recipientId: string, dedupeKey: string) {
    if (!isValidObjectId(recipientId)) return null;
    const doc = await NotificationModel.findOne({
      recipientId: new Types.ObjectId(recipientId),
      dedupeKey,
    });
    return doc ? toNotificationRecord(doc) : null;
  }

  async listUserNotifications(
    userId: string,
    pagination: { skip: number; limit: number }
  ) {
    if (!isValidObjectId(userId)) {
      return { items: [], total: 0, unreadCount: 0 };
    }
    const uid = new Types.ObjectId(userId);
    const visibleFilter = { $or: [{ recipientId: uid }, { recipientId: null }] };

    const [docs, total, unreadCount] = await Promise.all([
      NotificationModel.find(visibleFilter)
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      NotificationModel.countDocuments(visibleFilter),
      NotificationModel.countDocuments({
        ...visibleFilter,
        readByUserIds: { $ne: uid },
      }),
    ]);

    return {
      items: docs.map(toNotificationRecord),
      total,
      unreadCount,
    };
  }

  async markNotificationRead(userId: string, notificationId: string) {
    if (!isValidObjectId(userId) || !isValidObjectId(notificationId)) return null;
    const uid = new Types.ObjectId(userId);
    const doc = await NotificationModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(notificationId),
        $or: [{ recipientId: uid }, { recipientId: null }],
      },
      { $addToSet: { readByUserIds: uid } },
      { new: true }
    );
    return doc ? toNotificationRecord(doc) : null;
  }

  async markAllNotificationsRead(userId: string) {
    if (!isValidObjectId(userId)) return 0;
    const uid = new Types.ObjectId(userId);
    const res = await NotificationModel.updateMany(
      {
        $or: [{ recipientId: uid }, { recipientId: null }],
        readByUserIds: { $ne: uid },
      },
      { $addToSet: { readByUserIds: uid } }
    );
    return res.modifiedCount;
  }

  async listBroadcastAnnouncements(pagination: {
    skip: number;
    limit: number;
  }) {
    const filter = { recipientId: null };
    const [docs, total] = await Promise.all([
      NotificationModel.find(filter)
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      NotificationModel.countDocuments(filter),
    ]);
    return { items: docs.map(toNotificationRecord), total };
  }

  async createFeedback(input: {
    userId: string;
    type: FeedbackType;
    subject: string;
    message: string;
  }) {
    const doc = await FeedbackModel.create({
      userId: new Types.ObjectId(input.userId),
      type: input.type,
      subject: input.subject,
      message: input.message,
    });
    return toFeedbackDTO(doc);
  }

  async listUserFeedback(userId: string) {
    if (!isValidObjectId(userId)) return [];
    const docs = await FeedbackModel.find({
      userId: new Types.ObjectId(userId),
    }).sort({ createdAt: -1 });
    return docs.map(toFeedbackDTO);
  }

  async listAllFeedback(options: {
    status?: FeedbackStatus;
    skip: number;
    limit: number;
  }) {
    const filter: Record<string, unknown> = {};
    if (options.status) filter.status = options.status;

    const [docs, total] = await Promise.all([
      FeedbackModel.find(filter)
        .sort({ createdAt: -1 })
        .skip(options.skip)
        .limit(options.limit),
      FeedbackModel.countDocuments(filter),
    ]);
    return { items: docs.map(toFeedbackDTO), total };
  }

  async updateFeedback(
    id: string,
    patch: { status: FeedbackStatus; adminNote?: string; resolvedBy?: string }
  ) {
    if (!isValidObjectId(id)) return null;
    const update: Record<string, unknown> = { status: patch.status };
    if (patch.adminNote !== undefined) update.adminNote = patch.adminNote;
    if (patch.resolvedBy && isValidObjectId(patch.resolvedBy)) {
      update.resolvedBy = new Types.ObjectId(patch.resolvedBy);
    }

    const doc = await FeedbackModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    });
    return doc ? toFeedbackDTO(doc) : null;
  }

  async createActivityLog(
    input: Omit<ActivityLogRecord, 'id' | 'createdAt'>
  ) {
    const doc = await ActivityLogModel.create({
      adminId: new Types.ObjectId(input.adminId),
      adminName: input.adminName,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      details: input.details,
    });
    return toActivityLogRecord(doc);
  }

  async listActivityLogs(options: {
    targetType?: ActivityLogRecord['targetType'];
    skip: number;
    limit: number;
  }) {
    const filter: Record<string, unknown> = {};
    if (options.targetType) filter.targetType = options.targetType;

    const [docs, total] = await Promise.all([
      ActivityLogModel.find(filter)
        .sort({ createdAt: -1 })
        .skip(options.skip)
        .limit(options.limit),
      ActivityLogModel.countDocuments(filter),
    ]);
    return { items: docs.map(toActivityLogRecord), total };
  }

  async getAdminSettings(): Promise<AdminSettingsRecord> {
    const doc = await AdminSettingsModel.findOneAndUpdate(
      { key: 'platform-settings' },
      { $setOnInsert: { key: 'platform-settings' } },
      { upsert: true, new: true }
    );
    return {
      enforceStrongSessionTimeout: doc.enforceStrongSessionTimeout,
      auditAllCategoryChanges: doc.auditAllCategoryChanges,
    };
  }

  async updateAdminSettings(
    patch: Partial<AdminSettingsRecord>
  ): Promise<AdminSettingsRecord> {
    const doc = await AdminSettingsModel.findOneAndUpdate(
      { key: 'platform-settings' },
      { $set: patch },
      { upsert: true, new: true }
    );
    return {
      enforceStrongSessionTimeout: doc.enforceStrongSessionTimeout,
      auditAllCategoryChanges: doc.auditAllCategoryChanges,
    };
  }

  private toSavingsAllocationDTO(
    doc: ISavingsAllocationDocument
  ): SavingsAllocationPlanDTO {
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      month: doc.month,
      year: doc.year,
      currency: doc.currency,
      monthlyIncome: doc.monthlyIncome,
      monthlyBudget: doc.monthlyBudget,
      totalExpenses: doc.totalExpenses,
      unspentBudget: doc.unspentBudget,
      allocations: { ...doc.allocations },
      mode: doc.mode,
      smartStrategy: doc.smartStrategy,
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  private toSavingsTransactionDTO(
    doc: ISavingsTransactionDocument
  ): SavingsTransactionDTO {
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      provider: doc.provider,
      category: doc.category,
      type: doc.type,
      amount: doc.amount,
      currency: doc.currency,
      assetQuantity: doc.assetQuantity,
      unitLabel: doc.unitLabel,
      pricePerUnit: doc.pricePerUnit,
      idempotencyKey: doc.idempotencyKey,
      status: doc.status,
      providerReferenceId: doc.providerReferenceId,
      consentConfirmedAt: doc.consentConfirmedAt.toISOString(),
      riskAcknowledgedAt: doc.riskAcknowledgedAt.toISOString(),
      executionChannel: doc.executionChannel,
      statusReason: doc.statusReason,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  private toProviderConnectionRecord(
    doc: IProviderConnectionDocument
  ): ProviderConnectionRecord {
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      provider: doc.provider,
      isConnected: doc.isConnected,
      accountLabel: doc.accountLabel,
      encryptedAccessToken: doc.encryptedAccessToken,
      connectedAt: doc.connectedAt?.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  async upsertSavingsAllocation(input: {
    userId: string;
    month: number;
    year: number;
    currency: CurrencyCode;
    monthlyIncome: number;
    monthlyBudget: number;
    totalExpenses: number;
    unspentBudget: number;
    allocations: SavingsAllocationAmounts;
    mode: SavingsAllocationMode;
    smartStrategy?: SmartSavingsStrategy;
  }) {
    const doc = await SavingsAllocationModel.findOneAndUpdate(
      {
        userId: new Types.ObjectId(input.userId),
        month: input.month,
        year: input.year,
      },
      {
        $set: {
          currency: input.currency,
          monthlyIncome: input.monthlyIncome,
          monthlyBudget: input.monthlyBudget,
          totalExpenses: input.totalExpenses,
          unspentBudget: input.unspentBudget,
          allocations: input.allocations,
          mode: input.mode,
          smartStrategy: input.smartStrategy,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
    return this.toSavingsAllocationDTO(doc);
  }

  async findSavingsAllocationForMonth(
    userId: string,
    month: number,
    year: number
  ) {
    if (!isValidObjectId(userId)) return null;
    const doc = await SavingsAllocationModel.findOne({
      userId: new Types.ObjectId(userId),
      month,
      year,
    });
    return doc ? this.toSavingsAllocationDTO(doc) : null;
  }

  async findSavingsTransactionByIdempotencyKey(
    userId: string,
    idempotencyKey: string
  ) {
    if (!isValidObjectId(userId)) return null;
    const doc = await SavingsTransactionModel.findOne({
      userId: new Types.ObjectId(userId),
      idempotencyKey,
    });
    return doc ? this.toSavingsTransactionDTO(doc) : null;
  }

  async findSavingsTransactionByProviderRef(
    provider: SavingsProvider,
    providerReferenceId: string
  ) {
    const doc = await SavingsTransactionModel.findOne({
      provider,
      providerReferenceId,
    });
    return doc ? this.toSavingsTransactionDTO(doc) : null;
  }

  async createSavingsTransaction(input: {
    userId: string;
    provider: SavingsProvider;
    category: SavingsCategory;
    type: SavingsTransactionType;
    amount: number;
    currency: CurrencyCode;
    assetQuantity: number;
    unitLabel: 'INR' | 'GRAMS' | 'UNITS';
    pricePerUnit: number;
    idempotencyKey: string;
    status: SavingsTransactionStatus;
    providerReferenceId: string;
    consentConfirmedAt: string;
    riskAcknowledgedAt: string;
    executionChannel: 'PARTNER_API' | 'DEMO_SIMULATION';
    statusReason?: string;
  }) {
    const doc = await SavingsTransactionModel.create({
      userId: new Types.ObjectId(input.userId),
      provider: input.provider,
      category: input.category,
      type: input.type,
      amount: input.amount,
      currency: input.currency,
      assetQuantity: input.assetQuantity,
      unitLabel: input.unitLabel,
      pricePerUnit: input.pricePerUnit,
      idempotencyKey: input.idempotencyKey,
      status: input.status,
      providerReferenceId: input.providerReferenceId,
      consentConfirmedAt: new Date(input.consentConfirmedAt),
      riskAcknowledgedAt: new Date(input.riskAcknowledgedAt),
      executionChannel: input.executionChannel,
      statusReason: input.statusReason,
    });
    return this.toSavingsTransactionDTO(doc);
  }

  async updateSavingsTransactionStatus(
    transactionId: string,
    patch: {
      status: SavingsTransactionStatus;
      assetQuantity?: number;
      pricePerUnit?: number;
      statusReason?: string;
    }
  ) {
    if (!isValidObjectId(transactionId)) return null;
    const update: Record<string, unknown> = { status: patch.status };
    if (patch.assetQuantity !== undefined) update.assetQuantity = patch.assetQuantity;
    if (patch.pricePerUnit !== undefined) update.pricePerUnit = patch.pricePerUnit;
    if (patch.statusReason !== undefined) update.statusReason = patch.statusReason;

    const doc = await SavingsTransactionModel.findByIdAndUpdate(
      transactionId,
      update,
      { new: true, runValidators: true }
    );
    return doc ? this.toSavingsTransactionDTO(doc) : null;
  }

  async listUserSavingsTransactions(userId: string) {
    if (!isValidObjectId(userId)) return [];
    const docs = await SavingsTransactionModel.find({
      userId: new Types.ObjectId(userId),
    }).sort({ createdAt: -1 });
    return docs.map((d) => this.toSavingsTransactionDTO(d));
  }

  async upsertProviderConnection(input: {
    userId: string;
    provider: SavingsProvider;
    isConnected: boolean;
    accountLabel?: string;
    encryptedAccessToken?: string;
  }) {
    const doc = await ProviderConnectionModel.findOneAndUpdate(
      {
        userId: new Types.ObjectId(input.userId),
        provider: input.provider,
      },
      {
        $set: {
          isConnected: input.isConnected,
          accountLabel: input.accountLabel,
          encryptedAccessToken: input.encryptedAccessToken,
          ...(input.isConnected ? { connectedAt: new Date() } : {}),
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
    return this.toProviderConnectionRecord(doc);
  }

  async listUserProviderConnections(userId: string) {
    if (!isValidObjectId(userId)) return [];
    const docs = await ProviderConnectionModel.find({
      userId: new Types.ObjectId(userId),
    });
    return docs.map((d) => this.toProviderConnectionRecord(d));
  }

  private toMetalRateDTO(
    doc: IPreciousMetalRateDocument | IPreciousMetalRateHistoryDocument
  ): PreciousMetalRateDTO {
    return {
      id: doc._id.toString(),
      metalType: doc.metalType,
      purity: doc.purity,
      price: doc.price,
      currency: doc.currency,
      unit: doc.unit,
      source: doc.source,
      rateType: doc.rateType,
      publishedAt: doc.publishedAt.toISOString(),
      fetchedAt: doc.fetchedAt.toISOString(),
      createdAt: doc.createdAt.toISOString(),
    };
  }

  async recordMetalRateSnapshots(
    inputs: Array<{
      metalType: MetalType;
      purity: MetalPurity;
      price: number;
      currency: 'INR';
      unit: MetalRateUnit;
      source: MetalRateSource;
      rateType: MetalRateType;
      publishedAt: string;
      fetchedAt: string;
    }>
  ) {
    const saved: PreciousMetalRateDTO[] = [];
    for (const item of inputs) {
      const pubDate = new Date(item.publishedAt);
      const fetchDate = new Date(item.fetchedAt);

      const latestDoc = await PreciousMetalRateModel.findOneAndUpdate(
        {
          metalType: item.metalType,
          purity: item.purity,
          unit: item.unit,
          source: item.source,
          rateType: item.rateType,
        },
        {
          $set: {
            price: item.price,
            currency: item.currency,
            publishedAt: pubDate,
            fetchedAt: fetchDate,
          },
        },
        { upsert: true, new: true, runValidators: true }
      );

      // Append-only history with duplicate prevention (never overwrite)
      await PreciousMetalRateHistoryModel.updateOne(
        {
          metalType: item.metalType,
          purity: item.purity,
          unit: item.unit,
          source: item.source,
          rateType: item.rateType,
          publishedAt: pubDate,
        },
        {
          $setOnInsert: {
            price: item.price,
            currency: item.currency,
            fetchedAt: fetchDate,
          },
        },
        { upsert: true }
      );

      saved.push(this.toMetalRateDTO(latestDoc));
    }
    return saved;
  }

  async getLatestMetalRates(filters?: {
    metalType?: MetalType;
    purity?: MetalPurity;
    source?: MetalRateSource;
    rateType?: MetalRateType;
  }) {
    const query: Record<string, unknown> = {};
    if (filters?.metalType) query.metalType = filters.metalType;
    if (filters?.purity) query.purity = filters.purity;
    if (filters?.source) query.source = filters.source;
    if (filters?.rateType) query.rateType = filters.rateType;

    const docs = await PreciousMetalRateModel.find(query).sort({
      metalType: 1,
      purity: -1,
    });
    return docs.map((d) => this.toMetalRateDTO(d));
  }

  async listMetalRateHistory(options: {
    metalType: MetalType;
    purity: MetalPurity;
    unit: MetalRateUnit;
    source?: MetalRateSource;
    rateType?: MetalRateType;
    fromDate?: string;
    toDate?: string;
  }) {
    const query: Record<string, unknown> = {
      metalType: options.metalType,
      purity: options.purity,
      unit: options.unit,
    };
    if (options.source) query.source = options.source;
    if (options.rateType) query.rateType = options.rateType;
    if (options.fromDate || options.toDate) {
      query.publishedAt = {
        ...(options.fromDate ? { $gte: new Date(options.fromDate) } : {}),
        ...(options.toDate ? { $lte: new Date(options.toDate) } : {}),
      };
    }

    const docs = await PreciousMetalRateHistoryModel.find(query).sort({
      publishedAt: 1,
    });
    return docs.map((d) => this.toMetalRateDTO(d));
  }
}
