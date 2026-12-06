import { jsonLdString } from '@/lib/seo/jsonld';

/** Un bloc de données structurées (schema.org) dans la page. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(data) }} />;
}
