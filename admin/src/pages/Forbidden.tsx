import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ShieldOff, LogOut } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function ForbiddenPage() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    return (
        <div className="flex items-center justify-center min-h-screen bg-background">
            <div className="text-center space-y-6 px-4 max-w-md">
                <div className="flex justify-center">
                    <div className="bg-destructive/10 p-6 rounded-full">
                        <ShieldOff className="w-12 h-12 text-destructive" />
                    </div>
                </div>

                <div className="space-y-2">
                    <h1 className="text-4xl font-bold">403</h1>
                    <p className="text-xl text-muted-foreground">Akses Ditolak</p>
                </div>

                <p className="text-sm text-muted-foreground">
                    {user
                        ? `Oops.. Sepertinya kamu bukan bagian dari Mamang Aldi`
                        : 'Anda tidak memiliki izin untuk mengakses halaman ini.'}
                </p>

                <Button
                    variant="outline"
                    onClick={() => user ? logout() : navigate('/login')}
                    className="gap-2"
                >
                    <LogOut className="h-4 w-4" />
                    {user ? 'Silahkan keluar' : 'Ke Halaman Login'}
                </Button>
            </div>
        </div>
    );
}
