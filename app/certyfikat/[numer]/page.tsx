import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentProfile } from "@/utils/auth";
import PrintButton from "../../Components/PrintButton";
import { getCertificateByNumber } from "../../data/queries";

export const metadata: Metadata = {
  title: "Certyfikat ukończenia kursu – Kursiwo",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Certyfikat widzi tylko jego właściciel (RLS). Strona jest przystosowana do wydruku w poziomie A4. */
export default async function CertificatePage({
  params,
}: {
  params: Promise<{ numer: string }>;
}) {
  const { numer } = await params;
  if (!UUID.test(numer)) notFound();

  const profile = await getCurrentProfile();
  if (!profile) redirect(`/logowanie?next=/certyfikat/${numer}`);

  const cert = await getCertificateByNumber(numer, profile.id);
  if (!cert) notFound();

  const date = new Date(cert.wystawiono).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-[#f6f4ee] px-4 py-6 print:bg-white print:p-0">
      <style>{"@page { size: A4 landscape; margin: 0; }"}</style>

      <div className="mx-auto mb-5 flex max-w-4xl flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/moje-kursy"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-stone-700 hover:text-red-600"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Moje kursy
        </Link>
        <PrintButton />
      </div>

      <article
        aria-label="Certyfikat ukończenia kursu"
        className="mx-auto flex max-w-4xl flex-col items-center rounded-2xl border-[10px] border-double border-red-700 bg-[#fdfcf8] px-6 py-10 text-center shadow-lg sm:px-14 sm:py-14 print:max-w-none print:min-h-screen print:justify-center print:rounded-none print:shadow-none"
      >
        <div className="relative h-24 w-24 sm:h-28 sm:w-28">
          <Image
            src="/MainLogo.png"
            alt="Kursiwo"
            fill
            sizes="112px"
            className="object-contain"
          />
        </div>

        <Image
          src="/NameKursiwo.png"
          alt="Kursiwo"
          width={593}
          height={127}
          className="mt-4 h-9 w-auto sm:h-11"
        />

        <h1 className="mt-4 text-3xl font-black tracking-tight text-stone-900 sm:text-5xl">
          Certyfikat ukończenia kursu
        </h1>

        <p className="mt-8 text-stone-600">Niniejszym potwierdza się, że</p>
        <p className="mt-2 text-3xl font-black text-stone-900 sm:text-4xl">
          {cert.nazwaUcznia}
        </p>

        <p className="mt-6 text-stone-600">
          z powodzeniem ukończył(a) kurs i zaliczył(a) wszystkie testy modułów
        </p>
        <p className="mt-2 max-w-2xl text-2xl font-extrabold text-red-700 sm:text-3xl">
          „{cert.tytulKursu}”
        </p>

        <div className="mt-10 grid w-full max-w-2xl grid-cols-1 gap-6 text-sm text-stone-700 sm:grid-cols-2">
          <div>
            <p className="border-t border-stone-400 pt-2 font-bold text-stone-900">
              {cert.nazwaNauczyciela}
            </p>
            <p className="text-xs text-stone-500">Autor kursu</p>
          </div>
          <div>
            <p className="border-t border-stone-400 pt-2 font-bold text-stone-900">
              {date}
            </p>
            <p className="text-xs text-stone-500">Data wystawienia</p>
          </div>
        </div>

        <p className="mt-8 break-all text-[11px] text-stone-500">
          Numer certyfikatu: {cert.numer}
        </p>
      </article>
    </div>
  );
}
