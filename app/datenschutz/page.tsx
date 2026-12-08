import type { Metadata } from "next";
import { getServerI18n } from "@/i18n/server";
import { createPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getServerI18n();
  const isDe = lang === "de";
  return createPageMetadata({
    path: "/datenschutz",
    title: isDe ? "Datenschutzerklärung" : "Privacy Policy",
    description: isDe
      ? "Datenschutzerklärung von PageFoundry: welche Daten wir erheben, wofür und wie Sie Ihre Rechte wahrnehmen."
      : "PageFoundry's privacy policy: what data we collect, why, and how to exercise your rights.",
    locale: isDe ? "de_DE" : "en_US",
  });
}

export default async function DatenschutzPage() {
  const { lang } = await getServerI18n();

  return (
    <main data-public-page className="mx-auto max-w-3xl px-4 py-16 text-zinc-200">
      <h1 className="text-3xl font-bold mb-8">
        {lang === "de" ? "Datenschutz\u00ADerklärung" : "Privacy Policy"}
      </h1>

      {lang === "de" ? (
        <>
          <h2 className="text-xl font-semibold mt-10 mb-3">1. Verantwortlicher</h2>
          <p>
            PageFoundry
            <br />
            Inhaber: Fabian Franke
            <br />
            Kastanienweg 20a, 42499 Hückeswagen
            <br />
            E-Mail: admin@pagefoundry.de
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">2. Zugriffsdaten</h2>
          <p>
            Beim Besuch der Website werden IP-Adresse, Datum/Uhrzeit, Browsertyp/Version,
            Betriebssystem und Referrer-URL erfasst. Die Daten dienen der technischen
            Sicherheit und werden in der Regel nach 7 Tagen gelöscht.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">3. Registrierung und Login</h2>
          <p>
            Für bestimmte Funktionen ist eine Registrierung erforderlich. Verarbeitet werden:
            E-Mail, verschlüsseltes Passwort, optional Name und Telefonnummer.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">4. Zahlungen über Stripe</h2>
          <p>
            Zahlungen werden über Stripe abgewickelt. Weitere Informationen:
            https://stripe.com/privacy
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">5. Cookies</h2>
          <p>
            Wir setzen technisch notwendige Cookies ein, etwa für Authentifizierung
            und Sprachauswahl. Ohne diese ist die Nutzung bestimmter Funktionen nicht möglich.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">6. Beratungsanfragen</h2>
          <p>
            Bei Beratungsanfragen verarbeiten wir Name, E-Mail, Telefon, gewählten Zeit-Slot
            sowie optionale Notizen, um den Termin zu koordinieren. Bei Absenden speichern wir zusätzlich einen groben Browser-Hinweis (organische Suche, Empfehlung, Kampagne oder direkt/unbekannt), eine begrenzte erlaubte Einstiegsseite und freiwillig die Antwort, wie Sie uns gefunden haben. Diese Angaben helfen uns, Anfragen zu verstehen, werden mit der Anfrage und gegebenenfalls im CRM gespeichert und nur beim Absenden übertragen; dafür verwenden wir keine zusätzlichen Cookies, keinen Browser-Speicher und kein Fingerprinting.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">7. KI-Telefonassistenz</h2>
          <p>
            Für Kunden unseres Produkts „KI-Telefonassistenz" betreiben wir in deren Auftrag
            einen KI-gestützten Telefondienst. Anrufende werden zu Beginn des Gesprächs darüber
            informiert, dass ein digitaler Assistent antwortet. Dabei können Name, Telefonnummer,
            Anliegen, Terminwunsch sowie Gesprächsinhalte verarbeitet werden, um Termine zu
            koordinieren oder den Kontakt an den jeweiligen Kunden weiterzugeben. Für die
            Sprachverarbeitung setzen wir den Dienstleister Retell AI ein; die Verarbeitung
            erfolgt auf Grundlage eines Auftragsverarbeitungsvertrags (Art. 28 DSGVO).
            Verantwortlicher für diese Verarbeitung ist der jeweilige Betrieb, der die Assistenz
            einsetzt; PageFoundry handelt insoweit als Auftragsverarbeiter. Details und
            Aufbewahrungsfristen regelt der jeweilige Vertrag.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">
            8. Facebook- und Instagram-Nachrichten und Kommentare
          </h2>
          <p>
            Wir betreiben einen zentralen Posteingang („Message Hub"), um Nachrichten und
            Kommentare zu verarbeiten, die uns über unsere eigene Facebook-Seite und unser
            Instagram-Konto erreichen. Verarbeitet werden dabei der Inhalt der Nachricht bzw.
            des Kommentars, der öffentliche Profilname und die plattformseitige Nutzer- bzw.
            Konversations-ID der schreibenden Person, Zeitstempel sowie – bei Kommentaren – ein
            Verweis auf den zugehörigen Beitrag. Zweck ist die Sichtung und Beantwortung von
            Anfragen. Antworten werden ausschließlich manuell durch einen Menschen ausgelöst;
            ein automatisierter Massenversand findet nicht statt. Die Daten werden über die
            offiziellen Schnittstellen von Meta (Graph API) bezogen; ergänzend gelten die
            Datenrichtlinien von Meta (https://www.facebook.com/privacy/policy). Rechtsgrundlage
            ist unser berechtigtes Interesse an der Kommunikation mit Interessenten und Kunden
            (Art. 6 Abs. 1 lit. f DSGVO) bzw. die Anbahnung oder Erfüllung eines Vertrags
            (Art. 6 Abs. 1 lit. b DSGVO). Die Daten werden gelöscht, sobald sie für die
            Bearbeitung nicht mehr erforderlich sind.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">9. Ansprache von Unternehmen (Telefon)</h2>
          <p>
            Wir sprechen Unternehmen in Nordrhein-Westfalen telefonisch an, wenn wir einen konkreten
            Anlass sehen, etwa eine fehlende, nicht erreichbare oder technisch fehlerhafte Website.
            Dafür verarbeiten wir geschäftliche Angaben aus öffentlich zugänglichen Quellen:
            Firmenname, Branche, Ort und Postleitzahl, geschäftliche Telefonnummer(n), Website und
            geschäftliche E-Mail-Adresse. Quellen sind öffentlich zugängliche Unternehmensverzeichnisse,
            insbesondere der offene Datensatz der Overture Maps Foundation (Lizenzen CDLA-Permissive-2.0
            bzw. Apache-2.0), sowie die Website bzw. das Impressum des Unternehmens selbst (bei älteren
            Datensätzen wurden fehlende Telefonnummern oder E-Mail-Adressen von dort ergänzt), dazu eine
            automatische Prüfung der
            öffentlich erreichbaren Startseite (Erreichbarkeit, Sicherheitszertifikat, Seitentitel,
            Anweisungen an Suchmaschinen). Rechtsgrundlage ist unser berechtigtes Interesse an der
            Ansprache möglicher Geschäftskunden (Art. 6 Abs. 1 lit. f DSGVO). Gesprächsnotizen und
            Termine speichern wir, um die Anfrage zu bearbeiten.
          </p>
          <p className="mt-3">
            Speicherdauer: Datensätze, die in der Quelle nicht mehr vorkommen, löschen wir nach 90 Tagen,
            sofern daraus kein Kontakt entstanden ist und sie in keiner offenen Anrufliste stehen.
            Freitext-Notizen und Anlass-Belege zu Gesprächen löschen wir mit unserem monatlichen
            Löschlauf, sobald der Kontakt ohne Auftrag abgeschlossen ist oder seit 12 Monaten keine
            Aktivität (Anruf, Gespräch, Bearbeitung) mehr hatte.
            Wer keine Anrufe oder E-Mails mehr wünscht, wird dauerhaft auf unsere Sperrliste gesetzt;
            dafür speichern wir nur die Merkmale, die nötig sind, um den Widerspruch einzuhalten
            (Telefonnummer, Website-Domain, E-Mail-Adresse, interne Kennung).
          </p>
          <p className="mt-3">
            Widerspruch: Sie können der Verarbeitung zu Werbezwecken jederzeit widersprechen
            (Art. 21 Abs. 2 DSGVO), am Telefon oder per E-Mail an admin@pagefoundry.de. Der
            Widerspruch gilt für Telefon und E-Mail.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">10. Hosting</h2>
          <p>
            Die Website wird auf Servern innerhalb der EU betrieben. Logdaten werden automatisch
            gelöscht, sofern keine längere Speicherung aus Sicherheitsgründen erforderlich ist.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">11. Rechte der betroffenen Personen</h2>
          <p>
            Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der
            Verarbeitung, Datenübertragbarkeit sowie Widerspruch. Anfragen richten Sie bitte an
            admin@pagefoundry.de.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">12. Änderungen</h2>
          <p>
            Wir behalten uns vor, diese Datenschutzerklärung bei Bedarf anzupassen.
          </p>
        </>
      ) : (
        <>
          <h2 className="text-xl font-semibold mt-10 mb-3">1. Controller</h2>
          <p>
            PageFoundry
            <br />
            Owner: Fabian Franke
            <br />
            Kastanienweg 20a, 42499 Hückeswagen
            <br />
            E-mail: admin@pagefoundry.de
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">2. Access data</h2>
          <p>
            When visiting the website we collect IP address, date/time, browser type/version,
            operating system and referrer URL. Data is used for technical security and usually
            deleted after 7 days.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">3. Registration and login</h2>
          <p>
            For certain features registration is required. We process: e-mail, encrypted password,
            and optionally name and phone number.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">4. Payments via Stripe</h2>
          <p>
            Payments are processed by Stripe. Further information:
            https://stripe.com/privacy
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">5. Cookies</h2>
          <p>
            We use technically necessary cookies, for example for authentication
            and language selection. Without these, some features will not work.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">6. Consultation requests</h2>
          <p>
            For consultation requests we process name, e-mail, phone number, selected time slot
            and optional notes to schedule the appointment. When you submit the request, we also
            process a coarse browser hint (organic search, referral, campaign or direct/unknown),
            a limited allowlisted entry pathname, and your voluntary answer to how you found us.
            These details help us understand enquiries and are stored with the request and, where
            configured, forwarded to our CRM for that purpose. We do not use additional cookies,
            local storage or fingerprinting for this; the details are transmitted only when the
            consultation request is submitted.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">7. AI phone assistant</h2>
          <p>
            For customers of our &quot;AI phone assistant&quot; product we operate an AI-based
            telephone service on their behalf. Callers are informed at the start of the call that
            a digital assistant is answering. In doing so, name, phone number, request, appointment
            preferences and call content may be processed in order to schedule appointments or
            forward the contact to the respective customer. For voice processing we use the provider
            Retell AI; processing is carried out on the basis of a data processing agreement
            (Art. 28 GDPR). The controller for this processing is the respective business using the
            assistant; PageFoundry acts as a processor in this respect. Details and retention
            periods are governed by the respective contract.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">
            8. Facebook and Instagram messages and comments
          </h2>
          <p>
            We operate a central inbox (&quot;Message Hub&quot;) to process messages and comments
            that reach us through our own Facebook page and Instagram account. We process the
            content of the message or comment, the public profile name and the platform-side
            user/conversation ID of the sender, timestamps and — for comments — a reference to the
            related post. The purpose is to review and respond to enquiries. Replies are triggered
            exclusively manually by a human; no automated bulk sending takes place. Data is obtained
            via Meta&apos;s official interfaces (Graph API); Meta&apos;s data policies apply in
            addition (https://www.facebook.com/privacy/policy). The legal basis is our legitimate
            interest in communicating with prospects and customers (Art. 6(1)(f) GDPR) or the
            initiation and performance of a contract (Art. 6(1)(b) GDPR). Data is deleted once it is
            no longer required for processing.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">9. Contacting businesses (phone)</h2>
          <p>
            We contact businesses in North Rhine-Westphalia by phone when we see a concrete reason,
            such as a missing, unreachable or technically faulty website. For this we process
            business information from publicly available sources: company name, industry, town and
            postcode, business phone number(s), website and business email address. Sources are
            publicly available business directories, in particular the open dataset of the Overture
            Maps Foundation (licences CDLA-Permissive-2.0 or Apache-2.0), and the company's own website
            or legal notice (for older records, missing phone numbers or email addresses were added from
            there), plus an automated check of the publicly accessible home page
            (availability, security certificate, page title, search engine directives). The legal
            basis is our legitimate interest in approaching potential business customers
            (Art. 6(1)(f) GDPR). We store call notes and appointments to handle the enquiry.
          </p>
          <p className="mt-3">
            Retention: records that no longer appear in the source are deleted after 90 days unless
            they led to a contact or are part of an open call list. Free-text call notes and the
            recorded reason for a call are deleted in our monthly deletion run once the contact has been
            closed without an order or has had no activity (call, conversation, editing) for 12 months. If you no longer wish to receive calls
            or emails, we add you permanently to our suppression list, storing only the identifiers
            needed to honour the objection (phone number, website domain, email address, internal ID).
          </p>
          <p className="mt-3">
            Objection: you can object to processing for marketing purposes at any time
            (Art. 21(2) GDPR), by phone or by email to admin@pagefoundry.de. The objection applies to
            phone and email.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">10. Hosting</h2>
          <p>
            The website is hosted on servers located within the EU. Log data is deleted
            automatically unless longer retention is required for security reasons.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">11. Data subject rights</h2>
          <p>
            You have the right to access, rectification, erasure, restriction of processing,
            data portability and objection. Please send requests to admin@pagefoundry.de.
          </p>

          <h2 className="text-xl font-semibold mt-10 mb-3">12. Changes</h2>
          <p>
            We may update this privacy policy from time to time as needed.
          </p>
        </>
      )}
    </main>
  );
}
