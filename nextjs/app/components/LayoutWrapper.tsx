'use client'

import ConditionalLayout from './ConditionalLayout'

export default function LayoutWrapper({ children }: { children: React.ReactNode }) {
  return <ConditionalLayout>{children}</ConditionalLayout>
}

