import type {
  CategoryDTO,
  FeedbackStatus,
  UserStatus,
} from '@expensemanager/shared';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  DEMO_ACTIVITY_LOGS,
  DEMO_ADMIN_CATEGORIES,
  DEMO_ADMIN_FEEDBACK,
  DEMO_ANNOUNCEMENTS,
  DEMO_MANAGED_USERS,
  type ActivityLogItem,
  type AdminFeedbackItem,
  type AdminManagedUser,
  type PlatformAnnouncement,
} from '../data/adminDemoData';
import { adminApi, type AdminOverviewPayload } from '../services/adminApi';
import { useAdminAuth } from './AdminAuthContext';

interface AdminPlatformContextValue {
  users: AdminManagedUser[];
  categories: CategoryDTO[];
  announcements: PlatformAnnouncement[];
  feedbackItems: AdminFeedbackItem[];
  activityLogs: ActivityLogItem[];
  overview: AdminOverviewPayload | null;
  loadingData: boolean;
  refreshAdminData: () => Promise<void>;
  updateUserStatus: (userId: string, status: UserStatus) => Promise<void>;
  createCategory: (payload: {
    name: string;
    color: string;
    icon: string;
  }) => Promise<void>;
  updateCategory: (
    id: string,
    payload: { name: string; color: string; icon: string }
  ) => Promise<void>;
  toggleCategoryActive: (id: string) => Promise<void>;
  publishAnnouncement: (payload: {
    type: 'ANNOUNCEMENT' | 'MAINTENANCE';
    title: string;
    message: string;
  }) => Promise<void>;
  updateFeedbackItem: (
    id: string,
    payload: { status: FeedbackStatus; adminNote?: string }
  ) => Promise<void>;
  recordSettingsChange: (summary: string) => void;
}

const AdminPlatformContext = createContext<AdminPlatformContextValue | null>(
  null
);

export function AdminPlatformProvider({ children }: { children: ReactNode }) {
  const { admin, isAuthenticated, isDemoMode } = useAdminAuth();

  const [users, setUsers] = useState<AdminManagedUser[]>(() =>
    isDemoMode ? DEMO_MANAGED_USERS : []
  );
  const [categories, setCategories] = useState<CategoryDTO[]>(() =>
    isDemoMode ? DEMO_ADMIN_CATEGORIES : []
  );
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>(
    () => (isDemoMode ? DEMO_ANNOUNCEMENTS : [])
  );
  const [feedbackItems, setFeedbackItems] = useState<AdminFeedbackItem[]>(() =>
    isDemoMode ? DEMO_ADMIN_FEEDBACK : []
  );
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>(() =>
    isDemoMode ? DEMO_ACTIVITY_LOGS : []
  );
  const [overview, setOverview] = useState<AdminOverviewPayload | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const refreshAdminData = useCallback(async () => {
    if (!isAuthenticated || isDemoMode) return;
    setLoadingData(true);
    try {
      const [ov, userList, catList, annList, fbList, logs] = await Promise.all([
        adminApi.getOverview(),
        adminApi.listUsers(),
        adminApi.listCategories(),
        adminApi.listAnnouncements(),
        adminApi.listFeedback(),
        adminApi.listActivityLogs(),
      ]);

      setOverview(ov);
      setUsers(
        userList.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          status: u.status,
          preferredCurrency: u.preferredCurrency,
          transactionCount: u.transactionCount,
          registeredAt: u.createdAt,
          lastActiveAt: u.updatedAt,
        }))
      );
      setCategories(catList);
      setAnnouncements(
        annList.map((a) => ({
          id: a.id,
          type: a.type,
          title: a.title,
          message: a.message,
          publishedBy: admin?.name ?? 'Admin',
          publishedAt: a.createdAt,
        }))
      );
      setFeedbackItems(
        fbList.map((f) => ({
          id: f.id,
          userName: f.userName ?? f.userId,
          userEmail: f.userEmail ?? '',
          type: f.type,
          subject: f.subject,
          message: f.message,
          status: f.status,
          adminNote: f.adminNote,
          createdAt: f.createdAt,
          updatedAt: f.updatedAt,
        }))
      );
      setActivityLogs(
        logs.map((l) => ({
          id: l.id,
          adminName: l.adminName,
          action: l.action,
          targetType: l.targetType,
          details: l.details,
          createdAt: l.createdAt,
        }))
      );
    } finally {
      setLoadingData(false);
    }
  }, [isAuthenticated, isDemoMode, admin?.name]);

  useEffect(() => {
    if (isAuthenticated && !isDemoMode) {
      void refreshAdminData();
    }
  }, [isAuthenticated, isDemoMode, refreshAdminData]);

  const appendDemoLog = (
    action: string,
    targetType: ActivityLogItem['targetType'],
    details: string
  ) => {
    setActivityLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        adminName: admin?.name ?? 'Admin',
        action,
        targetType,
        details,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const updateUserStatus = async (userId: string, status: UserStatus) => {
    if (!isDemoMode) {
      await adminApi.updateUserStatus(userId, status);
      await refreshAdminData();
      return;
    }

    const target = users.find((u) => u.id === userId);
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, status } : u))
    );
    if (target) {
      appendDemoLog(
        `USER_${status}`,
        'USER',
        `Changed account status of ${target.email} from ${target.status} to ${status}.`
      );
    }
  };

  const createCategory = async (payload: {
    name: string;
    color: string;
    icon: string;
  }) => {
    if (!isDemoMode) {
      await adminApi.createCategory(payload);
      await refreshAdminData();
      return;
    }
    const slug = payload.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const created: CategoryDTO = {
      id: `cat-${slug}-${Date.now()}`,
      name: payload.name.trim(),
      slug,
      icon: payload.icon,
      color: payload.color,
      isDefault: true,
      isActive: true,
      userId: null,
    };
    setCategories((prev) => [...prev, created]);
    appendDemoLog(
      'CATEGORY_CREATED',
      'CATEGORY',
      `Created global default category "${created.name}".`
    );
  };

  const updateCategory = async (
    id: string,
    payload: { name: string; color: string; icon: string }
  ) => {
    if (!isDemoMode) {
      await adminApi.updateCategory(id, payload);
      await refreshAdminData();
      return;
    }
    const existing = categories.find((c) => c.id === id);
    setCategories((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              name: payload.name.trim(),
              color: payload.color,
              icon: payload.icon,
            }
          : c
      )
    );
    appendDemoLog(
      'CATEGORY_MODIFIED',
      'CATEGORY',
      `Updated category "${existing?.name ?? id}" to "${payload.name.trim()}".`
    );
  };

  const toggleCategoryActive = async (id: string) => {
    const existing = categories.find((c) => c.id === id);
    if (!existing) return;
    const nextActive = !existing.isActive;

    if (!isDemoMode) {
      await adminApi.updateCategory(id, { isActive: nextActive });
      await refreshAdminData();
      return;
    }

    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isActive: nextActive } : c))
    );
    appendDemoLog(
      nextActive ? 'CATEGORY_ACTIVATED' : 'CATEGORY_DEACTIVATED',
      'CATEGORY',
      `${nextActive ? 'Activated' : 'Deactivated'} category "${existing.name}".`
    );
  };

  const publishAnnouncement = async (payload: {
    type: 'ANNOUNCEMENT' | 'MAINTENANCE';
    title: string;
    message: string;
  }) => {
    if (!isDemoMode) {
      await adminApi.publishAnnouncement(payload);
      await refreshAdminData();
      return;
    }

    const item: PlatformAnnouncement = {
      id: `ann-${Date.now()}`,
      type: payload.type,
      title: payload.title.trim(),
      message: payload.message.trim(),
      publishedBy: admin?.name ?? 'Admin',
      publishedAt: new Date().toISOString(),
    };
    setAnnouncements((prev) => [item, ...prev]);
    appendDemoLog(
      'ANNOUNCEMENT_PUBLISHED',
      'NOTIFICATION',
      `Published ${payload.type}: "${item.title}".`
    );
  };

  const updateFeedbackItem = async (
    id: string,
    payload: { status: FeedbackStatus; adminNote?: string }
  ) => {
    if (!isDemoMode) {
      await adminApi.updateFeedback(id, payload);
      await refreshAdminData();
      return;
    }
    setFeedbackItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: payload.status,
              adminNote: payload.adminNote ?? item.adminNote,
              updatedAt: new Date().toISOString(),
            }
          : item
      )
    );
    appendDemoLog(
      'FEEDBACK_UPDATED',
      'FEEDBACK',
      `Updated support ticket ${id} to ${payload.status}.`
    );
  };

  const recordSettingsChange = (summary: string) => {
    if (isDemoMode) {
      appendDemoLog('SETTINGS_MODIFIED', 'SYSTEM', summary);
    } else {
      void refreshAdminData();
    }
  };

  return (
    <AdminPlatformContext.Provider
      value={{
        users,
        categories,
        announcements,
        feedbackItems,
        activityLogs,
        overview,
        loadingData,
        refreshAdminData,
        updateUserStatus,
        createCategory,
        updateCategory,
        toggleCategoryActive,
        publishAnnouncement,
        updateFeedbackItem,
        recordSettingsChange,
      }}
    >
      {children}
    </AdminPlatformContext.Provider>
  );
}

export function useAdminPlatform() {
  const ctx = useContext(AdminPlatformContext);
  if (!ctx) {
    throw new Error(
      'useAdminPlatform must be used inside AdminPlatformProvider'
    );
  }
  return ctx;
}
