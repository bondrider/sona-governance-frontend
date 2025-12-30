import { PortfolioKanban } from "@/components/PortfolioKanban";
import { AdminSidebar } from "@/components/AdminSidebar";

export default function Portfolio() {
  return (
    <div className="flex h-screen bg-background">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-8">
        <PortfolioKanban />
      </main>
    </div>
  );
}
