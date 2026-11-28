import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import type { SkillCategoryItem, SkillItem } from '../../data/portfolioData';
import {
  createSkillCategoryInDb,
  deleteSkillCategoryInDb,
  deleteSkillInDb,
  renameSkillCategoryInDb,
  swapSkillCategoryOrderInDb,
  swapSkillOrderInDb,
  toggleSkillEnabledInDb,
  upsertSkillInDb,
  type SkillInput,
} from '../../lib/cmsService';
import { isUuid } from '../../lib/portfolioService';

interface SkillsManagerProps {
  skillCategories: SkillCategoryItem[];
  skills: SkillItem[];
  tableReady: boolean;
  onSaved: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const PROFICIENCY_LEVELS = ['Foundational', 'Intermediate', 'Advanced', 'Expert'];

export default function SkillsManager({
  skillCategories,
  skills,
  tableReady,
  onSaved,
  onNotify,
}: SkillsManagerProps) {
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');

  // Category creation / rename
  const [newCategoryName, setNewCategoryName] = useState('');
  const [creatingCat, setCreatingCat] = useState(false);
  const [renamingCatId, setRenamingCatId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteCatTarget, setDeleteCatTarget] = useState<SkillCategoryItem | null>(null);

  // Skill Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<SkillItem | null>(null);
  const [skillForm, setSkillForm] = useState<SkillInput>({
    name: '',
    categoryId: null,
    categoryName: skillCategories[0]?.name || 'Other',
    proficiencyLevel: 'Intermediate',
    iconUrl: '',
    description: '',
    displayOrder: 1,
    isEnabled: true,
  });
  const [savingSkill, setSavingSkill] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteSkillTarget, setDeleteSkillTarget] = useState<SkillItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    skillCategories.forEach((c) => map.set(c.name, 0));
    skills.forEach((s) => map.set(s.category, (map.get(s.category) ?? 0) + 1));
    return map;
  }, [skillCategories, skills]);

  const filteredSkills = useMemo(() => {
    if (selectedCategoryFilter === 'All') return skills;
    return skills.filter((s) => s.category === selectedCategoryFilter);
  }, [skills, selectedCategoryFilter]);

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    const clean = newCategoryName.trim();
    if (!clean) {
      onNotify('error', 'Enter a skill category name.');
      return;
    }
    setCreatingCat(true);
    try {
      const nextOrder =
        skillCategories.length === 0
          ? 1
          : Math.max(...skillCategories.map((c) => c.displayOrder || 0)) + 1;
      await createSkillCategoryInDb(clean, nextOrder);
      await onSaved();
      setNewCategoryName('');
      onNotify('success', `Created skill category "${clean}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to create category.');
    } finally {
      setCreatingCat(false);
    }
  };

  const handleRenameCategory = async (cat: SkillCategoryItem) => {
    const clean = renameValue.trim();
    if (!clean || clean === cat.name) {
      setRenamingCatId(null);
      return;
    }
    try {
      await renameSkillCategoryInDb(cat.id, cat.name, clean);
      await onSaved();
      setRenamingCatId(null);
      onNotify('success', `Renamed "${cat.name}" to "${clean}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to rename category.');
    }
  };

  const handleMoveCategory = async (index: number, dir: 'up' | 'down') => {
    const targetIdx = dir === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= skillCategories.length) return;
    const a = skillCategories[index];
    const b = skillCategories[targetIdx];
    const orderA = a.displayOrder === b.displayOrder ? index + 1 : a.displayOrder;
    const orderB = a.displayOrder === b.displayOrder ? targetIdx + 1 : b.displayOrder;
    try {
      await swapSkillCategoryOrderInDb(
        { id: a.id, displayOrder: orderA },
        { id: b.id, displayOrder: orderB }
      );
      await onSaved();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to reorder category.');
    }
  };

  const openAddSkill = () => {
    const firstCat = skillCategories[0];
    const nextOrder =
      skills.length === 0 ? 1 : Math.max(...skills.map((s) => s.displayOrder || 0)) + 1;
    setEditingSkill(null);
    setSkillForm({
      name: '',
      categoryId: firstCat?.id ?? null,
      categoryName: firstCat?.name ?? 'Other',
      proficiencyLevel: 'Intermediate',
      iconUrl: '',
      description: '',
      displayOrder: nextOrder,
      isEnabled: true,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEditSkill = (item: SkillItem) => {
    if (!isUuid(item.id)) {
      onNotify('error', 'Seed CMS defaults from the Dashboard first before editing fallback skills.');
      return;
    }
    const matchingCat = skillCategories.find(
      (c) => c.id === item.categoryId || c.name.toLowerCase() === item.category.toLowerCase()
    );
    setEditingSkill(item);
    setSkillForm({
      name: item.name,
      categoryId: matchingCat?.id ?? item.categoryId ?? null,
      categoryName: matchingCat?.name ?? item.category,
      proficiencyLevel: item.proficiencyLevel ?? 'Intermediate',
      iconUrl: item.iconUrl ?? '',
      description: item.context,
      displayOrder: item.displayOrder || 1,
      isEnabled: item.isEnabled !== false,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveSkill = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!skillForm.name.trim()) {
      setFormError('Skill name is required.');
      return;
    }
    setSavingSkill(true);
    try {
      const cat = skillCategories.find((c) => c.name === skillForm.categoryName);
      await upsertSkillInDb(
        {
          ...skillForm,
          categoryId: cat?.id ?? skillForm.categoryId ?? null,
        },
        editingSkill?.id
      );
      await onSaved();
      setModalOpen(false);
      onNotify(
        'success',
        editingSkill ? `Updated skill "${skillForm.name}".` : `Added skill "${skillForm.name}".`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save skill.');
    } finally {
      setSavingSkill(false);
    }
  };

  const handleMoveSkill = async (globalIdx: number, dir: 'up' | 'down') => {
    const targetIdx = dir === 'up' ? globalIdx - 1 : globalIdx + 1;
    if (targetIdx < 0 || targetIdx >= skills.length) return;
    const a = skills[globalIdx];
    const b = skills[targetIdx];
    const orderA = a.displayOrder === b.displayOrder ? globalIdx + 1 : a.displayOrder;
    const orderB = a.displayOrder === b.displayOrder ? targetIdx + 1 : b.displayOrder;
    try {
      await swapSkillOrderInDb(
        { id: a.id, displayOrder: orderA },
        { id: b.id, displayOrder: orderB }
      );
      await onSaved();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to reorder skill.');
    }
  };

  const handleToggleSkill = async (item: SkillItem) => {
    try {
      await toggleSkillEnabledInDb(item.id, !item.isEnabled);
      await onSaved();
      onNotify(
        'success',
        item.isEnabled ? `Disabled "${item.name}".` : `Enabled "${item.name}".`
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to toggle skill.');
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      if (deleteSkillTarget) {
        await deleteSkillInDb(deleteSkillTarget.id);
        onNotify('success', `Deleted skill "${deleteSkillTarget.name}".`);
        setDeleteSkillTarget(null);
      } else if (deleteCatTarget) {
        await deleteSkillCategoryInDb(deleteCatTarget.id);
        onNotify('success', `Deleted skill category "${deleteCatTarget.name}".`);
        setDeleteCatTarget(null);
      }
      await onSaved();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Delete operation failed.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      {!tableReady && (
        <div className="border border-[#D7192D]/60 bg-[#D7192D]/10 px-4 py-3 text-xs text-[#F5F5F5]">
          Run <code className="text-[#D7192D]">supabase/migrations/004_portfolio_customization_cms.sql</code>{' '}
          first to manage Skills &amp; Categories in Supabase.
        </div>
      )}

      {/* Skill Categories Management */}
      <div className="border border-[#292929] bg-[#0C0C0C] p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#292929] pb-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
              Technical Capabilities / SKILLS &amp; TOOLING
            </p>
            <h2 className="mt-1 font-display text-xl font-bold uppercase text-[#F5F5F5]">
              Skill Categories ({skillCategories.length})
            </h2>
          </div>

          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New skill category..."
              className="border border-[#292929] bg-[#080808] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
            />
            <button
              type="submit"
              disabled={creatingCat}
              className="inline-flex items-center gap-1.5 border border-[#D7192D] bg-[#D7192D] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] hover:bg-transparent disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Category</span>
            </button>
          </form>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {skillCategories.map((cat, idx) => {
            const count = categoryCounts.get(cat.name) ?? 0;
            const isRenaming = renamingCatId === cat.id;

            return (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 border border-[#292929] bg-[#080808] p-3.5"
              >
                <div className="min-w-0 flex-1">
                  {isRenaming ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleRenameCategory(cat);
                          } else if (e.key === 'Escape') {
                            setRenamingCatId(null);
                          }
                        }}
                        autoFocus
                        className="w-full border border-[#D7192D] bg-[#0C0C0C] px-2 py-1 text-xs text-[#F5F5F5] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleRenameCategory(cat)}
                        className="border border-[#D7192D] bg-[#D7192D] p-1 text-[#F5F5F5]"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="truncate text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]">
                        {cat.name}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#999999]">
                        {count} {count === 1 ? 'skill' : 'skills'}
                      </p>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMoveCategory(idx, 'up')}
                    aria-label={`Move ${cat.name} up`}
                    className="border border-[#292929] p-1 text-[#999999] hover:border-[#D7192D] hover:text-[#F5F5F5] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === skillCategories.length - 1}
                    onClick={() => void handleMoveCategory(idx, 'down')}
                    aria-label={`Move ${cat.name} down`}
                    className="border border-[#292929] p-1 text-[#999999] hover:border-[#D7192D] hover:text-[#F5F5F5] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingCatId(cat.id);
                      setRenameValue(cat.name);
                    }}
                    aria-label={`Rename ${cat.name}`}
                    className="border border-[#292929] p-1 text-[#999999] hover:border-[#D7192D] hover:text-[#F5F5F5]"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteCatTarget(cat)}
                    aria-label={`Delete ${cat.name}`}
                    className="border border-[#292929] p-1 text-[#999999] hover:border-[#D7192D] hover:text-[#D7192D]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Skills Header & Filter */}
      <div className="flex flex-col justify-between gap-4 border border-[#292929] bg-[#0C0C0C] p-5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-xl font-bold uppercase text-[#F5F5F5]">
            Skills ({filteredSkills.length})
          </h2>
          <select
            aria-label="Filter skills by category"
            value={selectedCategoryFilter}
            onChange={(e) => setSelectedCategoryFilter(e.target.value)}
            className="border border-[#292929] bg-[#080808] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
          >
            <option value="All">All Categories ({skills.length})</option>
            {skillCategories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name} ({categoryCounts.get(c.name) ?? 0})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openAddSkill}
          className="inline-flex items-center gap-2 border border-[#D7192D] bg-[#D7192D] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] hover:bg-transparent"
        >
          <Plus className="h-4 w-4" />
          <span>Add Skill</span>
        </button>
      </div>

      {/* Skills List */}
      {filteredSkills.length === 0 ? (
        <div className="border border-[#292929] bg-[#0C0C0C] p-10 text-center">
          <Wrench className="mx-auto h-7 w-7 text-[#D7192D]" />
          <p className="mt-3 font-display text-xl font-bold uppercase text-[#F5F5F5]">
            No Skills Found
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSkills.map((skill) => {
            const globalIdx = skills.findIndex((s) => s.id === skill.id);
            const canReorder = selectedCategoryFilter === 'All';

            return (
              <div
                key={skill.id}
                className={`flex flex-col justify-between gap-4 border bg-[#0C0C0C] p-4 sm:flex-row sm:items-center ${
                  skill.isEnabled ? 'border-[#292929]' : 'border-[#292929]/50 opacity-70'
                }`}
              >
                <div className="flex items-start gap-4">
                  {canReorder && (
                    <div className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        disabled={globalIdx <= 0}
                        onClick={() => void handleMoveSkill(globalIdx, 'up')}
                        className="border border-[#292929] p-1 text-[#999999] hover:border-[#D7192D] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <span className="font-mono text-[10px] text-[#999999]">
                        #{skill.displayOrder}
                      </span>
                      <button
                        type="button"
                        disabled={globalIdx === skills.length - 1}
                        onClick={() => void handleMoveSkill(globalIdx, 'down')}
                        className="border border-[#292929] p-1 text-[#999999] hover:border-[#D7192D] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="border border-[#292929] bg-[#080808] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#D7192D]">
                        {skill.category}
                      </span>
                      {skill.proficiencyLevel && (
                        <span className="border border-[#292929] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#999999]">
                          {skill.proficiencyLevel}
                        </span>
                      )}
                      {!skill.isEnabled && (
                        <span className="border border-[#292929] px-2 py-0.5 text-[10px] uppercase text-[#999999]">
                          Disabled
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-[#F5F5F5]">{skill.name}</h3>
                    {skill.context && (
                      <p className="mt-1 text-xs leading-relaxed text-[#999999]">{skill.context}</p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleSkill(skill)}
                    className="inline-flex h-8 items-center gap-1.5 border border-[#292929] px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#999999] hover:border-[#D7192D] hover:text-[#F5F5F5]"
                  >
                    {skill.isEnabled ? <Eye className="h-3.5 w-3.5 text-[#D7192D]" /> : <EyeOff className="h-3.5 w-3.5" />}
                    <span>{skill.isEnabled ? 'Enabled' : 'Disabled'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditSkill(skill)}
                    className="inline-flex h-8 items-center gap-1.5 border border-[#292929] px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#F5F5F5] hover:border-[#D7192D]"
                  >
                    <Pencil className="h-3 w-3 text-[#D7192D]" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteSkillTarget(skill)}
                    className="inline-flex h-8 items-center gap-1.5 border border-[#292929] px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#999999] hover:border-[#D7192D] hover:bg-[#D7192D] hover:text-[#F5F5F5]"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Skill Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => !savingSkill && setModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto border border-[#292929] bg-[#0C0C0C] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#292929] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
                  {editingSkill ? 'Edit Skill' : 'New Skill'}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold uppercase text-[#F5F5F5]">
                  {editingSkill ? editingSkill.name : 'Add Technical Skill'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center border border-[#292929] text-[#F5F5F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSkill} className="mt-5 space-y-4" noValidate>
              {formError && (
                <div role="alert" className="border border-[#D7192D] bg-[#D7192D]/10 px-4 py-3 text-xs text-[#F5F5F5]">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                  Skill Name *
                </label>
                <input
                  type="text"
                  required
                  value={skillForm.name}
                  onChange={(e) => setSkillForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Burp Suite, Python, Nmap"
                  className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Category
                  </label>
                  <select
                    value={skillForm.categoryName}
                    onChange={(e) => {
                      const cat = skillCategories.find((c) => c.name === e.target.value);
                      setSkillForm((p) => ({
                        ...p,
                        categoryName: e.target.value,
                        categoryId: cat?.id ?? null,
                      }));
                    }}
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  >
                    {skillCategories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Proficiency Level (Optional)
                  </label>
                  <select
                    value={skillForm.proficiencyLevel ?? ''}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, proficiencyLevel: e.target.value }))
                    }
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  >
                    <option value="">None</option>
                    {PROFICIENCY_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Icon URL (Optional)
                  </label>
                  <input
                    type="text"
                    value={skillForm.iconUrl ?? ''}
                    onChange={(e) => setSkillForm((p) => ({ ...p, iconUrl: e.target.value }))}
                    placeholder="https://..."
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={skillForm.displayOrder}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, displayOrder: Number(e.target.value) }))
                    }
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                  Context / Description
                </label>
                <textarea
                  rows={3}
                  value={skillForm.description}
                  onChange={(e) => setSkillForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="How you apply this skill in security assessments or engineering."
                  className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-3 border border-[#292929] bg-[#080808] px-4 py-3">
                <input
                  type="checkbox"
                  checked={skillForm.isEnabled}
                  onChange={(e) => setSkillForm((p) => ({ ...p, isEnabled: e.target.checked }))}
                  className="h-4 w-4 accent-[#D7192D]"
                />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]">
                  Visible on Public Portfolio
                </span>
              </label>

              <div className="flex justify-end gap-3 border-t border-[#292929] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="border border-[#292929] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#999999]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSkill}
                  className="border border-[#D7192D] bg-[#D7192D] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]"
                >
                  {savingSkill ? 'Saving...' : editingSkill ? 'Save Skill' : 'Add Skill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {(deleteSkillTarget || deleteCatTarget) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!deleting) {
              setDeleteSkillTarget(null);
              setDeleteCatTarget(null);
            }
          }}
        >
          <div
            className="w-full max-w-md border border-[#D7192D] bg-[#0C0C0C] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-[#D7192D]">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="font-display text-xl font-bold uppercase text-[#F5F5F5]">
                {deleteSkillTarget ? 'Delete Skill' : 'Delete Skill Category'}
              </h2>
            </div>
            <p className="mt-3 text-sm text-[#999999]">
              {deleteSkillTarget
                ? `Permanently delete skill "${deleteSkillTarget.name}"?`
                : `Delete category "${deleteCatTarget?.name}"? Linked skills will retain their text category label.`}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setDeleteSkillTarget(null);
                  setDeleteCatTarget(null);
                }}
                className="border border-[#292929] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#999999]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="border border-[#D7192D] bg-[#D7192D] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
