import BookingClient from './BookingClient';
import { fetchAvailableAdmins, getFallbackAdmins } from '@/app/lib/whatsapp-admins';
import { fetchVillasFromR2 } from '@/app/lib/r2';

export const revalidate = false;

export default async function BookingPage() {

  let admins = getFallbackAdmins();
  let villas: any[] = [];

  try {
    const [fetchedAdmins, fetchedVillas] = await Promise.all([
      fetchAvailableAdmins(),
      fetchVillasFromR2(),
    ]);
    if (fetchedAdmins && fetchedAdmins.length > 0) admins = fetchedAdmins;
    if (fetchedVillas && fetchedVillas.length > 0) villas = fetchedVillas;
  } catch {
    // safe fallback
  }

  return <BookingClient initialAdmins={admins} initialVillas={villas} />;
}
