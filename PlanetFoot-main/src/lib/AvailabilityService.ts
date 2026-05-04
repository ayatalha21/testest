import { fetchWithAuth } from "./api";

export interface AvailableSlot {
  time: string;
  isAvailable: boolean;
  reason?: string;
  terrainsCount?: number;
  occupiedCount?: number;
}

export const AvailabilityService = {
  /**
   * Checks availability for a specific category and date.
   * Uses the unified backend endpoint.
   */
  async checkDailyAvailability(categoryId: string, date: string, categories: any[]): Promise<AvailableSlot[]> {
    try {
      const category = categories.find(c => c._id === categoryId);
      if (!category) return [];

      // Map category code to backend expected 'category' param ('6v6', '7v7', 'Padel')
      const codeMap: Record<string, string> = { 'FOOT_6V6': '6v6', 'FOOT_7V7': '7v7', 'PADEL': 'Padel' };
      const categoryParam = codeMap[category.code] || '6v6';

      const data = await fetchWithAuth(
        `/reservations/availability?date=${date}&category=${categoryParam}`
      );
      
      return data.map((item: any) => ({
        time: item.slot,
        isAvailable: item.available,
        reason: item.reason,
        terrainsCount: item.terrainsCount,
        occupiedCount: item.occupiedCount
      }));
    } catch (err) {
      console.error(`Error checking availability:`, err);
      return [];
    }
  }
};
