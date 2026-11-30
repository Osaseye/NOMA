import { create } from 'zustand'
import type { RefundRequest, RefundStatus } from '../types/commerce'
import { refundService } from '../services/firebase/refundService'

interface RefundState {
  refunds: RefundRequest[]
  setRefunds: (items: RefundRequest[]) => void
  updateStatus: (
    id: string,
    status: RefundStatus,
    extra?: { refundReference?: string; adminNote?: string },
  ) => Promise<void>
  deleteRefund: (id: string) => Promise<void>
}

export const useRefundStore = create<RefundState>((set) => ({
  refunds: [],
  setRefunds: (refunds) => set({ refunds }),
  updateStatus: async (id, status, extra) => {
    set((state) => ({
      refunds: state.refunds.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              updatedAt: new Date().toISOString(),
              refundReference:
                extra?.refundReference !== undefined ? extra.refundReference : item.refundReference,
              adminNote: extra?.adminNote !== undefined ? extra.adminNote : item.adminNote,
            }
          : item,
      ),
    }))
    await refundService.updateRefundStatus(id, status, extra)
  },
  deleteRefund: async (id) => {
    set((state) => ({
      refunds: state.refunds.filter((item) => item.id !== id),
    }))
    await refundService.deleteRefundRequest(id)
  },
}))
