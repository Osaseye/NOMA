import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import { db } from '../../lib/firebase'
import type { RefundRequest, RefundResolution, RefundStatus } from '../../types/commerce'

const COLLECTION_NAME = 'refundRequests'

export const refundService = {
  subscribeRefunds: (callback: (items: RefundRequest[]) => void) => {
    try {
      const q = query(collection(db, COLLECTION_NAME))
      return onSnapshot(
        q,
        (snapshot) => {
          const list: RefundRequest[] = snapshot.docs
            .map((docSnap) => {
              const d = docSnap.data()
              return {
                id: docSnap.id,
                orderId: String(d.orderId || ''),
                customerName: String(d.customerName || ''),
                customerEmail: String(d.customerEmail || ''),
                customerPhone: String(d.customerPhone || ''),
                itemSummary: String(d.itemSummary || ''),
                orderTotal: Number(d.orderTotal) || 0,
                resolution: (d.resolution as RefundResolution) || 'size_exchange',
                reason: String(d.reason || ''),
                details: d.details ? String(d.details) : undefined,
                requestedSize: d.requestedSize ? String(d.requestedSize) : undefined,
                proofImages: Array.isArray(d.proofImages) ? d.proofImages : [],
                bankName: d.bankName ? String(d.bankName) : undefined,
                accountNumber: d.accountNumber ? String(d.accountNumber) : undefined,
                accountName: d.accountName ? String(d.accountName) : undefined,
                freePickupEligible: Boolean(d.freePickupEligible),
                status: (d.status as RefundStatus) || 'pending',
                refundReference: d.refundReference ? String(d.refundReference) : undefined,
                adminNote: d.adminNote ? String(d.adminNote) : undefined,
                createdAt:
                  typeof d.createdAt === 'string'
                    ? d.createdAt
                    : new Date().toISOString(),
                updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : undefined,
              }
            })
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          callback(list)
        },
        (err) => {
          console.warn('Firestore refundRequests subscription notice:', err?.message || err)
        },
      )
    } catch {
      return () => {}
    }
  },

  submitRefundRequest: async (
    payload: Omit<RefundRequest, 'id' | 'status' | 'createdAt' | 'updatedAt'>,
  ): Promise<RefundRequest> => {
    const id = `rf-${Date.now()}`
    const entry: RefundRequest = {
      ...payload,
      id,
      status: 'pending',
      createdAt: new Date().toISOString(),
    }

    const cleanDoc: Record<string, unknown> = {
      id: entry.id,
      orderId: entry.orderId,
      customerName: entry.customerName,
      customerEmail: entry.customerEmail,
      customerPhone: entry.customerPhone,
      itemSummary: entry.itemSummary,
      orderTotal: entry.orderTotal,
      resolution: entry.resolution,
      reason: entry.reason,
      freePickupEligible: entry.freePickupEligible,
      status: entry.status,
      createdAt: entry.createdAt,
      proofImages: entry.proofImages || [],
      serverUpdatedAt: serverTimestamp(),
    }
    if (entry.details) cleanDoc.details = entry.details
    if (entry.requestedSize) cleanDoc.requestedSize = entry.requestedSize
    if (entry.bankName) cleanDoc.bankName = entry.bankName
    if (entry.accountNumber) cleanDoc.accountNumber = entry.accountNumber
    if (entry.accountName) cleanDoc.accountName = entry.accountName

    await setDoc(doc(db, COLLECTION_NAME, id), cleanDoc)
    return entry
  },

  updateRefundStatus: async (
    id: string,
    status: RefundStatus,
    extra?: { refundReference?: string; adminNote?: string },
  ): Promise<void> => {
    const patch: Record<string, unknown> = {
      status,
      updatedAt: new Date().toISOString(),
      serverUpdatedAt: serverTimestamp(),
    }
    if (extra?.refundReference !== undefined) patch.refundReference = extra.refundReference
    if (extra?.adminNote !== undefined) patch.adminNote = extra.adminNote
    await updateDoc(doc(db, COLLECTION_NAME, id), patch)
  },

  deleteRefundRequest: async (id: string): Promise<void> => {
    await deleteDoc(doc(db, COLLECTION_NAME, id))
  },
}
