import Sidebar from "./components/Sidebar";
import { RoleProvider } from "./components/RoleContext";
import { getSession } from "@/lib/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  return (
    <RoleProvider session={session}>
      <div className="flex min-h-screen bg-[#F8F7F2] text-[#171717]">
        <Sidebar />
        <main className="flex-1 min-w-0 overflow-y-auto bg-[#F8F7F2]">
          {children}
        </main>
      </div>
    </RoleProvider>
  );
}
