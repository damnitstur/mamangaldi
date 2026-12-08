import { useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { ProtectedPage } from '@/components/ProtectedPage';
import content from '@/data/generateBookingLinksContent.json';
import { useBookingLinksPage } from './useBookingLinksPage';
import { FixedPriceTab } from './FixedPriceTab';
import { StandardLinksTab } from './StandardLinksTab';

export default function GenerateBookingLinksPage() {
  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa', 'ViewAny:Booking']}>
      <GenerateBookingLinksContent />
    </ProtectedPage>
  );
}

function GenerateBookingLinksContent() {
  const ctx = useBookingLinksPage();

  // Read URL params on mount to set initial tab / preselect villa
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab') as 'standard' | 'fixed' | null;
    const propertyId = params.get('propertyId') || params.get('postId');
 
    if (tab === 'fixed') {
      ctx.setDefaultTab('fixed');
      if (propertyId) ctx.setSelectedVillaForPricing(parseInt(propertyId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AdminLayout title={content.header.title} contentClassName="p-0 md:p-0">
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="space-y-6">
          <Tabs defaultValue={ctx.defaultTab} className="space-y-4">
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="fixed">{content.fixedPriceTab.title}</TabsTrigger>
              <TabsTrigger value="standard">{content.standardTab.title}</TabsTrigger>
            </TabsList>

            <TabsContent value="fixed">
              <FixedPriceTab
                villas={ctx.villas}
                selectedVillaForView={ctx.selectedVillaForView}
                selectedVillaData={ctx.selectedVillaData}
                selectedVillaLink={ctx.selectedVillaLink}
                selectedVillaForPricing={ctx.selectedVillaForPricing}
                selectedPricingForEdit={ctx.selectedPricingForEdit}
                pricingRecords={ctx.pricingRecords}
                pricingError={ctx.pricingError}
                pricingSuccess={ctx.pricingSuccess}
                actionError={ctx.actionError}
                setSelectedVillaForPricing={ctx.setSelectedVillaForPricing}
                setSelectedPricingForEdit={ctx.setSelectedPricingForEdit}
                handleVillaViewChange={ctx.handleVillaViewChange}
                handleRegenerateToken={ctx.handleRegenerateToken}
                handleEditPricing={ctx.handleEditPricing}
                handleDeletePricing={ctx.handleDeletePricing}
                handlePricingReady={ctx.handlePricingReady}
              />
            </TabsContent>

            <TabsContent value="standard">
              <StandardLinksTab
                villas={ctx.villas}
                loadingVillas={ctx.loadingVillas}
                villasError={ctx.villasError as Error | null}
                selectedVillas={ctx.selectedVillas}
                setSelectedVillas={ctx.setSelectedVillas}
                whatsappNumber={ctx.whatsappNumber}
                setWhatsappNumber={ctx.setWhatsappNumber}
                isActive={ctx.isActive}
                setIsActive={ctx.setIsActive}
                paymentGateway={ctx.paymentGateway}
                setPaymentGateway={ctx.setPaymentGateway}
                generating={ctx.generating}
                generateError={ctx.generateError}
                result={ctx.result}
                allSelected={ctx.allSelected}
                handleVillaToggle={ctx.handleVillaToggle}
                handleSelectAll={ctx.handleSelectAll}
                handleGenerate={ctx.handleGenerate}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AdminLayout>
  );
}
