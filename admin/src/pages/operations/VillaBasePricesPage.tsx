import React, { useState, useEffect } from 'react'
import { ProtectedPage } from '@/components/ProtectedPage'
import { useNavigate } from 'react-router-dom'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Loader2, MoreVertical, Plus, Search, Trash2, Edit } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import VillaBasePriceApiClient, { VillaBasePrice } from '@/api/VillaBasePriceApiClient'
import { formatRupiah } from '@/utils/formatters'

export default function VillaBasePricesPage() {
  const navigate = useNavigate()
  const { user, isLoading: authLoading } = useAuth()

  const [prices, setPrices] = useState<VillaBasePrice[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login')
    }
  }, [user, authLoading, navigate])

  useEffect(() => {
    if (user) {
      loadPrices()
    }
  }, [page, searchQuery, user])

  const loadPrices = async () => {
    try {
      setLoading(true)
      const data = await VillaBasePriceApiClient.getPrices(page, { search: searchQuery })
      setPrices(data.data)
      setTotalPages(data.last_page)
    } catch (err: any) {
      setError('Failed to load prices')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this pricing configuration?')) return

    try {
      await VillaBasePriceApiClient.deletePrice(id)
      loadPrices()
    } catch (err) {
      alert('Failed to delete pricing')
    }
  }

  if (authLoading) return null

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
      <AdminLayout 
        title="Base Prices" 
        rightContent={
          <Button onClick={() => navigate('/admin/villa-base-prices/create')}>
            <Plus className="mr-2 h-4 w-4" /> Add Price
          </Button>
        }
        contentClassName="flex flex-col gap-4 p-0 md:p-0"
      >
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold tracking-tight">Villa Base Prices</h1>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search villa..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-8">
            {/* Table 1: Default Pricing */}
            <div className="space-y-3">
              <h2 className="text-lg font-semibold tracking-tight">Harga Acuan (Default Pricing)</h2>
              <p className="text-sm text-muted-foreground -mt-2">
                Harga standar yang berlaku jika tidak ada harga spesifik admin. Hanya bisa dirubah oleh Super Admin atau Developer.
              </p>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Villa</TableHead>
                      <TableHead>Admin</TableHead>
                      <TableHead>Weekday</TableHead>
                      <TableHead>Friday</TableHead>
                      <TableHead>Weekend</TableHead>
                      <TableHead className="w-[80px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center">
                          <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                        </TableCell>
                      </TableRow>
                    ) : prices.filter(p => !p.admin_id).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                          No default pricing configurations found on this page.
                        </TableCell>
                      </TableRow>
                    ) : (
                      prices.filter(p => !p.admin_id).map((price) => (
                        <TableRow key={price.id}>
                          <TableCell className="font-medium">
                            {price.villa?.nama_villa || 'Unknown Villa'}
                          </TableCell>
                          <TableCell>
                            <span className="text-muted-foreground italic">Default (All Admins)</span>
                          </TableCell>
                          <TableCell>{formatRupiah(price.weekday_price)}</TableCell>
                          <TableCell>
                            {price.friday_price ? formatRupiah(price.friday_price) : '-'}
                          </TableCell>
                          <TableCell>
                            {price.weekend_price ? formatRupiah(price.weekend_price) : '-'}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <span className="sr-only">Open menu</span>
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {(user?.roles?.includes('super_admin') || 
                                  user?.roles?.includes('developer') || 
                                  (price.admin_id !== null && price.admin_id === user?.id)) ? (
                                  <>
                                    <DropdownMenuItem onClick={() => navigate(`/admin/villa-base-prices/${price.id}/edit`)}>
                                      <Edit className="mr-2 h-4 w-4" /> Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleDelete(price.id)} className="text-destructive focus:text-destructive">
                                      <Trash2 className="mr-2 h-4 w-4" /> Delete
                                    </DropdownMenuItem>
                                  </>
                                ) : (
                                  <DropdownMenuItem disabled>
                                    No actions available (Reference Only)
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Table 2: Admin Specific Pricing */}
            <div className="space-y-3">
              <h2 className="text-lg font-semibold tracking-tight">Harga Spesifik Admin</h2>
              <p className="text-sm text-muted-foreground -mt-2">
                Harga khusus yang hanya berlaku untuk admin tertentu.
              </p>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Villa</TableHead>
                      <TableHead>Admin</TableHead>
                      <TableHead>Weekday</TableHead>
                      <TableHead>Friday</TableHead>
                      <TableHead>Weekend</TableHead>
                      <TableHead className="w-[80px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center">
                          <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                        </TableCell>
                      </TableRow>
                    ) : prices.filter(p => p.admin_id).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                          No admin-specific pricing configurations found on this page.
                        </TableCell>
                      </TableRow>
                    ) : (
                      prices.filter(p => p.admin_id).map((price) => (
                        <TableRow key={price.id}>
                          <TableCell className="font-medium">
                            {price.villa?.nama_villa || 'Unknown Villa'}
                          </TableCell>
                          <TableCell>
                            {price.admin ? price.admin.name : 'Unknown Admin'}
                          </TableCell>
                          <TableCell>{formatRupiah(price.weekday_price)}</TableCell>
                          <TableCell>
                            {price.friday_price ? formatRupiah(price.friday_price) : '-'}
                          </TableCell>
                          <TableCell>
                            {price.weekend_price ? formatRupiah(price.weekend_price) : '-'}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <span className="sr-only">Open menu</span>
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {(user?.roles?.includes('super_admin') || 
                                  user?.roles?.includes('developer') || 
                                  (price.admin_id !== null && price.admin_id === user?.id)) ? (
                                  <>
                                    <DropdownMenuItem onClick={() => navigate(`/admin/villa-base-prices/${price.id}/edit`)}>
                                      <Edit className="mr-2 h-4 w-4" /> Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleDelete(price.id)} className="text-destructive focus:text-destructive">
                                      <Trash2 className="mr-2 h-4 w-4" /> Delete
                                    </DropdownMenuItem>
                                  </>
                                ) : (
                                  <DropdownMenuItem disabled>
                                    No actions available
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-2 py-4">
            <div className="flex-1 text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </div>
            <div className="space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
      </AdminLayout>
    </ProtectedPage>
  )
}
