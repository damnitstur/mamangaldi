"use client"

import * as React from "react"
import { Link } from "react-router-dom"
import { type LucideIcon, ChevronRight } from "lucide-react"

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

interface SubItem {
  title: string
  url: string
  isActive?: boolean
}

interface MenuItem {
  title: string
  url?: string
  icon?: React.ComponentType<any> | any
  isActive?: boolean
  isGroup?: boolean
  items?: SubItem[]
  hasSeparator?: boolean
}

export function NavMain({ items }: { items: MenuItem[] }) {
  // Accordion state: only one menu can be open at a time
  const [activeMenu, setActiveMenu] = React.useState<string | null>(null)
  const { isMobile, setOpenMobile } = useSidebar()

  const toggleExpand = (title: string) => {
    // If clicking the same menu, close it. Otherwise, open the new menu and close the previous one.
    setActiveMenu((prev) => (prev === title ? null : title))
  }

  const handleNavClick = () => {
    if (isMobile) setOpenMobile(false)
  }

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Menu</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
          const content = (() => {
            // If it's a group with submenu items
            if (item.isGroup && item.items && item.items.length > 0) {
              const isExpanded = activeMenu === item.title || item.isActive

              return (
                <Collapsible
                  key={item.title}
                  open={isExpanded}
                  onOpenChange={() => toggleExpand(item.title)}
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton>
                        {item.icon && <item.icon />}
                        <span>{item.title}</span>
                        <ChevronRight className="ml-auto h-4 w-4 transition-transform duration-200" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>

                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {item.items.map((subItem) => (
                          <SidebarMenuSubItem key={subItem.title}>
                            <SidebarMenuSubButton asChild isActive={subItem.isActive}>
                              <Link to={subItem.url} onClick={handleNavClick}>
                                {subItem.title}
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              )
            }

            // Regular menu item without submenu
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton asChild isActive={item.isActive}>
                  <Link to={item.url || "/"} onClick={handleNavClick}>
                    {item.icon && <item.icon />}
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })()

          if (item.hasSeparator) {
            return (
              <React.Fragment key={item.title}>
                <SidebarSeparator className="my-2" />
                {content}
              </React.Fragment>
            )
          }

          return content
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
