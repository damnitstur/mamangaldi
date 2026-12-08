"use client"

import * as React from "react"
import { useLocation } from "react-router-dom"
import {
  Home,
  Building2,
  Building,
  Calendar,
  CalendarDays,
  CalendarCheck,
  ClipboardList,
  Users,
  FileText,
  Settings,
  Link2,
  Wrench,
  ShoppingBag,
  BookOpen,
  RefreshCw,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import { TeamSwitcher } from "@/components/team-switcher"
import { GlobalSearch } from "@/components/GlobalSearch"
import { LogoSingle } from "@/components/Logo"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar"
import { useAuth } from "@/context/AuthContext"
import sidebarMenuConfig from "@/config/sidebar-menu.json"

interface NavMenuItem {
  title: string
  url?: string
  icon?: React.ComponentType<any>
  isActive?: boolean
  isGroup?: boolean
  items?: Array<{
    title: string
    url: string
    isActive?: boolean
    requiredPermission?: string
    icon?: React.ComponentType<any>
  }>
  requiredPermission?: string
}

// Icon mapping — semua icon yang digunakan di sidebar-menu.json harus ada di sini
const iconMap: Record<string, React.ComponentType<any>> = {
  Home,
  Building2,
  Building,
  Calendar,
  CalendarDays,
  CalendarCheck,
  ClipboardList,
  Users,
  FileText,
  Settings,
  Link2,
  Wrench,
  ShoppingBag,
  BookOpen,
  RefreshCw,
}

// Team logo using Mamang Aldi SVG emblem with monochrome currentColor
const TeamLogo = (props: any) => (
  <LogoSingle variant="monochrome" {...props} />
)

// Map JSON config to component with icons
const navData = {
  teams: sidebarMenuConfig.teams.map(team => ({
    ...team,
    logo: TeamLogo,
  })),
  navMain: sidebarMenuConfig.navMain.map(item => ({
    ...item,
    icon: item.icon ? iconMap[item.icon] : undefined,
    items: item.items?.map((sub: any) => ({
      ...sub,
      icon: sub.icon ? iconMap[sub.icon] : undefined,
    })),
  })) as NavMenuItem[],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user, userPermissions } = useAuth()
  const location = useLocation()

  const userData = user
    ? {
      name: user.name,
      email: user.email,
      avatar: user.avatar || "",
    }
    : {
      name: "User",
      email: "",
      avatar: "",
    }

  // Helper function to check if a URL is active
  const isUrlActive = (url: string) => {
    if (url === '/admin') {
      return location.pathname === '/admin' || location.pathname === '/'
    }
    return location.pathname.startsWith(url)
  }

  // Filter nav items based on permissions
  const filteredNavMain = navData.navMain
    .map(item => {
      if (item.isGroup && item.items) {
        const filteredItems = item.items.filter(subItem => {
          if (!subItem.requiredPermission) return true
          if (userPermissions?.includes('*')) return true
          return userPermissions?.includes(subItem.requiredPermission) ?? false
        })

        if (filteredItems.length === 0) return null

        return {
          ...item,
          isActive: filteredItems.some(sub => isUrlActive(sub.url)),
          items: filteredItems.map(sub => ({
            ...sub,
            isActive: isUrlActive(sub.url),
          })),
        }
      }

      if (item.requiredPermission) {
        if (!userPermissions?.includes('*') && !userPermissions?.includes(item.requiredPermission)) return null
      }

      return {
        ...item,
        isActive: item.url ? isUrlActive(item.url) : false,
      }
    })
    .filter(Boolean) as NavMenuItem[]

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={navData.teams as any} />
        <GlobalSearch />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={filteredNavMain as any} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={userData} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
