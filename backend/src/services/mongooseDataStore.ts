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
  type PaymentMethod,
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
import { UserModel, type IUserDocument } from '../models/User.js';
import type {
  ActivityLogRecord,
  AdminSettingsRecord,
  ExpenseQueryOptions,
  IDataStore,
  NotificationRecord,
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
        'name' | 'preferredCurrency' | 'monthlyReminderEnabled' | 'role' | 'status'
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

    const [total, active, suspended, newThisMonth] = await Promise.all([
      UserModel.countDocuments(),
      UserModel.countDocuments({ status: USER_STATUSES.ACTIVE }),
      UserModel.countDocuments({ status: USER_STATUSES.SUSPENDED }),
      UserModel.countDocuments({ createdAt: { $gte: startOfMonth } }),
    ]);

    return { total, active, suspended, newThisMonth };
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
}
