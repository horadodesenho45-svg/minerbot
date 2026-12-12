import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppSidebar } from './app-sidebar'
import { Topbar } from './topbar'
import { catalogService } from '@/lib/data/catalog-service'

export async function AppShell({ children }: { children: React.ReactNode }) {
  const meta = await catalogService.getMeta()
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="min-w-0 bg-background">
          <Topbar source={meta.source} dataEnd={meta.dataEnd} />
          <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-4 py-6 md:px-6 lg:px-8">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
