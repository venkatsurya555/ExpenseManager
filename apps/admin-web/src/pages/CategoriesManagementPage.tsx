import type { CategoryDTO } from '@expensemanager/shared';
import { AnimatePresence, motion } from 'framer-motion';
import { Pencil, Plus, Power, X } from 'lucide-react';
import { useState } from 'react';
import { AdminCard, PageTransition } from '../components/ds/MotionPrimitives';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAdminPlatform } from '../context/AdminPlatformContext';

const PRESET_COLORS = [
  '#14452F',
  '#2E7D5B',
  '#7ED957',
  '#58A55C',
  '#0F1412',
  '#E94F37',
  '#F08C4B',
  '#D94336',
  '#6E7C74',
];

export function CategoriesManagementPage() {
  const { categories, createCategory, updateCategory, toggleCategoryActive } =
    useAdminPlatform();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryDTO | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#14452F');
  const [icon, setIcon] = useState('tag');
  const [formError, setFormError] = useState('');

  const openCreate = () => {
    setEditing(null);
    setName('');
    setColor('#14452F');
    setIcon('tag');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryDTO) => {
    setEditing(cat);
    setName(cat.name);
    setColor(cat.color);
    setIcon(cat.icon);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setFormError('Category name must be at least 2 characters.');
      return;
    }
    if (editing) {
      await updateCategory(editing.id, { name, color, icon });
    } else {
      await createCategory({ name, color, icon });
    }
    setModalOpen(false);
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
            Taxonomy Governance
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412] tracking-tight">
            Category Management
          </h1>
          <p className="text-sm text-[#5A6A62]">
            Create, edit, activate, and soft-deactivate default expense
            categories.
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-[#0F1412] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E2B24] transition-colors"
        >
          <Plus className="h-4 w-4 text-[#7ED957]" />
          New Default Category
        </motion.button>
      </div>

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#EDF3EF] border-b border-[#DCE5DF] text-xs uppercase text-[#14452F]">
              <tr>
                <th className="py-3.5 px-5">Category</th>
                <th className="py-3.5 px-5">Slug</th>
                <th className="py-3.5 px-5">Color</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF3EF]">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-[#F4F7F5] transition-colors">
                  <td className="py-3.5 px-5 font-semibold text-[#0F1412]">
                    <span className="inline-flex items-center gap-2.5">
                      <span
                        className="h-3.5 w-3.5 rounded-full ring-2 ring-[#DCE5DF]"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.name}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 font-mono text-xs text-[#5A6A62]">
                    {cat.slug}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-xs text-[#14452F]">
                    {cat.color}
                  </td>
                  <td className="py-3.5 px-5">
                    <StatusBadge
                      status={cat.isActive ? 'ACTIVE' : 'INACTIVE'}
                    />
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DCE5DF] bg-white px-3 py-1 text-xs font-semibold text-[#0F1412] hover:bg-[#EDF3EF]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCategoryActive(cat.id)}
                        className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold ${
                          cat.isActive
                            ? 'border-[#DCE5DF] text-[#5A6A62] hover:bg-[#EDF3EF]'
                            : 'border-[#7ED957]/60 bg-[#E5F7DC] text-[#14452F] hover:bg-[#D4F0C6]'
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" />
                        {cat.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminCard>

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1412]/55 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="w-full max-w-md rounded-3xl bg-white border border-[#DCE5DF] shadow-2xl overflow-hidden"
            >
              <div className="relative overflow-hidden flex items-center justify-between emerald-stripes-bg text-white px-6 py-4">
                <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />
                <h2 className="relative z-10 text-base font-bold font-display">
                  {editing ? 'Edit Category' : 'Create Default Category'}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="relative z-10 rounded-full p-1.5 text-[#D8E6DD] hover:bg-white/15"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6A62] mb-1.5">
                    Category Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Subscriptions"
                    className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-4 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7ED957]/40"
                  />
                  {formError && (
                    <p className="mt-1 text-xs text-[#E94F37]">{formError}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6A62] mb-2">
                    Brand Palette Swatch
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {PRESET_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setColor(hex)}
                        className={`h-7 w-7 rounded-full border-2 transition-transform ${
                          color === hex
                            ? 'border-[#0F1412] scale-115'
                            : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={`Select color ${hex}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-full border border-[#DCE5DF] px-4 py-2 text-sm font-semibold text-[#0F1412] hover:bg-[#F4F7F5]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-full bg-[#0F1412] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E2B24]"
                  >
                    {editing ? 'Save Changes' : 'Create Category'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
