'use client';

import { useId, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { STORAGE_BUCKET, UPLOAD_LIMITS_MB } from '../data/constants';

export type UploadKind = 'image' | 'video' | 'file';

interface FileUploadProps {
  kind: UploadKind;
  /** Id zalogowanego nauczyciela – pliki trafiają do jego folderu w buckecie. */
  userId: string;
  folder: 'miniaturki' | 'lekcje';
  /** Aktualny adres pliku (wysłanego lub wklejonego). */
  value: string;
  onChange: (url: string) => void;
  ariaLabel: string;
  /** Gdy false – tylko pole na link, bez wysyłania pliku (np. zwykły odnośnik). */
  allowUpload?: boolean;
  placeholder?: string;
}

const ACCEPT: Record<UploadKind, string> = {
  image: 'image/*',
  video: 'video/mp4,video/webm,video/quicktime',
  file: '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip,.rar,.csv',
};
const KIND_LABEL: Record<UploadKind, string> = { image: 'obraz', video: 'film', file: 'plik' };

const inputClass =
  'w-full px-3.5 py-2.5 bg-stone-100 border border-stone-300 rounded-xl text-sm text-stone-900 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all';

/** Bezpieczna nazwa pliku (ASCII) – Supabase Storage nie lubi polskich znaków i spacji w ścieżkach. */
function safeBaseName(name: string): string {
  const base = name.replace(/\.[^.]+$/, '');
  return (
    base
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ł/gi, 'l')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
      .slice(0, 40) || 'plik'
  );
}

/**
 * Pole „link albo plik”: nauczyciel może wkleić adres albo wysłać plik do Supabase Storage.
 * Po wysłaniu pole z adresem wypełnia się publicznym URL-em pliku.
 */
export default function FileUpload({
  kind,
  userId,
  folder,
  value,
  onChange,
  ariaLabel,
  allowUpload = true,
  placeholder = 'https://…',
}: FileUploadProps) {
  const fileId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxMb = UPLOAD_LIMITS_MB[kind];
  const isUploaded = value.includes(`/storage/v1/object/public/${STORAGE_BUCKET}/`);

  async function handleFile(file: File) {
    setError(null);

    if (kind === 'image' && !file.type.startsWith('image/')) return setError('Wybierz plik graficzny (JPG, PNG, WebP…).');
    if (kind === 'video' && !file.type.startsWith('video/')) return setError('Wybierz plik wideo (MP4, WebM…).');
    if (file.size > maxMb * 1024 * 1024) return setError(`Plik jest za duży – maksymalnie ${maxMb} MB.`);

    setUploading(true);
    try {
      const supabase = createClient();
      const ext = (file.name.split('.').pop() ?? 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
      const path = `${userId}/${folder}/${crypto.randomUUID()}-${safeBaseName(file.name)}.${ext}`;

      const { error: uploadError } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
        cacheControl: '31536000',
        upsert: false,
        contentType: file.type || undefined,
      });
      if (uploadError) {
        console.error('upload:', uploadError.message);
        setError(
          /not found|bucket/i.test(uploadError.message)
            ? `Nie znaleziono bucketu „${STORAGE_BUCKET}”. Utwórz go w Supabase Storage (patrz setup.sql).`
            : /row-level|policy|unauthorized/i.test(uploadError.message)
              ? 'Brak uprawnień do wysyłania plików. Uruchom sekcję „Storage” z pliku setup.sql.'
              : 'Nie udało się wysłać pliku. Spróbuj ponownie.',
        );
        return;
      }

      const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
      onChange(data.publicUrl);
    } catch {
      setError('Wystąpił błąd połączenia podczas wysyłania pliku.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="url"
          aria-label={ariaLabel}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={inputClass}
        />
        {allowUpload && (
          <>
            <input
              ref={inputRef}
              id={fileId}
              type="file"
              accept={ACCEPT[kind]}
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-bold text-stone-800 hover:border-red-600 hover:text-red-600 disabled:opacity-60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              {uploading ? 'Wysyłanie…' : `Wyślij ${KIND_LABEL[kind]}`}
            </button>
          </>
        )}
      </div>

      {allowUpload && (
        <p className="text-xs text-stone-500">
          Wklej link albo wyślij plik z komputera (maks. {maxMb} MB).
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      {value && (kind === 'image' || (kind === 'video' && isUploaded)) && (
        <div className="relative inline-block max-w-full">
          {kind === 'image' ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="Podgląd" className="max-h-40 rounded-lg border border-stone-200 object-contain" />
          ) : (
            <video src={value} controls preload="metadata" className="max-h-48 rounded-lg border border-stone-200" />
          )}
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Usuń wybrany plik"
            className="absolute -right-2 -top-2 rounded-full border border-stone-300 bg-white p-1 text-stone-600 shadow-sm hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
