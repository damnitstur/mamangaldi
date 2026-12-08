"use client"

import * as React from "react"
import { ChevronsUpDown, Plus, FlaskConical, ShieldCheck } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useAuth } from "@/context/AuthContext"
import { rolePermissionMapping } from "@/config/rolePermissions"

// All available roles for impersonation
const IMPERSONABLE_ROLES = Object.keys(rolePermissionMapping)

export function TeamSwitcher({
  teams,
}: {
  teams: {
    name: string
    logo: React.ComponentType<{ className?: string }>
    plan: string
  }[]
}) {
  const { isMobile } = useSidebar()
  const { user, overrideRole, setOverrideRole } = useAuth()
  const [activeTeam, setActiveTeam] = React.useState(teams[0])

  const isDeveloper = user?.roles?.includes("developer")
  const isImpersonating = !!overrideRole

  if (!activeTeam) {
    return null
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <div
                className={`flex aspect-square size-8 items-center justify-center rounded-lg ${
                  isImpersonating
                    ? "bg-amber-500 text-white"
                    : "bg-sidebar-primary text-sidebar-primary-foreground"
                }`}
              >
                {isImpersonating ? (
                  <FlaskConical className="size-4" />
                ) : (
                  <activeTeam.logo className="size-4" />
                )}
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium flex items-center gap-1.5">
                  {activeTeam.name}
                  {isImpersonating && (
                    <span className="text-[10px] font-bold bg-amber-500 text-white px-1 py-0.5 rounded leading-none">
                      DEV
                    </span>
                  )}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {isImpersonating ? `Preview: ${overrideRole}` : activeTeam.plan}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            {/* Regular team switcher section */}
            <DropdownMenuLabel className="text-muted-foreground text-xs">
              Workspace
            </DropdownMenuLabel>
            {teams.map((team, index) => (
              <DropdownMenuItem
                key={team.name}
                onClick={() => setActiveTeam(team)}
                className="gap-2 p-2"
              >
                <div className="flex size-6 items-center justify-center rounded-md border">
                  <team.logo className="size-3.5 shrink-0" />
                </div>
                {team.name}
                <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut>
              </DropdownMenuItem>
            ))}

            {/* Developer-only: role impersonation */}
            {isDeveloper && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-amber-500 text-xs flex items-center gap-1">
                  <FlaskConical className="size-3" />
                  Dev: Preview as Role
                </DropdownMenuLabel>

                {/* Reset to real role */}
                {isImpersonating && (
                  <DropdownMenuItem
                    onClick={() => setOverrideRole(null)}
                    className="gap-2 p-2"
                  >
                    <div className="flex size-6 items-center justify-center rounded-md border border-green-500">
                      <ShieldCheck className="size-3.5 shrink-0 text-green-500" />
                    </div>
                    <span className="font-medium">Reset (my real role)</span>
                  </DropdownMenuItem>
                )}

                {IMPERSONABLE_ROLES.map((role) => (
                  <DropdownMenuItem
                    key={role}
                    onClick={() => setOverrideRole(role)}
                    className={`gap-2 p-2 ${overrideRole === role ? "bg-amber-50 dark:bg-amber-950" : ""}`}
                  >
                    <div
                      className={`flex size-6 items-center justify-center rounded-md border text-[10px] font-bold ${
                        overrideRole === role
                          ? "border-amber-500 text-amber-500"
                          : "border-muted-foreground/30 text-muted-foreground"
                      }`}
                    >
                      {role.slice(0, 2).toUpperCase()}
                    </div>
                    {role}
                    {overrideRole === role && (
                      <span className="ml-auto text-[10px] text-amber-500 font-medium">active</span>
                    )}
                  </DropdownMenuItem>
                ))}
              </>
            )}

            {!isDeveloper && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="gap-2 p-2">
                  <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                    <Plus className="size-4" />
                  </div>
                  <div className="text-muted-foreground font-medium">Add team</div>
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
