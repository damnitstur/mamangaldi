'use client';

import { useTranslations } from 'next-intl';
import { Search as SearchIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Villa } from '@/app/types/villa';

interface VillaFilterDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    villas: Villa[];
    selectedVillas: Set<string>;
    onSelectedVillasChange: (selected: Set<string>) => void;
    searchTerm: string;
    onSearchTermChange: (term: string) => void;
}

export default function VillaFilterDialog({
    open,
    onOpenChange,
    villas,
    selectedVillas,
    onSelectedVillasChange,
    searchTerm,
    onSearchTermChange,
}: VillaFilterDialogProps) {
    const t = useTranslations('bookingPlan') as any;

    const filteredVillas = searchTerm
        ? villas.filter((villa) =>
            villa.name.toLowerCase().includes(searchTerm.toLowerCase())
        )
        : villas;

    const handleClose = () => {
        onSearchTermChange('');
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto sm:max-h-fit">
                <DialogHeader>
                    <DialogTitle className="text-lg sm:text-xl">{t('table.filterVillas')}</DialogTitle>
                    <DialogDescription className="text-xs sm:text-sm">{t('table.selectVillasToDisplay')}</DialogDescription>
                </DialogHeader>

                {/* Search Input in Header */}
                <div className="pb-4 border-b">
                    <div className="relative">
                        <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder={t('table.searchVillas')}
                            value={searchTerm}
                            onChange={(e) => onSearchTermChange(e.target.value)}
                            className="pl-10 text-sm"
                        />
                    </div>
                </div>

                {/* Villa Checkboxes */}
                <div className="max-h-60 sm:max-h-72 overflow-y-auto space-y-2 py-4">
                    {filteredVillas.length > 0 ? (
                        filteredVillas.map((villa) => (
                            <label key={villa.id} className="flex items-center gap-3 cursor-pointer hover:bg-muted p-2 rounded transition-colors text-sm sm:text-base">
                                <input
                                    type="checkbox"
                                    checked={villa.id ? selectedVillas.has(villa.id) : false}
                                    onChange={(e) => {
                                        const newSelected = new Set(selectedVillas);
                                        if (villa.id) {
                                            if (e.target.checked) {
                                                newSelected.add(villa.id);
                                            } else {
                                                newSelected.delete(villa.id);
                                            }
                                            onSelectedVillasChange(newSelected);
                                        }
                                    }}
                                    className="rounded border-gray-300 cursor-pointer"
                                />
                                <span className="text-sm sm:text-base font-medium flex-1">{villa.name}</span>
                                {villa.id && selectedVillas.has(villa.id) && (
                                    <div className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0" />
                                )}
                            </label>
                        ))
                    ) : (
                        <p className="text-xs sm:text-sm text-muted-foreground text-center py-6">
                            {t('table.noVillasFound')}
                        </p>
                    )}
                </div>

                {/* Footer with Apply Button */}
                <DialogFooter className="pt-4 border-t gap-2 flex-col sm:flex-row">
                    <Button variant="outline" onClick={handleClose} className="text-sm">
                        {t('table.cancel')}
                    </Button>
                    <Button onClick={handleClose} className="text-sm">
                        {t('table.apply')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
