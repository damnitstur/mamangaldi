import React, { useState, useEffect } from 'react';
import {
    Layout,
    FileText,
    Save,
    RefreshCcw,
    Loader,
    AlertCircle,
    Info
} from 'lucide-react';
import { systemConfigApiClient, InvoiceTextItem } from '../../api/SystemConfigApiClient';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    CardFooter
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    SidebarTrigger
} from "@/components/ui/sidebar";
import {
    Separator
} from "@/components/ui/separator";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbList,
    BreadcrumbPage
} from "@/components/ui/breadcrumb";
import { toast } from "sonner";
import { ProtectedPage } from '@/components/ProtectedPage'
import { ScrollArea } from '@/components/ui/scroll-area';

export default function SystemContentPage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);


    // Invoice Text State
    const [invoiceSections, setInvoiceSections] = useState<Record<string, Record<string, InvoiceTextItem>>>({});
    const [flatInvoiceTexts, setFlatInvoiceTexts] = useState<Record<string, string>>({});

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const invoiceRes = await systemConfigApiClient.getInvoiceTexts();

            setInvoiceSections(invoiceRes);

            // Flatten invoice texts for easier editing
            const flat: Record<string, string> = {};
            Object.values(invoiceRes).forEach(section => {
                Object.values(section).forEach(item => {
                    flat[item.key] = item.value;
                });
            });
            setFlatInvoiceTexts(flat);

        } catch (error) {
            console.error('Error loading config:', error);
            toast.error('Failed to load system content');
        } finally {
            setLoading(false);
        }
    };

    const handleInvoiceTextChange = (key: string, value: string) => {
        setFlatInvoiceTexts(prev => ({
            ...prev,
            [key]: value
        }));
    };

    const saveAllInvoiceTexts = async () => {
        setSaving(true);
        try {
            await systemConfigApiClient.updateInvoiceTexts(flatInvoiceTexts);
            toast.success('Invoice texts updated');
        } catch (error) {
            toast.error('Update failed');
        } finally {
            setSaving(false);
        }
    };

    const resetInvoiceTexts = async () => {
        if (!confirm('Are you sure you want to reset all invoice texts to defaults?')) return;

        setSaving(true);
        try {
            await systemConfigApiClient.resetInvoiceTexts();
            toast.success('Reset successful');
            loadData();
        } catch (error) {
            toast.error('Reset failed');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <ProtectedPage requiredPermissions={['Update:SystemContent']}>
                <div className="flex h-screen items-center justify-center">
                    <Loader className="w-8 h-8 animate-spin text-primary" />
                </div>
            </ProtectedPage>
        );
    }

    return (
        <ProtectedPage requiredPermissions={['Update:SystemContent']}>
            <div className="flex flex-col h-screen bg-background">
                <header className="flex h-16 shrink-0 items-center justify-between border-b px-4 gap-2">
                    <div className="flex items-center gap-2">
                        <SidebarTrigger className="-ml-1" />
                        <Separator orientation="vertical" className="mr-2 h-4" />
                        <Breadcrumb>
                            <BreadcrumbList>
                                <BreadcrumbItem>
                                    <BreadcrumbPage>Content & Settings</BreadcrumbPage>
                                </BreadcrumbItem>
                            </BreadcrumbList>
                        </Breadcrumb>
                    </div>
                </header>

                <ScrollArea className="flex-1">
                    <div className="container max-w-6xl mx-auto p-6 space-y-8">
                        <div className="flex flex-col gap-1">
                            <h1 className="text-3xl font-black tracking-tight uppercase">System Content</h1>
                            <p className="text-muted-foreground text-sm font-medium">Manage public-facing texts and invoice templates.</p>
                        </div>

                        <Tabs defaultValue="invoice-texts" className="w-full">
                            <TabsList className="mb-6 grid w-full grid-cols-1 bg-muted/50 p-1">
                                <TabsTrigger value="invoice-texts" className="font-bold">
                                    <FileText className="w-4 h-4 mr-2" />
                                    Invoice Labels
                                </TabsTrigger>
                            </TabsList>



                            <TabsContent value="invoice-texts" className="space-y-6">
                                <div className="flex justify-between items-center bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/20 p-4 rounded-xl">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center text-amber-600">
                                            <Info className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-bold text-amber-900 dark:text-amber-100">Template Customization</h3>
                                            <p className="text-xs text-amber-800/70 dark:text-amber-100/60">These labels appear on all generated PDF invoices.</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button variant="outline" size="sm" className="bg-background font-bold text-xs" onClick={resetInvoiceTexts} disabled={saving}>
                                            <RefreshCcw className="w-3 h-3 mr-2" />
                                            Reset to Default
                                        </Button>
                                        <Button size="sm" className="font-bold text-xs" onClick={saveAllInvoiceTexts} disabled={saving}>
                                            <Save className="w-3 h-3 mr-2" />
                                            Save All Changes
                                        </Button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {Object.entries(invoiceSections).map(([sectionName, items]) => (
                                        <Card key={sectionName} className="border-none shadow-sm ring-1 ring-border">
                                            <CardHeader className="pb-3 border-b border-muted">
                                                <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                                                    <div className="w-2 h-2 rounded-full bg-primary" />
                                                    {sectionName} Section
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent className="p-4 space-y-4">
                                                {Object.entries(items).map(([key, item]) => (
                                                    <div key={key} className="space-y-1.5">
                                                        <Label className="text-[10px] font-bold text-muted-foreground uppercase opacity-70">
                                                            {item.label}
                                                        </Label>
                                                        <Input
                                                            value={flatInvoiceTexts[item.key] || ''}
                                                            onChange={(e) => handleInvoiceTextChange(item.key, e.target.value)}
                                                            className="h-9 text-sm border-muted-foreground/20 focus-visible:ring-1"
                                                        />
                                                    </div>
                                                ))}
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>

                                <div className="flex justify-center pt-8 pb-12">
                                    <Button size="lg" className="h-12 px-12 rounded-full shadow-lg shadow-primary/20 font-bold" onClick={saveAllInvoiceTexts} disabled={saving}>
                                        {saving ? <Loader className="w-5 h-5 animate-spin mr-2" /> : <Save className="w-5 h-5 mr-3" />}
                                        Commit Changes
                                    </Button>
                                </div>
                            </TabsContent>
                        </Tabs>
                    </div>
                </ScrollArea>
            </div>
        </ProtectedPage>
    );
}
