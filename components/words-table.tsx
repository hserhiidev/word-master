"use client";

import { useEffect, useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import { Category, Word } from "@/types/type";
import { createClient } from "@/lib/supabase/client";
import AddWordModal from "./add-word-modal";

const PlusIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
  >
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

// ─── icons (inline SVG щоб не тягнути бібліотеку) ───────────
const EyeIcon = ({ crossed }: { crossed?: boolean }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    {crossed ? (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </>
    ) : (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </>
    )}
  </svg>
);

const SearchIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const SortIcon = ({ dir }: { dir: false | "asc" | "desc" }) => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    style={{
      opacity: dir ? 1 : 0.3,
      transition: "transform 0.2s",
      transform: dir === "desc" ? "rotate(180deg)" : "none",
    }}
  >
    <polyline points="18 15 12 9 6 15" />
  </svg>
);

// ─── column helper ───────────────────────────────────────────
const columnHelper = createColumnHelper<Word>();

const columns = [
  columnHelper.accessor("word_en", {
    id: "word_en",
    header: "English",
    cell: (info) => info.getValue(),
  }),
  columnHelper.accessor("word_ua", {
    id: "word_ua",
    header: "Переклад",
    cell: (info) => info.getValue(),
  }),
];

// ─── component ───────────────────────────────────────────────
export default function WordsTable() {
  const [words, setWords] = useState<Word[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    word_en: true,
    word_ua: true,
  });

  // фільтр "нові / старі / за категорією"
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const supabase = createClient();

  // ─── fetch data ─────────────────────────────────────────────
  async function fetchWords() {
    setLoading(true);
    setError(null);

    const [wordsRes, catsRes] = await Promise.all([
      supabase
        .from("words_with_category")
        .select("*")
        .order("created_at", { ascending: sortOrder === "oldest" }),
      supabase.from("categories").select("*").order("name"),
    ]);

    if (wordsRes.error) {
      setError(wordsRes.error.message);
      setLoading(false);
      return;
    }
    if (catsRes.error) {
      setError(catsRes.error.message);
      setLoading(false);
      return;
    }

    let filtered = wordsRes.data as Word[];
    if (categoryFilter !== "all") {
      filtered = filtered.filter((w) => w.category_id === categoryFilter);
    }

    setWords(filtered);
    setCategories(catsRes.data as Category[]);
    setLoading(false);
  }

  useEffect(() => {
    fetchWords();
  }, [sortOrder, categoryFilter]);

  // ─── table ──────────────────────────────────────────────────
  const table = useReactTable({
    data: words,
    columns,
    state: {
      globalFilter,
      columnFilters,
      sorting,
      columnVisibility,
    },
    onGlobalFilterChange: setGlobalFilter,
    onColumnFiltersChange: setColumnFilters,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    globalFilterFn: "includesString",
  });

  const visibleRows = table.getRowModel().rows;
  const totalRows = words.length;
  const filteredRows = visibleRows.length;

  // ─── render ─────────────────────────────────────────────────
  return (
    <div style={styles.wrapper}>
      {/* ── MODAL ── */}
      <AddWordModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onWordAdded={() => fetchWords()}
      />

      {/* ── TOOLBAR ── */}
      <div style={styles.toolbar}>
        {/* пошук */}
        <div style={styles.searchWrap}>
          <span style={styles.searchIcon}>
            <SearchIcon />
          </span>
          <input
            style={styles.searchInput}
            placeholder="Пошук слова або перекладу…"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
          />
          {globalFilter && (
            <button style={styles.clearBtn} onClick={() => setGlobalFilter("")}>
              ✕
            </button>
          )}
        </div>

        {/* фільтри */}
        <div style={styles.filters}>
          {/* сортування дата */}
          <select
            style={styles.select}
            value={sortOrder}
            onChange={(e) =>
              setSortOrder(e.target.value as "newest" | "oldest")
            }
          >
            <option value="newest">🕐 Нові першими</option>
            <option value="oldest">🕰 Старі першими</option>
          </select>

          {/* категорія */}
          <select
            style={styles.select}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">🏷 Всі категорії</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* приховування колонок */}
        <div style={styles.toggleGroup}>
          <span style={styles.toggleLabel}>Приховати:</span>

          <button
            style={{
              ...styles.toggleBtn,
              ...(columnVisibility.word_en === false
                ? styles.toggleBtnActive
                : {}),
            }}
            onClick={() =>
              setColumnVisibility((v) => ({
                ...v,
                word_en: v.word_en === false ? true : false,
              }))
            }
            title={
              columnVisibility.word_en === false
                ? "Показати англійські"
                : "Сховати англійські"
            }
          >
            <EyeIcon crossed={columnVisibility.word_en === false} />
            English
          </button>

          <button
            style={{
              ...styles.toggleBtn,
              ...(columnVisibility.word_ua === false
                ? styles.toggleBtnActive
                : {}),
            }}
            onClick={() =>
              setColumnVisibility((v) => ({
                ...v,
                word_ua: v.word_ua === false ? true : false,
              }))
            }
            title={
              columnVisibility.word_ua === false
                ? "Показати переклади"
                : "Сховати переклади"
            }
          >
            <EyeIcon crossed={columnVisibility.word_ua === false} />
            Переклад
          </button>
        </div>

        {/* кнопка додати */}
        <button style={styles.addBtn} onClick={() => setModalOpen(true)}>
          <PlusIcon />
          Додати слово
        </button>
      </div>

      {/* ── СТАТИСТИКА ── */}
      <div style={styles.stats}>
        {loading ? (
          <span style={styles.statsText}>Завантаження…</span>
        ) : error ? (
          <span style={{ ...styles.statsText, color: "#ef4444" }}>
            ⚠ {error}
          </span>
        ) : (
          <span style={styles.statsText}>
            Показано <strong>{filteredRows}</strong>
            {filteredRows !== totalRows && (
              <>
                {" "}
                з <strong>{totalRows}</strong>
              </>
            )}{" "}
            слів
          </span>
        )}
      </div>

      {/* ── TABLE ── */}
      {!loading && !error && (
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th
                      key={header.id}
                      style={styles.th}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <div style={styles.thInner}>
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                        <SortIcon dir={header.column.getIsSorted()} />
                      </div>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={2} style={styles.empty}>
                    Нічого не знайдено 🔍
                  </td>
                </tr>
              ) : (
                visibleRows.map((row, i) => (
                  <tr
                    key={row.id}
                    style={{
                      backgroundColor: i % 2 === 0 ? "#ffffff" : "#f9fafb",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.backgroundColor = "#eff6ff")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.backgroundColor =
                        i % 2 === 0 ? "#ffffff" : "#f9fafb")
                    }
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} style={styles.td}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── LOADING SKELETON ── */}
      {loading && (
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>
                  <div style={styles.thInner}>
                    English <SortIcon dir={false} />
                  </div>
                </th>
                <th style={styles.th}>
                  <div style={styles.thInner}>
                    Переклад <SortIcon dir={false} />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 8 }).map((_, i) => (
                <tr
                  key={i}
                  style={{
                    backgroundColor: i % 2 === 0 ? "#ffffff" : "#f9fafb",
                  }}
                >
                  <td style={styles.td}>
                    <div
                      style={{
                        ...styles.skeleton,
                        width: `${60 + Math.random() * 30}%`,
                      }}
                    />
                  </td>
                  <td style={styles.td}>
                    <div
                      style={{
                        ...styles.skeleton,
                        width: `${50 + Math.random() * 40}%`,
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── styles ─────────────────────────────────────────────────
const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    fontFamily: "'Geist', 'Inter', sans-serif",
    maxWidth: "900px",
    margin: "0 auto",
    padding: "24px 16px",
  },
  toolbar: {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
    alignItems: "center",
    marginBottom: "12px",
  },
  searchWrap: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    flex: "1 1 220px",
    minWidth: "180px",
  },
  searchIcon: {
    position: "absolute",
    left: "10px",
    color: "#9ca3af",
    display: "flex",
  },
  searchInput: {
    width: "100%",
    paddingLeft: "36px",
    paddingRight: "32px",
    paddingTop: "8px",
    paddingBottom: "8px",
    border: "1px solid #e5e7eb",
    borderRadius: "8px",
    fontSize: "14px",
    outline: "none",
    backgroundColor: "#fff",
    color: "#111827",
  },
  clearBtn: {
    position: "absolute",
    right: "8px",
    background: "none",
    border: "none",
    cursor: "pointer",
    color: "#9ca3af",
    fontSize: "14px",
    padding: "0 4px",
    lineHeight: 1,
  },
  filters: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },
  select: {
    padding: "8px 12px",
    border: "1px solid #e5e7eb",
    borderRadius: "8px",
    fontSize: "14px",
    backgroundColor: "#fff",
    color: "#374151",
    cursor: "pointer",
    outline: "none",
  },
  toggleGroup: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    marginLeft: "auto",
  },
  toggleLabel: {
    fontSize: "13px",
    color: "#6b7280",
    whiteSpace: "nowrap",
  },
  toggleBtn: {
    display: "flex",
    alignItems: "center",
    gap: "5px",
    padding: "6px 12px",
    border: "1px solid #e5e7eb",
    borderRadius: "8px",
    fontSize: "13px",
    fontWeight: 500,
    cursor: "pointer",
    backgroundColor: "#fff",
    color: "#374151",
    transition: "all 0.15s",
  },
  toggleBtnActive: {
    backgroundColor: "#fff7ed",
    borderColor: "#fed7aa",
    color: "#c2410c",
  },
  stats: {
    marginBottom: "8px",
  },
  statsText: {
    fontSize: "13px",
    color: "#6b7280",
  },
  tableWrap: {
    borderRadius: "12px",
    border: "1px solid #e5e7eb",
    overflow: "hidden",
    boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  th: {
    backgroundColor: "#1a56db",
    color: "#ffffff",
    padding: "12px 16px",
    textAlign: "left",
    fontSize: "13px",
    fontWeight: 600,
    userSelect: "none",
    cursor: "pointer",
    letterSpacing: "0.03em",
  },
  thInner: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },
  td: {
    padding: "11px 16px",
    fontSize: "15px",
    color: "#111827",
    borderBottom: "1px solid #f3f4f6",
    transition: "background-color 0.1s",
  },
  empty: {
    padding: "48px",
    textAlign: "center",
    color: "#9ca3af",
    fontSize: "15px",
  },
  skeleton: {
    height: "16px",
    borderRadius: "4px",
    backgroundColor: "#e5e7eb",
    animation: "pulse 1.5s ease-in-out infinite",
  },
  addBtn: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    padding: "8px 16px",
    border: "none",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: 600,
    color: "#fff",
    backgroundColor: "#1a56db",
    cursor: "pointer",
    whiteSpace: "nowrap" as const,
    flexShrink: 0,
    transition: "background 0.15s",
  },
};
