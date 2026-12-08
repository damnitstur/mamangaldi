import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, ArrowLeft, Save, AlertCircle, FileText, Calendar } from 'lucide-react';
import { blogPostApiClient, BlogPost } from '@/api/BlogPostApiClient';
import { ProtectedPage } from '@/components/ProtectedPage';
import { toast } from 'sonner';

export default function BlogPostFormPage() {
  const navigate = useNavigate();
  const { id } = useParams() as { id?: string };
  const isEdit = !!id;

  // States
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');

  // Form Fields
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState('');
  const [summary, setSummary] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [publishedAt, setPublishedAt] = useState('');

  useEffect(() => {
    if (isEdit) {
      loadBlogPost();
    }
  }, [id]);

  const loadBlogPost = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await blogPostApiClient.getBlogPost(parseInt(id!));
      
      setTitle(data.title || '');
      setSlug(data.slug || '');
      setContent(data.content || '');
      setSummary(data.summary || '');
      setFeaturedImage(data.featured_image || '');
      setStatus(data.status || 'draft');
      
      if (data.published_at) {
        // Format for datetime-local input: YYYY-MM-DDTHH:MM
        const dateObj = new Date(data.published_at);
        const formattedDate = dateObj.toISOString().slice(0, 16);
        setPublishedAt(formattedDate);
      } else {
        setPublishedAt('');
      }
    } catch (err: any) {
      setError(err.message || 'Gagal memuat artikel');
      toast.error('Gagal memuat detail artikel');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) {
      toast.error('Judul dan Konten wajib diisi!');
      return;
    }

    try {
      setSubmitLoading(true);
      setError('');

      const payload: Partial<BlogPost> = {
        title,
        slug: slug.trim() || undefined,
        content,
        summary: summary.trim() || null,
        featured_image: featuredImage.trim() || null,
        status,
        published_at: publishedAt ? new Date(publishedAt).toISOString() : null,
      };

      if (isEdit) {
        await blogPostApiClient.updateBlogPost(parseInt(id!), payload);
        toast.success('Artikel berhasil diperbarui');
      } else {
        await blogPostApiClient.createBlogPost(payload);
        toast.success('Artikel berhasil dibuat');
      }
      
      navigate('/admin/blog-posts');
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Gagal menyimpan artikel');
      toast.error('Gagal menyimpan artikel');
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <ProtectedPage requiredPermissions={[isEdit ? 'Update:BlogPost' : 'Create:BlogPost']}>
      <AdminLayout title={isEdit ? 'Edit Artikel' : 'Tulis Artikel'} contentClassName="space-y-4 p-0 md:p-0">
        <div className="flex items-center gap-3">
          <Link to="/admin/blog-posts">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">
              {isEdit ? 'Edit Artikel' : 'Tulis Artikel'}
            </h2>
            <p className="text-muted-foreground">
              {isEdit ? 'Perbarui artikel yang sudah ada.' : 'Buat postingan artikel edukasi atau tips baru.'}
            </p>
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Editor Area (Left, 2 cols) */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="shadow-sm border rounded-xl bg-card">
                <CardHeader>
                  <CardTitle>Konten Artikel</CardTitle>
                  <CardDescription>Tulis judul dan isi utama artikel Anda.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Judul Artikel <span className="text-red-500">*</span></label>
                    <Input
                      placeholder="Masukkan judul artikel..."
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Isi Artikel <span className="text-red-500">*</span></label>
                    <RichTextEditor
                      value={content}
                      onChange={setContent}
                      placeholder="Tulis konten artikel lengkap di sini..."
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar Settings Area (Right, 1 col) */}
            <div className="space-y-6">
              <Card className="shadow-sm border rounded-xl bg-card">
                <CardHeader>
                  <CardTitle>Pengaturan & Rilis</CardTitle>
                  <CardDescription>Status publikasi, SEO, dan gambar utama.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">URL Slug (Opsional)</label>
                    <Input
                      placeholder="slug-artikel-ini"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Kosongkan untuk menggenerasi otomatis dari judul.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Status Publikasi</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Tanggal Publikasi</label>
                    <div className="relative">
                      <Input
                        type="datetime-local"
                        value={publishedAt}
                        onChange={(e) => setPublishedAt(e.target.value)}
                        className="pr-10"
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      Pilih tanggal untuk menjadwalkan atau merilis artikel secara manual.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Gambar Utama (URL)</label>
                    <Input
                      placeholder="https://example.com/image.jpg"
                      value={featuredImage}
                      onChange={(e) => setFeaturedImage(e.target.value)}
                    />
                    {featuredImage && (
                      <div className="mt-2 aspect-video w-full rounded-lg border overflow-hidden bg-muted">
                        <img
                          src={featuredImage.startsWith('/') ? `https://kuyvillapuncak.com${featuredImage}` : featuredImage}
                          alt="Featured Preview"
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            (e.target as any).src = '';
                            toast.error('Format URL gambar tidak valid!');
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Ringkasan Artikel (Summary)</label>
                    <Textarea
                      placeholder="Ringkasan singkat artikel untuk halaman list..."
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      className="h-24 text-xs"
                    />
                  </div>
                </CardContent>
                <CardFooter className="border-t pt-4 bg-muted/30 flex justify-end gap-2">
                  <Link to="/admin/blog-posts">
                    <Button variant="outline" type="button" disabled={submitLoading}>
                      Batal
                    </Button>
                  </Link>
                  <Button type="submit" disabled={submitLoading}>
                    {submitLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                    ) : (
                      <Save className="h-4 w-4 mr-1.5" />
                    )}
                    Simpan
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </form>
        )}
      </AdminLayout>
    </ProtectedPage>
  );
}
