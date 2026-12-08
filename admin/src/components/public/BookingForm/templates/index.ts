/**
 * Booking Form Templates
 * Centralized exports for all reusable template components
 */

// Export all types
export * from './types';

// Export templates
export { default as Step1Template } from './Step1Template';
export { default as Step2Template } from './Step2Template';
export { default as Step3Template } from './Step3Template';
export { default as Step4Template } from './Step4Template';
export { default as TransferModalTemplate } from './TransferModalTemplate';
// export { default as Step5Template } from './Step5Template';
// export { default as PricingBreakdownTemplate } from './PricingBreakdownTemplate';
// export { default as SuccessPageTemplate } from './SuccessPageTemplate';

// Re-export for convenience
export type {
  ChangeHandler,
  PricingBreakdownTemplateProps,
  Step1TemplateProps,
  Step2TemplateProps,
  Step3TemplateProps,
  Step4TemplateProps,
  Step5TemplateProps,
  SuccessPageTemplateProps,
  TemplateMode,
  TransferModalTemplateProps,
  ValidationErrors,
} from './types';
