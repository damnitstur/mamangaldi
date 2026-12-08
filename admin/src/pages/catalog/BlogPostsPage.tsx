import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Loader2, Search, Edit2, Trash2, Plus, AlertCircle, FileText, Globe, Eye } from 'lucide-react';
import { blogPostApiClient, BlogPost } from '@/api/BlogPostApiClient';
import { ProtectedPage } from '@/components/ProtectedPage';
import { format } from 'date-fns';
import { toast } from 'sonner';

export default function BlogPostsPage() {
  const navigate = useNavigate();

  // State
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Filters
  const [searchValue, setSearchValue] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Pagination
  const [page, setPage] = useState(1);
  const [perPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    loadBlogPosts();
  }, [page, statusFilter]);

  useEffect(() => {
    const handler = setTimeout(() => {
      loadBlogPosts();
    }, 500);
    return () => clearTimeout(handler);
  }, [searchValue]);

  const loadBlogPosts = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await blogPostApiClient.getBlogPosts(page, perPage, searchValue, statusFilter);

      setPosts(response.data.items || []);
      if (response.data.pagination) {
        setTotalPages(response.data.pagination.last_page || 1);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load blog posts');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus artikel ini?')) {
      return;
    }

    try {
      setLoading(true);
      await blogPostApiClient.deleteBlogPost(id);
      toast.success('Artikel berhasil dihapus');
      loadBlogPosts();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete article');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedPage requiredPermissions={['ViewAny:BlogPost']}>
      <AdminLayout title="Blog & Artikel" contentClassName="space-y-4 p-0 md:p-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Blog & Artikel</h2>
            <p className="text-muted-foreground">
              Kelola postingan artikel dan tips liburan untuk website.
            </p>
          </div>
          <Link to="/admin/blog-posts/create">
            <Button className="flex items-center gap-1">
              <Plus className="h-4 w-4" />
              Tulis Artikel
            </Button>
          </Link>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari judul..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              variant={statusFilter === '' ? 'default' : 'outline'}
              size="sm"
              onClick={() => { setStatusFilter(''); setPage(1); }}
            >
              Semua
            </Button>
            <Button
              variant={statusFilter === 'published' ? 'default' : 'outline'}
              size="sm"
              onClick={() => { setStatusFilter('published'); setPage(1); }}
            >
              Published
            </Button>
            <Button
              variant={statusFilter === 'draft' ? 'default' : 'outline'}
              size="sm"
              onClick={() => { setStatusFilter('draft'); setPage(1); }}
            >
              Draft
            </Button>
          </div>
        </div>

        {/* Table */}
        <div className="border rounded-md bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Artikel</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Author</TableHead>
                <TableHead>Tanggal Rilis</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                  </TableCell>
                </TableRow>
              ) : posts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Belum ada artikel ditemukan.
                  </TableCell>
                </TableRow>
              ) : (
                posts.map((post) => (
                  <TableRow key={post.id} className="hover:bg-muted/30">
                    <TableCell className="font-medium">
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-16 bg-muted rounded overflow-hidden flex-shrink-0 relative border">
                          {post.featured_image ? (
                            <img
                              src={post.featured_image.startsWith('/') ? `https://kuyvillapuncak.com${post.featured_image}` : post.featured_image}
                              alt={post.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <FileText className="h-5 w-5 m-auto text-muted-foreground" />
                          )}
                        </div>
                        <div className="space-y-1">
                          <p className="font-semibold leading-tight line-clamp-1">{post.title}</p>
                          <span className="text-xs text-muted-foreground font-mono">
                            /{post.slug}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {post.status === 'published' ? (
                        <Badge className="bg-green-500 hover:bg-green-600 text-white border-transparent">
                          Published
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          Draft
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      {post.author?.name || 'System'}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">
                      {post.published_at
                        ? format(new Date(post.published_at), 'dd MMM yyyy, HH:mm')
                        : '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {post.status === 'published' && (
                          <a
                            href={`https://kuyvillapuncak.com/blog/${post.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Button variant="ghost" size="icon">
                              <Eye className="w-4 h-4 text-blue-500" />
                            </Button>
                          </a>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => navigate(`/admin/blog-posts/${post.id}/edit`)}
                        >
                          <Edit2 className="w-4 h-4 text-amber-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(post.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-end space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1 || loading}
          >
            Sebelumnya
          </Button>
          <span className="text-sm">
            Halaman {page} dari {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages || loading}
          >
            Selanjutnya
          </Button>
        </div>
      </AdminLayout>
    </ProtectedPage>
  );
}
