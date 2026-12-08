import { Progress } from '@/components/ui/progress';
import * as React from 'react';
import { Field, FieldLabel } from "@/components/ui/field"

const ProgressBar = ({ currentStep, maxStep, contents }) => {
  const pct = Math.round((currentStep / maxStep) * 100);

  const getStepTitle = step => {
    const stepTitles = {
      1: contents.step1?.['step1.title'] || 'Pilih Tanggal',
      2: contents.step2?.['step2.title'] || 'Informasi Tamu',
      3: contents.step3?.['step3.title'] || 'Pembayaran',
      4: contents.step4?.['step4.title'] || 'Konfirmasi',
    };
    return stepTitles[step] || `Step ${step}`;
  };

  return (
    <Field className="w-full py-6">
      <FieldLabel htmlFor="progress-upload">
         <span >Booking form</span>
<span className="ml-auto">
          {currentStep}/{maxStep}
        </span>
        </FieldLabel>
      <div>
        <Progress value={currentStep} max={maxStep} />
        
      </div>
    </Field>
  );
};

export default ProgressBar;
