import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import {
  ALLOWED_CHAT_EXTENSIONS_LABEL,
  CHAT_ATTACHMENTS_BUCKET,
  checkChatRateLimit,
  detectChatAttachmentMime,
  MAX_CHAT_ATTACHMENT_BYTES,
  sanitizeAttachmentFilename,
} from '@/lib/chatSecurity';
import {
  enforceMessagingNotRestricted,
  isValidUuid,
  requireActiveParticipant,
} from '@/lib/chatServer';

export const runtime = 'nodejs';

/**
 * POST /api/chat/attachments/upload
 * Accepts multipart/form-data with `file` and `conversationId`.
 * - Verifies active participant membership and unblocked status
 * - Validates file size <= 10 MB
 * - Validates MIME type via magic bytes (PDF, PNG, JPG, WEBP, DOCX only)
 * - Uploads to private `chat-attachments` bucket (NEVER returns a public URL)
 */
export async function POST(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const modCheck = enforceMessagingNotRestricted(auth.profile, auth.isAdmin);
    if (!modCheck.ok) {
      return NextResponse.json({ error: modCheck.error }, { status: 403 });
    }

    const rate = checkChatRateLimit(auth.user.id, 'upload_attachment');
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Upload limit reached. Try again in ${rate.retryAfterSeconds}s.` },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return NextResponse.json({ error: 'Invalid multipart form payload.' }, { status: 400 });
    }

    const conversationId = String(formData.get('conversationId') || '');
    const fileEntry = formData.get('file');

    if (!isValidUuid(conversationId)) {
      return NextResponse.json({ error: 'Valid conversationId is required.' }, { status: 400 });
    }

    if (!(fileEntry instanceof File)) {
      return NextResponse.json({ error: 'A file upload is required.' }, { status: 400 });
    }

    const participant = await requireActiveParticipant(conversationId, auth.user.id);
    if (!participant) {
      return NextResponse.json(
        { error: 'You are not an active participant in this conversation.' },
        { status: 403 }
      );
    }

    if (participant.isBlocked) {
      return NextResponse.json(
        { error: 'Attachments cannot be uploaded to a blocked conversation.' },
        { status: 403 }
      );
    }

    if (fileEntry.size <= 0) {
      return NextResponse.json({ error: 'Uploaded file is empty.' }, { status: 400 });
    }

    if (fileEntry.size > MAX_CHAT_ATTACHMENT_BYTES) {
      return NextResponse.json(
        { error: 'File exceeds the 10 MB maximum size limit.' },
        { status: 413 }
      );
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const detectedMime = detectChatAttachmentMime(bytes, fileEntry.type, fileEntry.name);

    if (!detectedMime) {
      return NextResponse.json(
        {
          error: `Unsupported or invalid file format. Allowed formats: ${ALLOWED_CHAT_EXTENSIONS_LABEL}.`,
        },
        { status: 415 }
      );
    }

    const safeName = sanitizeAttachmentFilename(fileEntry.name || 'attachment');
    const uniquePrefix = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    const storagePath = `${conversationId}/${uniquePrefix}-${safeName}`;

    const admin = getSupabaseAdmin();
    const { error: uploadErr } = await admin.storage
      .from(CHAT_ATTACHMENTS_BUCKET)
      .upload(storagePath, bytes, {
        contentType: detectedMime,
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: uploadErr.message || 'Could not upload file to private storage.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        attachment: {
          path: storagePath,
          name: safeName,
          mime: detectedMime,
          size: bytes.byteLength,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/chat/attachments/upload error:', err);
    return NextResponse.json({ error: 'Attachment upload failed.' }, { status: 500 });
  }
}
