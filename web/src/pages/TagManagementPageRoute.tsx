import Header from "@/components/Header";
import { TagManagementPage } from "@/features/tag/components/TagManagementPage";

export default function TagManagementPageRoute() {
  return (
    <main className="min-h-screen bg-muted/40 text-foreground">
      <Header />
      {/* ★M44-05(CHANGE-244 a): 表のページ。デスクトップの幅では画面いっぱい(旧 max-w-7xl)。px-4 は残す */}
      <div className="max-w-none mx-auto px-4 py-6" data-page-width="table">
        <TagManagementPage />
      </div>
    </main>
  );
}
