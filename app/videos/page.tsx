"use client";

import {
  VIDEO_CATEGORIES,
  VIDEO_SUBCATEGORIES,
  getCategoryLabel,
  getSubcategoryLabel,
} from "@/lib/videoCategories";
import { useCollection, DocData } from "@/lib/useCollection";
import { useTranslation } from "@/i18n/LanguageContext";
import DataTable from "@/components/DataTable";
import FilterBar from "@/components/FilterBar";
import FormModal, { FieldConfig } from "@/components/FormModal";
import PageHeader from "@/components/PageHeader";
import { useTableSearch } from "@/lib/useTableSearch";
import { thumbnailOf, thumbnailHint } from "@/lib/itemImages";
import { useFormModal } from "@/lib/useFormModal";
import { formTitleKey } from "@/lib/formValues";

export default function VideosPage() {
  const { t } = useTranslation();
  const { data, loading, add, update, remove } = useCollection("VideosExclusivos");
  const { search, setSearch, filtered } = useTableSearch(data, "name");
  const modal = useFormModal();

  const fields: FieldConfig[] = [
    { key: "name", label: t("videos.fields.name"), type: "text", required: true },
    { key: "description", label: t("videos.fields.description"), type: "textarea", required: true },
    { key: "video", label: t("videos.fields.video"), type: "file-upload", requiredOneOf: "videoSource", requiredOneOfLabel: t("videos.videoSource"), oneOfRequired: true, storagePath: "videos", accept: "video/*", uploadLabel: t("form.uploadVideo"), durationField: "time" },
    { key: "url", label: t("videos.fields.url"), type: "youtube-url", requiredOneOf: "videoSource" },
    { key: "image", label: t("form.mainImage"), type: "image-upload", required: true, storagePath: "videos/images", uploadLabel: t("form.uploadImage"), hint: t("form.mainImageHint") },
    { key: "thumbnail", label: t("form.thumbnail"), type: "image-upload", storagePath: "videos/thumbnails", uploadLabel: t("form.uploadImage"), hint: thumbnailHint(t, "videos") },
    { key: "category", label: t("videos.fields.category"), type: "select", options: VIDEO_CATEGORIES, required: true },
    {
      key: "subCategory",
      label: t("videos.fields.subcategory"),
      type: "select",
      required: true,
      dependsOn: "category",
      optionsByDependency: VIDEO_SUBCATEGORIES,
    },
    { key: "time", label: t("videos.fields.time"), type: "text" },
    { key: "dateAdded", label: t("videos.fields.dateAdded"), type: "datetime" },
    { key: "premium", label: t("videos.fields.premium"), type: "checkbox" },
  ];

  const columns = [
    {
      key: "image",
      label: t("form.thumbnail"),
      render: (_value: unknown, row: DocData) => {
        const src = thumbnailOf(row);
        return src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="w-10 h-10 rounded-lg object-cover border border-[var(--border)]" />
        ) : (
          <span className="text-[var(--text-muted)]">—</span>
        );
      },
    },
    { key: "name", label: t("videos.fields.name") },
    {
      key: "category",
      label: t("videos.fields.category"),
      render: (value: unknown, row: DocData) => {
        const catLabel = getCategoryLabel(String(value ?? ""));
        const subLabel = row.subCategory
          ? getSubcategoryLabel(String(value ?? ""), String(row.subCategory))
          : null;
        return (
          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent)] w-fit">
              {catLabel}
            </span>
            {subLabel && (
              <span className="text-[12px] text-[var(--text-secondary)]">{subLabel}</span>
            )}
          </div>
        );
      },
    },
    { key: "time", label: t("common.time") },
    {
      key: "premium",
      label: t("videos.fields.premium"),
      render: (value: unknown) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${
            value ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"
          }`}
        >
          {value ? t("common.premium") : t("common.free")}
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={t("videos.title")}
        count={data.length}
        onAdd={modal.openCreate}
        addLabel={t("videos.addLabel")}
      />
      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={t("common.searchByName")}
        resultCount={filtered.length}
        totalCount={data.length}
      />
      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        onEdit={modal.openEdit}
        onDuplicate={modal.openDuplicate}
        onDelete={async (id) => {
          if (!confirm(t("videos.confirmDelete"))) return;
          try {
            await remove(id);
          } catch (err) {
            alert(`${t("form.deleteError")} ${err instanceof Error ? err.message : String(err)}`);
          }
        }}
      />
      <FormModal
        title={t(formTitleKey("videos", modal.mode))}
        fields={fields}
        open={modal.open}
        onClose={modal.close}
        onSubmit={async (formData) => {
          if (modal.editing) await update(modal.editing.id, formData);
          else await add(formData);
        }}
        initialData={modal.record}
        mode={modal.mode}
      />
    </div>
  );
}
