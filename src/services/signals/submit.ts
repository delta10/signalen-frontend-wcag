import { postAttachments } from '@/services/attachment/attachments'
import type { StaffSession } from '@/services/backoffice/session'
import {
  _NestedLocationModel,
  ApiError,
  PrivateSignalAttachment,
  PrivateSignalSerializerList,
  PublicSignalCreate,
} from '@/services/client'
import { createSignalsClient } from '@/services/client/api-client'
import { FormStoreState } from '@/types/stores'

function validationMessages(value: unknown): string[] {
  if (typeof value === 'string' && value.trim()) return [value.trim()]
  if (value && typeof value === 'object') {
    return Object.values(value).flatMap(validationMessages)
  }
  return []
}

export function getSubmissionErrors(error: unknown): string[] {
  if (
    error instanceof ApiError &&
    [400, 422].includes(error.status) &&
    typeof error.body === 'object'
  ) {
    return [...new Set(validationMessages(error.body))]
  }
  return []
}

export async function submitSignal(
  baseUrl: string,
  form: FormStoreState,
  session: StaffSession | null,
  files: File[]
) {
  const { staff } = form
  if (staff?.userId !== session?.userId) throw new Error('Session changed')

  // The generated create types also require read-only response fields.
  const body = {
    text: form.description,
    location: {
      geometrie: {
        type: _NestedLocationModel.type.POINT,
        coordinates: [form.coordinates[1], form.coordinates[0]],
      },
      address: form.address,
    },
    category: {
      sub_category: new URL(
        `signals/v1/public/terms/categories/${form.main_category}/sub_categories/${form.sub_category}`,
        baseUrl
      ).toString(),
    },
    reporter: {
      email: form.email,
      phone: form.phone,
      sharing_allowed: form.sharing_allowed,
      allows_contact: false,
    },
    incident_date_start: new Date().toISOString(),
    extra_properties: form.extra_properties,
  } as unknown as PublicSignalCreate

  const result =
    session && staff
      ? await session.api.v1PrivateSignalsCreate({
          ...body,
          source: staff.source,
          priority: { priority: staff.priority },
          type: { code: staff.type },
        } as PrivateSignalSerializerList)
      : await createSignalsClient(baseUrl).v1.v1PublicSignalsCreate(body)

  try {
    await Promise.all(
      files.map((file) => {
        if (session) {
          if (!('id' in result)) throw new Error('Missing private signal ID')
          return session.api.v1PrivateSignalsAttachmentsCreate(
            String(result.id),
            { file } as unknown as PrivateSignalAttachment
          )
        }
        if (!result.signal_id) throw new Error('Missing public signal ID')
        const data = new FormData()
        data.append('signal_id', result.signal_id)
        data.append('file', file)
        return postAttachments(baseUrl, result.signal_id, data)
      })
    )
  } catch {
    // The report was created. Retrying it would create a duplicate.
    console.error('One of the attachments failed while uploading')
  }
  return result.id_display
}
