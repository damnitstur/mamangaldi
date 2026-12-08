import { FormErrors, VillaFormData } from './types';

export function validateStep(step: number, form: VillaFormData): FormErrors {
  const errors: FormErrors = {};

  if (step === 1) {
    if (
      form.totalArea === undefined ||
      form.totalArea === null ||
      String(form.totalArea).trim() === '' ||
      Number(form.totalArea) <= 0
    ) {
      errors.totalArea = 'Total luas villa harus diisi dengan angka lebih dari 0 m²';
    }
    if (!form.buildingCount || Number(form.buildingCount) < 1) {
      errors.buildingCount = 'Jumlah unit bangunan minimal 1 unit';
    }
    if (!form.floorCount || Number(form.floorCount) < 1) {
      errors.floorCount = 'Jumlah lantai minimal 1 lantai';
    } else if (Number(form.floorCount) === 1 && form.roomFloors) {
      const bedroomCount = Number(form.bedroomCount) || 0;
      const hasFloorAbove1 = Object.entries(form.roomFloors).some(
        ([r, f]) => (bedroomCount === 0 || Number(r) <= bedroomCount) && Number(f) > 1
      );
      if (hasFloorAbove1) {
        errors.floorCount = 'Villa diatur 1 lantai, tetapi ada kamar di lantai 2 atau lebih. Sesuaikan kamar ke lantai 1.';
      }
    }
    if (!form.viewType || !String(form.viewType).trim()) {
      errors.viewType = 'Pilih salah satu pemandangan utama villa';
    }
  }

  if (step === 2) {
    const maxG = Number(form.maxGuests);
    const recG = Number(form.recommendedGuests);
    const defG = Number(form.defaultCapacity);

    if (!form.maxGuests || maxG < 1) {
      errors.maxGuests = 'Kapasitas maksimal harus diisi (minimal 1 orang)';
    }
    if (!form.recommendedGuests || recG < 1) {
      errors.recommendedGuests = 'Kapasitas rekomendasi harus diisi (minimal 1 orang)';
    } else if (maxG && recG > maxG) {
      errors.recommendedGuests = `Kapasitas rekomendasi (${recG}) tidak boleh melebihi kapasitas maksimal (${maxG})`;
    }
    if (!form.defaultCapacity || defG < 1) {
      errors.defaultCapacity = 'Kapasitas standar harus diisi (minimal 1 orang)';
    } else if (recG && defG > recG) {
      errors.defaultCapacity = `Kapasitas standar (${defG}) tidak boleh melebihi kapasitas rekomendasi (${recG})`;
    }
  }

  if (step === 3) {
    const bedroomCount = Number(form.bedroomCount);
    const floorCount = Number(form.floorCount) || 1;

    if (!form.bedroomCount || bedroomCount < 1) {
      errors.bedroomCount = 'Total kamar tidur harus diisi minimal 1';
    } else {
      const roomFloors = form.roomFloors || {};
      if (floorCount === 1) {
        const hasFloorAbove1 = Object.entries(roomFloors).some(
          ([r, f]) => Number(r) <= bedroomCount && Number(f) > 1
        );
        if (hasFloorAbove1) {
          errors.roomFloors = 'Villa hanya memiliki 1 lantai (dari Langkah 1). Tidak boleh ada kamar di lantai 2 atau lebih.';
        }
      } else {
        for (let i = 1; i <= bedroomCount; i++) {
          const fl = roomFloors[i];
          if (!fl || fl < 1 || fl > floorCount) {
            errors.roomFloors = `Harap tentukan lantai untuk setiap kamar tidur (Kamar ${i} belum memiliki lantai valid)`;
            break;
          }
        }
      }

      // Validate beds per room
      const roomBeds = form.roomBeds || {};
      for (let i = 1; i <= bedroomCount; i++) {
        const beds = roomBeds[i];
        if (!beds || !Array.isArray(beds) || beds.length === 0) {
          errors.roomBeds = `Harap tentukan minimal 1 ukuran kasur untuk setiap kamar (Kamar ${i} belum memiliki kasur)`;
          errors[`roomBed_${i}`] = `Pilih minimal 1 jenis kasur untuk Kamar ${i}`;
          break;
        }
      }
    }

    if (!form.bedSizes || !Array.isArray(form.bedSizes) || form.bedSizes.length === 0) {
      errors.bedSizes = 'Pilih minimal 1 jenis tempat tidur yang tersedia';
    }
    if (form.extraBedIsFree === false && (!form.extraBedFee || Number(form.extraBedFee) <= 0)) {
      errors.extraBedFee = 'Tarif sewa per extrabed harus diisi dengan nilai lebih dari 0';
    }
    if (form.maxExtraBed === undefined || form.maxExtraBed === null || Number(form.maxExtraBed) < 0) {
      errors.maxExtraBed = 'Maksimal unit extrabed harus diisi (minimal 0)';
    }
  }

  if (step === 4) {
    if (form.hasPool) {
      if (!form.poolDepthShallow || Number(form.poolDepthShallow) <= 0) {
        errors.poolDepthShallow = 'Kedalaman dangkal kolam renang harus diisi (> 0 cm)';
      }
      if (!form.poolDepthDeep || Number(form.poolDepthDeep) <= 0) {
        errors.poolDepthDeep = 'Kedalaman dalam kolam renang harus diisi (> 0 cm)';
      }
      if (!form.poolLength || Number(form.poolLength) <= 0) {
        errors.poolLength = 'Panjang kolam renang harus diisi (> 0 m)';
      }
      if (!form.poolWidth || Number(form.poolWidth) <= 0) {
        errors.poolWidth = 'Lebar kolam renang harus diisi (> 0 m)';
      }
      if (!form.poolRules || !String(form.poolRules).trim()) {
        errors.poolRules = 'Peraturan kolam renang harus diisi';
      }
    }
    if (form.hasFloaties && form.floatiesIsFree === false && (!form.floatiesFee || Number(form.floatiesFee) <= 0)) {
      errors.floatiesFee = 'Tarif sewa floaties harus diisi dengan nilai lebih dari 0';
    }
  }

  if (step === 5) {
    if (form.parkingCars === undefined || form.parkingCars === null || Number(form.parkingCars) < 0) {
      errors.parkingCars = 'Kapasitas parkir mobil harus diisi (minimal 0)';
    }
    if (form.parkingMotorcycles === undefined || form.parkingMotorcycles === null || Number(form.parkingMotorcycles) < 0) {
      errors.parkingMotorcycles = 'Kapasitas parkir motor harus diisi (minimal 0)';
    }
    if (!form.parkingNotes || !String(form.parkingNotes).trim()) {
      errors.parkingNotes = 'Keterangan akses kendaraan & parkir harus diisi';
    }
  }

  if (step === 6) {
    if (!form.pros || !Array.isArray(form.pros) || form.pros.length === 0) {
      errors.pros = 'Tambahkan minimal 1 kelebihan villa';
    }
    if (!form.cons || !Array.isArray(form.cons) || form.cons.length === 0) {
      errors.cons = 'Tambahkan minimal 1 kekurangan atau catatan khusus villa';
    }
  }

  if (step === 7) {
    if (!form.additionalNotes || !String(form.additionalNotes).trim()) {
      errors.additionalNotes = 'Catatan internal PIC/operasional harus diisi';
    }
  }

  return errors;
}

export function validateAllSteps(form: VillaFormData): {
  isValid: boolean;
  firstFailedStep: number;
  errors: FormErrors;
} {
  for (let s = 1; s <= 7; s++) {
    const errs = validateStep(s, form);
    if (Object.keys(errs).length > 0) {
      return { isValid: false, firstFailedStep: s, errors: errs };
    }
  }
  return { isValid: true, firstFailedStep: 0, errors: {} };
}
