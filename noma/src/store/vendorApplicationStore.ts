import { create } from 'zustand'
import type { VendorApplication, VendorApplicationStatus } from '../types/commerce'
import { vendorApplicationService } from '../services/firebase/vendorApplicationService'

interface VendorApplicationState {
  applications: VendorApplication[]
  setApplications: (items: VendorApplication[]) => void
  updateStatus: (id: string, status: VendorApplicationStatus, notes?: string) => Promise<void>
  deleteApplication: (id: string) => Promise<void>
}

export const useVendorApplicationStore = create<VendorApplicationState>((set) => ({
  applications: [],
  setApplications: (applications) => set({ applications }),
  updateStatus: async (id, status, notes) => {
    set((state) => ({
      applications: state.applications.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              reviewedAt: new Date().toISOString(),
              notes: notes !== undefined ? notes : item.notes,
            }
          : item,
      ),
    }))
    await vendorApplicationService.updateStatus(id, status, notes)
  },
  deleteApplication: async (id) => {
    set((state) => ({
      applications: state.applications.filter((item) => item.id !== id),
    }))
    await vendorApplicationService.deleteApplication(id)
  },
}))
