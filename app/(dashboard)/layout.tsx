import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Brain, Users, MessageSquare, Settings, LogOut } from "lucide-react";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  async function signOut() {
    "use server";
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/login");
  }

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: Brain },
    { href: "/dashboard/clients", label: "Clients", icon: Users },
    { href: "/dashboard/ask", label: "Ask anything", icon: MessageSquare },
    { href: "/dashboard/settings", label: "Settings", icon: Settings }
  ];

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-56 border-r bg-white flex flex-col no-print">
        <div className="p-4 border-b flex items-center gap-2">
          <Brain className="h-6 w-6 text-blue-600" />
          <span className="font-semibold text-sm">FreelanceBrain</span>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href}
              className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors">
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t">
          <form action={signOut}>
            <button type="submit" className="flex w-full items-center gap-2.5 px-3 py-2 rounded-md text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors">
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </form>
          <p className="px-3 pt-2 text-xs text-gray-400 truncate">{user.email}</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
