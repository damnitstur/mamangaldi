import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/context/AuthContext';
import { TaskVillaData, UserTask } from '@/api/TaskApiClient';
import { useMyTask } from '@/hooks/queries/useTasks';
import {
  useSaveDraftMutation,
  useSubmitVillaMutation,
  useCompleteTaskMutation,
} from '@/hooks/mutations/useTaskMutations';
import { toast } from 'sonner';

import { VillaFormData, FormErrors } from './editor-survey/types';
import { VIEW_OPTIONS } from './editor-survey/constants';
import { validateStep, validateAllSteps } from './editor-survey/validation';
import { EditorSurveyHeader } from './editor-survey/components/EditorSurveyHeader';
import { EditorSurveyFooter } from './editor-survey/components/EditorSurveyFooter';
import {
  Step1Building,
  Step2Capacity,
  Step3Bedrooms,
  Step4Pool,
  Step5Parking,
  Step6ProsCons,
  Step7Notes,
  Step8Completion,
} from './editor-survey/components/steps';

export default function EditorSurveyTaskPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, isLoading: authLoading, logout, refreshAuth } = useAuth();

  // TanStack Query hooks
  const {
    data: taskRes,
    isLoading: taskLoading,
    error: taskQueryError,
  } = useMyTask(isAuthenticated);

  const saveDraftMutation = useSaveDraftMutation();
  const submitVillaMutation = useSubmitVillaMutation();
  const completeTaskMutation = useCompleteTaskMutation();

  const [savingManual, setSavingManual] = useState(false);
  const saving = submitVillaMutation.isPending || completeTaskMutation.isPending || savingManual;

  const [currentPropIdx, setCurrentPropIdx] = useState(0);
  const [currentStep, setCurrentStep] = useState(1);
  const [, setAutoSaveStatus] = useState<'saved' | 'saving' | 'idle'>('idle');
  const [formErrors, setFormErrors] = useState<FormErrors>({});

  // Draft state per property (keyed by propertyId)
  const [formDataByProp, setFormDataByProp] = useState<Record<number, VillaFormData>>({});
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Ekstrak data dari TanStack Query
  const task: UserTask | null = taskRes?.hasTask && taskRes.task ? taskRes.task : null;
  const villas: TaskVillaData[] = useMemo(() => taskRes?.villas || [], [taskRes]);

  // 1. Inisialisasi formulir saat data tugas dari TanStack Query termuat
  useEffect(() => {
    if (!taskRes || initialized) return;

    if (!taskRes.success || !taskRes.hasTask || !taskRes.task) {
      toast.info('Tidak ada tugas aktif untuk Anda');
      navigate('/admin');
      return;
    }

    const initialForms: Record<number, VillaFormData> = {};
    const savedDrafts = taskRes.task.draftAnswers || {};

    taskRes.villas.forEach((v) => {
      const d = savedDrafts[v.id] || {};
      initialForms[v.id] = {
          // Step 1: Bangunan & Ukuran
          totalArea: d.totalArea ?? v.specs.totalArea ?? '',
          buildingCount: d.buildingCount ?? v.specs.buildingCount ?? 1,
          floorCount: d.floorCount ?? v.specs.floorCount ?? 1,
          viewType: d.viewType ?? v.location.viewType ?? VIEW_OPTIONS[0].label,

          // Step 2: Kapasitas
          maxGuests: d.maxGuests ?? v.capacity.maxGuests ?? 20,
          recommendedGuests: d.recommendedGuests ?? v.capacity.recommendedGuests ?? 15,
          defaultCapacity: d.defaultCapacity ?? v.capacity.defaultCapacity ?? 10,

          // Step 3: Kamar & Kasur
          bedroomCount: d.bedroomCount ?? (v.rooms && v.rooms.length > 0 ? v.rooms.length : (v.specs.bedroomCount ?? 3)),
          hasFloor1Rooms: d.hasFloor1Rooms ?? (v.rooms && v.rooms.length > 0 ? v.rooms.some(r => r.floor === 1) : true),
          floor1RoomCount: d.floor1RoomCount ?? (v.rooms && v.rooms.length > 0 ? v.rooms.filter(r => r.floor === 1).length : 1),
          roomFloors: d.roomFloors ?? (() => {
            if (v.rooms && v.rooms.length > 0) {
              const init: Record<number, number> = {};
              v.rooms.forEach((r, idx) => {
                init[idx + 1] = r.floor;
              });
              return init;
            }
            const count = Number(d.bedroomCount ?? v.specs.bedroomCount ?? 3);
            const floors = Number(d.floorCount ?? v.specs.floorCount ?? 1);
            const init: Record<number, number> = {};
            for (let i = 1; i <= count; i++) {
              init[i] = floors === 1 ? 1 : (i <= (d.floor1RoomCount ?? 1) ? 1 : Math.min(2, floors));
            }
            return init;
          })(),
          bedSizes: d.bedSizes ?? (() => {
            if (v.rooms && v.rooms.length > 0) {
              const labels = v.rooms.flatMap(r => r.beds.map(b => b.label));
              if (labels.length > 0) return Array.from(new Set(labels));
            }
            return ['King Bed (180x200 cm)', 'Single Bed (90x200 cm)'];
          })(),
          roomBeds: d.roomBeds ?? (() => {
            if (v.rooms && v.rooms.length > 0) {
              const init: Record<number, string[]> = {};
              v.rooms.forEach((r, idx) => {
                const bedLabels = r.beds.map(b => b.label);
                init[idx + 1] = bedLabels.length > 0 ? bedLabels : (idx === 0 ? ['King Bed (180x200 cm)'] : ['Single Bed (90x200 cm)']);
              });
              return init;
            }
            const count = Number(d.bedroomCount ?? v.specs.bedroomCount ?? 3);
            const existingBedSizes = d.bedSizes ?? ['King Bed (180x200 cm)', 'Single Bed (90x200 cm)'];
            const init: Record<number, string[]> = {};
            for (let i = 1; i <= count; i++) {
              init[i] = i === 1
                ? [existingBedSizes[0] || 'King Bed (180x200 cm)']
                : [existingBedSizes[1] || existingBedSizes[0] || 'Single Bed (90x200 cm)'];
            }
            return init;
          })(),
          extraBedIsFree: d.extraBedIsFree ?? false,
          extraBedFee: d.extraBedFee ?? (v.capacity.extraBedFee || 150000),
          maxExtraBed: d.maxExtraBed ?? (v.capacity.extraBedCapacity || 4),

          // Step 4: Kolam & Floaties
          hasPool: d.hasPool ?? (v.specs.poolType !== 'none'),
          poolType: d.poolType ?? (v.specs.poolType === 'none' ? 'private' : v.specs.poolType),
          poolDepthShallow: d.poolDepthShallow ?? v.specs.poolDepthShallow ?? 80,
          poolDepthDeep: d.poolDepthDeep ?? v.specs.poolDepthDeep ?? 140,
          poolLength: d.poolLength ?? v.specs.poolLength ?? 8,
          poolWidth: d.poolWidth ?? v.specs.poolWidth ?? 4,
          hasFloaties: d.hasFloaties ?? v.specs.floatiesIncluded ?? true,
          floatiesIsFree: d.floatiesIsFree ?? v.specs.floatiesIsFree ?? true,
          floatiesFee: d.floatiesFee ?? (v.specs.floatiesFee || 0),
          poolRules: d.poolRules ?? (v.specs.poolRules || 'Anak-anak wajib didampingi orang dewasa.'),

          // Step 5: Parkir
          parkingCars: d.parkingCars ?? v.location.parkingCars ?? 6,
          parkingMotorcycles: d.parkingMotorcycles ?? v.location.parkingMotorcycles ?? 10,
          parkingNotes: d.parkingNotes ?? v.location.parking ?? 'Akses mobil mudah, garasi dan carport luas.',

          // Step 6: Kelebihan & Kekurangan
          pros: d.pros ?? (v.marketing.pros.length > 0 ? v.marketing.pros : ['Pemandangan alam spektakuler', 'Kolam renang pribadi bersih']),
          cons: d.cons ?? (v.marketing.cons.length > 0 ? v.marketing.cons : ['Akses jalan menanjak khas pegunungan']),

          // Step 7: Catatan Tambahan
          additionalNotes: d.additionalNotes ?? v.details.additionalNotes ?? '',
          isSaved: d.isSaved ?? false,
      };
    });

    setFormDataByProp(initialForms);
    setInitialized(true);

    if (typeof taskRes.task.currentPropertyIndex === 'number') {
      setCurrentPropIdx(Math.min(taskRes.task.currentPropertyIndex, taskRes.villas.length - 1));
    }
    if (typeof taskRes.task.currentStep === 'number') {
      setCurrentStep(taskRes.task.currentStep);
    }
  }, [taskRes, initialized, navigate]);

  // Current Villa & Form
  const currentVilla = villas[currentPropIdx] || villas[0];
  const currentForm = currentVilla ? formDataByProp[currentVilla.id] || {} : {};

  // Debounced Auto-Save menggunakan TanStack Query Mutation
  const triggerAutoSave = useCallback(
    (forms: Record<number, any>, propIdx: number, step: number) => {
      if (!task) return;
      setAutoSaveStatus('saving');
      saveDraftMutation.mutate(
        {
          taskId: task.id,
          currentPropertyIndex: propIdx,
          currentStep: step,
          draftAnswers: forms,
        },
        {
          onSuccess: () => {
            setAutoSaveStatus('saved');
            setTimeout(() => setAutoSaveStatus('idle'), 2000);
          },
          onError: () => {
            setAutoSaveStatus('idle');
          },
        }
      );
    },
    [task, saveDraftMutation]
  );

  // Update field helper
  const updateField = (field: string, value: any) => {
    if (!currentVilla) return;
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
    setFormDataByProp((prev) => {
      const propData = { ...(prev[currentVilla.id] || {}), [field]: value };
      const updated = { ...prev, [currentVilla.id]: propData };
      triggerAutoSave(updated, currentPropIdx, currentStep);
      return updated;
    });
  };

  const updateFields = (fields: Record<string, any>) => {
    if (!currentVilla) return;
    setFormErrors((prev) => {
      const copy = { ...prev };
      let changed = false;
      for (const key of Object.keys(fields)) {
        if (copy[key]) {
          delete copy[key];
          changed = true;
        }
      }
      return changed ? copy : prev;
    });
    setFormDataByProp((prev) => {
      const propData = { ...(prev[currentVilla.id] || {}), ...fields };
      const updated = { ...prev, [currentVilla.id]: propData };
      triggerAutoSave(updated, currentPropIdx, currentStep);
      return updated;
    });
  };

  const handleSwitchVilla = (targetIdx: number) => {
    if (targetIdx === currentPropIdx || targetIdx < 0 || targetIdx >= villas.length) return;
    triggerAutoSave(formDataByProp, targetIdx, currentStep);
    setCurrentPropIdx(targetIdx);
    setFormErrors({});
    toast.info(`Beralih ke ${villas[targetIdx]?.name}. Draft sebelumnya otomatis tersimpan.`);
  };

  // Navigasi Langkah
  const handleNextStep = async () => {
    const errs = validateStep(currentStep, currentForm);
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      const firstErrMsg = Object.values(errs)[0];
      toast.error(firstErrMsg || 'Harap lengkapi semua bagian wajib sebelum melanjutkan.');
      return;
    }
    setFormErrors({});
    if (currentStep < 7) {
      const next = currentStep + 1;
      setCurrentStep(next);
      triggerAutoSave(formDataByProp, currentPropIdx, next);
    } else if (currentStep === 7) {
      await handleSaveCurrentVilla();
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      const prev = currentStep - 1;
      setCurrentStep(prev);
      setFormErrors({});
      triggerAutoSave(formDataByProp, currentPropIdx, prev);
    }
  };

  // Simpan villa aktif ke database menggunakan submitVillaMutation
  const handleSaveCurrentVilla = async () => {
    if (!currentVilla) return;
    const fullCheck = validateAllSteps(currentForm);
    if (!fullCheck.isValid) {
      setCurrentStep(fullCheck.firstFailedStep);
      setFormErrors(fullCheck.errors);
      const firstErrMsg = Object.values(fullCheck.errors)[0];
      toast.error(`Langkah ${fullCheck.firstFailedStep} belum lengkap: ${firstErrMsg}`);
      return;
    }
    setFormErrors({});
    try {
      await submitVillaMutation.mutateAsync({
        propertyId: currentVilla.id,
        ...currentForm,
      });

      // Tandai selesai secara lokal DAN persist ke draft server.
      // Sebelumnya triggerAutoSave memakai closure lama sehingga isSaved
      // tidak pernah tersimpan — progres "Selesai" hilang saat refresh.
      const isLastVilla = currentPropIdx >= villas.length - 1;
      const nextIdx = isLastVilla ? currentPropIdx : currentPropIdx + 1;
      const nextStep = isLastVilla ? 8 : 1;
      const updatedForms = {
        ...formDataByProp,
        [currentVilla.id]: { ...(formDataByProp[currentVilla.id] || {}), isSaved: true },
      };
      setFormDataByProp(updatedForms);

      if (task) {
        await saveDraftMutation
          .mutateAsync({
            taskId: task.id,
            currentPropertyIndex: nextIdx,
            currentStep: nextStep,
            draftAnswers: updatedForms,
          })
          .catch(() => {});
      }

      toast.success(`Data ${currentVilla.name} berhasil diverifikasi & disimpan!`);

      if (!isLastVilla) {
        setCurrentPropIdx(nextIdx);
        setCurrentStep(1);
      } else {
        setCurrentStep(8);
      }
    } catch (err: any) {
      toast.error('Gagal menyimpan villa: ' + (err?.response?.data?.message || err.message));
    }
  };

  // Simpan draft lalu logout ke /login.
  // HANYA menulis user_tasks.draftAnswers (+ posisi) — tidak menyentuh tabel properti live.
  const handleSaveAndExit = async () => {
    try {
      setSavingManual(true);
      if (task) {
        await saveDraftMutation.mutateAsync({
          taskId: task.id,
          currentPropertyIndex: currentPropIdx,
          currentStep: currentStep,
          draftAnswers: formDataByProp,
        });
        // Pastikan cache my-task sinkron dengan server sebelum keluar,
        // agar saat login berikutnya form dibangun dari draft terbaru.
        await queryClient
          .refetchQueries({ queryKey: queryKeys.tasks.myTask() })
          .catch(() => {});
      }
      toast.success('Progres berhasil disimpan');
      await logout();
    } catch (err: any) {
      toast.error('Gagal menyimpan draft: ' + (err?.response?.data?.message || err.message));
    } finally {
      setSavingManual(false);
    }
  };

  // Selesaikan seluruh tugas dan buka admin menggunakan completeTaskMutation.
  // Refresh user dari server agar gate membaca status terbaru (bukan snapshot login).
  const handleFinishAllTasks = async () => {
    if (!task) return;
    try {
      await completeTaskMutation.mutateAsync(task.id);
      await refreshAuth().catch(() => {});
      toast.success('Tugas selesai, selamat datang di panel admin.');
      navigate('/admin');
    } catch (err: any) {
      toast.error('Gagal menyelesaikan tugas: ' + (err?.response?.data?.message || err.message));
    }
  };

  const savedCount = useMemo(() => {
    return Object.values(formDataByProp).filter((f: any) => f.isSaved).length;
  }, [formDataByProp]);

  if (taskLoading) {
    return (
      <div className="!light flex items-center justify-center min-h-screen bg-background text-foreground">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
          <p className="text-sm font-medium text-muted-foreground">Memuat data penginapan...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="!light h-svh w-full relative flex flex-col bg-background text-foreground overflow-hidden font-sans">
      <EditorSurveyHeader
        villas={villas}
        currentVilla={currentVilla}
        currentPropIdx={currentPropIdx}
        savedCount={savedCount}
        formDataByProp={formDataByProp}
        saving={saving}
        onSwitchVilla={handleSwitchVilla}
        onSaveAndExit={handleSaveAndExit}
      />

      <main className="flex-1 overflow-y-auto px-6 sm:px-12 py-8 sm:py-12 flex justify-center bg-background">
        <div className="w-full max-w-2xl mx-auto flex flex-col justify-start">
          {currentStep === 1 && (
            <Step1Building
              currentVilla={currentVilla}
              form={currentForm}
              updateField={updateField}
              updateFields={updateFields}
              errors={formErrors}
            />
          )}

          {currentStep === 2 && (
            <Step2Capacity
              currentVilla={currentVilla}
              form={currentForm}
              updateField={updateField}
              updateFields={updateFields}
              errors={formErrors}
            />
          )}

          {currentStep === 3 && (
            <Step3Bedrooms
              currentVilla={currentVilla}
              form={currentForm}
              updateField={updateField}
              updateFields={updateFields}
              errors={formErrors}
            />
          )}

          {currentStep === 4 && (
            <Step4Pool
              currentVilla={currentVilla}
              form={currentForm}
              updateField={updateField}
              updateFields={updateFields}
              errors={formErrors}
            />
          )}

          {currentStep === 5 && (
            <Step5Parking
              currentVilla={currentVilla}
              form={currentForm}
              updateField={updateField}
              updateFields={updateFields}
              errors={formErrors}
            />
          )}

          {currentStep === 6 && (
            <Step6ProsCons
              currentVilla={currentVilla}
              form={currentForm}
              updateField={updateField}
              updateFields={updateFields}
              errors={formErrors}
            />
          )}

          {currentStep === 7 && (
            <Step7Notes
              currentVilla={currentVilla}
              form={currentForm}
              updateField={updateField}
              updateFields={updateFields}
              errors={formErrors}
            />
          )}

          {currentStep === 8 && (
            <Step8Completion
              villasCount={villas.length}
              saving={saving}
              onFinishAllTasks={handleFinishAllTasks}
            />
          )}
        </div>
      </main>

      <EditorSurveyFooter
        currentStep={currentStep}
        saving={saving}
        currentPropIdx={currentPropIdx}
        villasCount={villas.length}
        onPrevStep={handlePrevStep}
        onNextStep={handleNextStep}
        onSaveCurrentVilla={handleSaveCurrentVilla}
      />
    </div>
  );
}
