import { getAllVillasFromJSON } from '@/app/lib/villas-json';

export async function getLocalVillas() {
  return await getAllVillasFromJSON();
}
