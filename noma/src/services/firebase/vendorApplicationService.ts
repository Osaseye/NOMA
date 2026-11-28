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
import type { VendorApplication, VendorApplicationStatus } from '../../types/commerce'

const COLLECTION_NAME = 'vendorApplications'

export const vendorApplicationService = {
  subscribeApplications: (callback: (items: VendorApplication[]) => void) => {
    try {
      const q = query(collection(db, COLLECTION_NAME))
      return onSnapshot(
        q,
        (snapshot) => {
          const list: VendorApplication[] = snapshot.docs
            .map((docSnap) => {
              const d = docSnap.data()
              return {
                id: docSnap.id,
                brandName: String(d.brandName || ''),
                contactName: String(d.contactName || ''),
                whatsappNumber: String(d.whatsappNumber || ''),
                email: String(d.email || ''),
                socialHandle: String(d.socialHandle || ''),
                location: String(d.location || ''),
                primaryCategory: String(d.primaryCategory || ''),
                catalogSize: (d.catalogSize as VendorApplication['catalogSize']) || '1-10',
                businessType: (d.businessType as VendorApplication['businessType']) || 'retail',
                brandPitch: String(d.brandPitch || ''),
                preferredHandle: d.preferredHandle ? String(d.preferredHandle) : '',
                brandAesthetic: d.brandAesthetic ? String(d.brandAesthetic) : '',
                status: (d.status as VendorApplicationStatus) || 'pending',
                createdAt:
                  typeof d.createdAt === 'string'
                    ? d.createdAt
                    : new Date().toISOString(),
                reviewedAt: typeof d.reviewedAt === 'string' ? d.reviewedAt : undefined,
                notes: d.notes ? String(d.notes) : undefined,
              }
            })
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          callback(list)
        },
        (err) => {
          console.warn('Firestore vendorApplications subscription notice:', err?.message || err)
        },
      )
    } catch {
      return () => {}
    }
  },

  submitApplication: async (
    payload: Omit<VendorApplication, 'id' | 'status' | 'createdAt' | 'reviewedAt'>,
  ): Promise<VendorApplication> => {
    const id = `va-${Date.now()}`
    const entry: VendorApplication = {
      ...payload,
      id,
      status: 'pending',
      createdAt: new Date().toISOString(),
    }

    await setDoc(doc(db, COLLECTION_NAME, id), {
      ...entry,
      updatedAt: serverTimestamp(),
    })

    return entry
  },

  updateStatus: async (
    id: string,
    status: VendorApplicationStatus,
    notes?: string,
  ): Promise<void> => {
    const patch: Record<string, unknown> = {
      status,
      reviewedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    }
    if (notes !== undefined) {
      patch.notes = notes
    }
    await updateDoc(doc(db, COLLECTION_NAME, id), patch)
  },

  deleteApplication: async (id: string): Promise<void> => {
    await deleteDoc(doc(db, COLLECTION_NAME, id))
  },
}
