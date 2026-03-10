import WordsTable from "@/components/words-table";

export default function WordsPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        backgroundColor: "#f9fafb",
        padding: "32px 16px",
      }}
    >
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        {/* заголовок */}
        <div style={{ marginBottom: "28px" }}>
          <h1
            style={{
              fontSize: "28px",
              fontWeight: 700,
              color: "#111827",
              margin: 0,
              letterSpacing: "-0.02em",
            }}
          >
            📚 Словник
          </h1>
          <p style={{ margin: "6px 0 0", color: "#6b7280", fontSize: "15px" }}>
            Всі слова з можливістю пошуку та фільтрації
          </p>
        </div>

        <WordsTable />
      </div>
    </main>
  );
}
